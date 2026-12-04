import { AuthorizationModule } from "../authorization/authorization.module";
import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { AuthModule } from "../auth/auth.module";
import { DirectoryController } from "./directory.controller";
import { DirectoryRepository } from "./directory.repository";
import { DirectoryService } from "./directory.service";
@Module({
  imports: [DatabaseModule, AuthModule, AuthorizationModule],
  controllers: [DirectoryController],
  providers: [DirectoryRepository, DirectoryService],
  exports: [DirectoryService],
})
export class DirectoryModule {}
