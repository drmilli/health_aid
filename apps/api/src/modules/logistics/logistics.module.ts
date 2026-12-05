import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { DiagnosticsModule } from "../diagnostics/diagnostics.module";
import { PharmacyModule } from "../pharmacy/pharmacy.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { LogisticsService } from "./logistics.service";
import {
  LogisticsController,
  LogisticsAdminController,
} from "./logistics.controller";
@Module({
  imports: [
    DatabaseModule,
    DiagnosticsModule,
    PharmacyModule,
    NotificationsModule,
  ],
  controllers: [LogisticsController, LogisticsAdminController],
  providers: [LogisticsService],
})
export class LogisticsModule {}
