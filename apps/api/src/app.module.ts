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
import { DefaultDenyGuard } from "./common/guards/default-deny.guard";
import { StorageModule } from "./integrations/storage/storage.module";
@Module({
  imports: [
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
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: DefaultDenyGuard }],
})
export class AppModule {}
