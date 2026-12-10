import { NotificationsModule } from "../notifications/notifications.module";
import { UsersModule } from "../users/users.module";
import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { DirectoryModule } from "../directory/directory.module";
import { BookingsController } from "./bookings.controller";
import { BookingsRepository } from "./bookings.repository";
import { BookingsService } from "./bookings.service";
import { ProviderScheduleController } from "./provider-schedule.controller";
import { ProviderScheduleRepository } from "./provider-schedule.repository";
@Module({
  imports: [DatabaseModule, DirectoryModule, UsersModule, NotificationsModule],
  controllers: [BookingsController, ProviderScheduleController],
  providers: [BookingsRepository, BookingsService, ProviderScheduleRepository],
  exports: [BookingsService],
})
export class BookingsModule {}
