import { Module } from "@nestjs/common";
import { v2 as cloudinary } from "cloudinary";
import {
  CloudinaryStorageAdapter,
  CLOUDINARY_CLIENT,
} from "./cloudinary-storage.adapter";
import { STORAGE } from "./storage.port";
@Module({
  providers: [
    { provide: CLOUDINARY_CLIENT, useValue: cloudinary },
    { provide: STORAGE, useClass: CloudinaryStorageAdapter },
  ],
  exports: [STORAGE],
})
export class StorageModule {}
