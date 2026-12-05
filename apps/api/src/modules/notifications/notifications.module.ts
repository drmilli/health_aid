import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { UsersModule } from "../users/users.module";
import { NotificationsService } from "./notifications.service";
import { NotificationsController } from "./notifications.controller";
import {
  NOTIFICATION_TRANSPORT,
  NotificationHttpTransport,
} from "../../integrations/notifications/notification.transport";
@Module({
  imports: [DatabaseModule, UsersModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    { provide: NOTIFICATION_TRANSPORT, useClass: NotificationHttpTransport },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
