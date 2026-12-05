import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { DirectoryModule } from "../directory/directory.module";
import { UsersModule } from "../users/users.module";
import { ClinicalModule } from "../records/clinical.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { PharmacyService } from "./pharmacy.service";
import {
  PharmacyController,
  PharmacyPartnerController,
} from "./pharmacy.controller";
@Module({
  imports: [
    DatabaseModule,
    DirectoryModule,
    UsersModule,
    ClinicalModule,
    NotificationsModule,
  ],
  controllers: [PharmacyController, PharmacyPartnerController],
  providers: [PharmacyService],
  exports: [PharmacyService],
})
export class PharmacyModule {}
