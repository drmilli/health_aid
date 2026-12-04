export const STORAGE = Symbol("STORAGE");
export interface StoredAsset {
  publicId: string;
  assetId: string;
  bytes: number;
  resourceType: "raw";
  deliveryType: "authenticated";
}
export interface StoragePort {
  /** Internal-only upload. Caller must authorize, audit and scan before release. */
  upload(content: Buffer, publicId?: string): Promise<StoredAsset>;
  read(publicId: string): Promise<Buffer>;
  delete(publicId: string): Promise<void>;
}
