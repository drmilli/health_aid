import { DirectoryModule } from "../directory/directory.module";
import { StorageModule } from "../../integrations/storage/storage.module";
import {
  FILE_SCANNER,
  HttpFileScanner,
} from "../../integrations/storage/file-scanner";
import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { BookingsModule } from "../bookings/bookings.module";
import { UsersModule } from "../users/users.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { DiagnosticsService } from "./diagnostics.service";
import {
  DiagnosticsController,
  PreventiveController,
} from "./diagnostics.controller";
@Module({
  imports: [
    DirectoryModule,
    StorageModule,
    DatabaseModule,
    BookingsModule,
    UsersModule,
    NotificationsModule,
  ],
  controllers: [DiagnosticsController, PreventiveController],
  providers: [
    DiagnosticsService,
    { provide: FILE_SCANNER, useClass: HttpFileScanner },
  ],
  exports: [DiagnosticsService],
})
export class DiagnosticsModule {}
