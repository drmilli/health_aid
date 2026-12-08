import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import {
  OTP_EMAIL,
  EmailOtpSender,
} from "../../integrations/email/email.adapter";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AuthRepository } from "./auth.repository";
import { StaffAuthController } from "./staff-auth.controller";
import { StaffAuthRepository } from "./staff-auth.repository";
import { StaffAuthService } from "./staff-auth.service";
@Module({
  imports: [DatabaseModule],
  controllers: [AuthController, StaffAuthController],
  providers: [
    AuthService,
    AuthRepository,
    StaffAuthRepository,
    StaffAuthService,
    { provide: OTP_EMAIL, useClass: EmailOtpSender },
  ],
  exports: [AuthService],
})
export class AuthModule {}
