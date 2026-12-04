import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ENVIRONMENT, Environment } from "../../config/environment";
import { z } from "zod";
export const FILE_SCANNER = Symbol("FILE_SCANNER");
export interface FileScanner {
  scan(
    content: Buffer,
    sha256: string,
  ): Promise<{ clean: boolean; reference: string }>;
}
@Injectable()
export class HttpFileScanner implements FileScanner {
  constructor(@Inject(ENVIRONMENT) private readonly env: Environment) {}
  async scan(content: Buffer, sha256: string) {
    if (!this.env.FILE_SCAN_URL || !this.env.FILE_SCAN_TOKEN)
      throw new ServiceUnavailableException();
    try {
      const url = new URL(this.env.FILE_SCAN_URL);
      if (url.protocol !== "https:" || url.username || url.password)
        throw new Error();
      const r = await fetch(url, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
        headers: {
          Authorization: `Bearer ${this.env.FILE_SCAN_TOKEN}`,
          "Content-Type": "application/octet-stream",
          "X-Content-SHA256": sha256,
        },
        body: new Uint8Array(content),
      });
      if (!r.ok) throw new Error();
      const verdict = z
        .object({
          sha256: z.literal(sha256),
          clean: z.boolean(),
          reference: z.string().min(1).max(200),
        })
        .parse(await r.json());
      return verdict;
    } catch {
      throw new ServiceUnavailableException();
    }
  }
}
