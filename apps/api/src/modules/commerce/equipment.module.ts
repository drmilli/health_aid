import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { DirectoryModule } from "../directory/directory.module";
import { UsersModule } from "../users/users.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { EquipmentService } from "./equipment.service";
import {
  EquipmentController,
  EquipmentPartnerController,
} from "./equipment.controller";
@Module({
  imports: [DatabaseModule, DirectoryModule, UsersModule, NotificationsModule],
  providers: [EquipmentService],
  controllers: [EquipmentController, EquipmentPartnerController],
  exports: [EquipmentService],
})
export class EquipmentModule {}
