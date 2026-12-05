import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { SupportService } from "./support.service";
import {
  SupportController,
  SupportAdminController,
  HelpController,
} from "./support.controller";
@Module({
  imports: [DatabaseModule, NotificationsModule],
  controllers: [SupportController, SupportAdminController, HelpController],
  providers: [SupportService],
  exports: [SupportService],
})
export class SupportModule {}
