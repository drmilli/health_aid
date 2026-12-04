import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { ENVIRONMENT, Environment } from "../../config/environment";
import { StoragePort, StoredAsset } from "./storage.port";

export const CLOUDINARY_CLIENT = Symbol("CLOUDINARY_CLIENT");
export type CloudinaryClient = Pick<typeof cloudinary, "uploader" | "utils">;
const prefix = "health-aid/clinical/";
export function validateAsset(content: Buffer): void {
  if (
    !Buffer.isBuffer(content) ||
    content.length === 0 ||
    content.length > 10 * 1024 * 1024
  )
    throw new BadRequestException();
  const png = content
    .subarray(0, 8)
    .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const jpeg = content[0] === 255 && content[1] === 216 && content[2] === 255;
  const pdf = content.subarray(0, 5).toString("ascii") === "%PDF-";
  if (!png && !jpeg && !pdf) throw new BadRequestException();
}

@Injectable()
export class CloudinaryStorageAdapter implements StoragePort {
  constructor(
    @Inject(ENVIRONMENT) private readonly env: Environment,
    @Inject(CLOUDINARY_CLIENT) private readonly client: CloudinaryClient,
  ) {}
  private credentials() {
    if (
      !this.env.CLOUDINARY_CLOUD_NAME ||
      !this.env.CLOUDINARY_API_KEY ||
      !this.env.CLOUDINARY_API_SECRET
    )
      throw new ServiceUnavailableException();
    return {
      cloud_name: this.env.CLOUDINARY_CLOUD_NAME,
      api_key: this.env.CLOUDINARY_API_KEY,
      api_secret: this.env.CLOUDINARY_API_SECRET,
      secure: true,
    };
  }
  async upload(content: Buffer, requestedId?: string): Promise<StoredAsset> {
    validateAsset(content);
    const credentials = this.credentials();
    const publicId = requestedId ?? `${prefix}${randomUUID()}`;
    if (!/^health-aid\/clinical\/[0-9a-f-]{36}$/.test(publicId))
      throw new BadRequestException();
    try {
      const result = await this.client.uploader.upload(
        `data:application/octet-stream;base64,${content.toString("base64")}`,
        {
          ...credentials,
          public_id: publicId,
          resource_type: "raw",
          type: "authenticated",
          overwrite: false,
          use_filename: false,
          unique_filename: false,
          timeout: 15000,
        },
      );
      // Do not return URLs, provider metadata or original patient filenames.
      if (
        result.public_id !== publicId ||
        result.type !== "authenticated" ||
        result.resource_type !== "raw"
      )
        throw new Error();
      return {
        publicId: result.public_id,
        assetId: result.asset_id,
        bytes: result.bytes,
        resourceType: "raw",
        deliveryType: "authenticated",
      };
    } catch {
      throw new ServiceUnavailableException();
    }
  }
  async read(publicId: string): Promise<Buffer> {
    if (!/^health-aid\/clinical\/[0-9a-f-]{36}$/.test(publicId))
      throw new BadRequestException();
    const credentials = this.credentials();
    try {
      const url = this.client.utils.private_download_url(publicId, "", {
        ...credentials,
        resource_type: "raw",
        type: "authenticated",
        expires_at: Math.floor(Date.now() / 1000) + 30,
      });
      const response = await fetch(url, {
        redirect: "error",
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok || !response.body) throw new Error();
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of response.body) {
        size += chunk.length;
        if (size > 10 * 1024 * 1024) throw new Error();
        chunks.push(Buffer.from(chunk));
      }
      return Buffer.concat(chunks);
    } catch {
      throw new ServiceUnavailableException();
    }
  }
  async delete(publicId: string): Promise<void> {
    if (!/^health-aid\/clinical\/[0-9a-f-]{36}$/.test(publicId))
      throw new BadRequestException();
    const credentials = this.credentials();
    try {
      const options = {
        ...credentials,
        resource_type: "raw" as const,
        type: "authenticated" as const,
        invalidate: true,
        timeout: 15000,
      };
      const result: unknown = await this.client.uploader.destroy(
        publicId,
        options,
      );
      if (
        !result ||
        typeof result !== "object" ||
        !("result" in result) ||
        (result.result !== "ok" && result.result !== "not found")
      )
        throw new Error();
    } catch {
      throw new ServiceUnavailableException();
    }
  }
}
