import { WorkspaceModule } from "./modules/workspace/workspace.module";
import { SpecialtiesModule } from "./modules/specialties/specialties.module";
import { EquipmentModule } from "./modules/commerce/equipment.module";
import { HygieneModule } from "./modules/hygiene/hygiene.module";
import { ReviewsModule } from "./modules/reviews/reviews.module";
import { ScaleModule } from "./modules/scale/scale.module";
import { AiModule } from "./modules/ai/ai.module";
import { DiagnosticsModule } from "./modules/diagnostics/diagnostics.module";
import { WalletModule } from "./modules/wallet/wallet.module";
import { LogisticsModule } from "./modules/logistics/logistics.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { SupportModule } from "./modules/support/support.module";
import { AdminModule } from "./modules/admin/admin.module";
import { PharmacyModule } from "./modules/pharmacy/pharmacy.module";
import { PaymentsModule } from "./modules/payments/payments.module";
import { TelehealthModule } from "./modules/telehealth/telehealth.module";
import { ClinicalModule } from "./modules/records/clinical.module";
import { BookingsModule } from "./modules/bookings/bookings.module";
import { DirectoryModule } from "./modules/directory/directory.module";
import { AuthorizationModule } from "./modules/authorization/authorization.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "./config/config.module";
import { DatabaseModule } from "./database/database.module";
import { HealthController } from "./health/health.controller";
import { StatusController } from "./health/status.controller";
import { DefaultDenyGuard } from "./common/guards/default-deny.guard";
import { StorageModule } from "./integrations/storage/storage.module";
import { BackgroundJobsService } from "./jobs/background-jobs.service";
@Module({
  imports: [
    SpecialtiesModule,
    EquipmentModule,
    HygieneModule,
    WorkspaceModule,
    ReviewsModule,
    ScaleModule,
    AiModule,
    ConfigModule,
    DatabaseModule,
    StorageModule,
    AuthModule,
    AuthorizationModule,
    UsersModule,
    DirectoryModule,
    BookingsModule,
    TelehealthModule,
    ClinicalModule,
    PaymentsModule,
    NotificationsModule,
    SupportModule,
    AdminModule,
    PharmacyModule,
    DiagnosticsModule,
    WalletModule,
    LogisticsModule,
  ],
  controllers: [HealthController, StatusController],
  providers: [
    { provide: APP_GUARD, useClass: DefaultDenyGuard },
    BackgroundJobsService,
  ],
})
export class AppModule {}
