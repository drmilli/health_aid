import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import {
  OTP_EMAIL,
  EmailOtpSender,
} from "../../integrations/email/email.adapter";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { AuthRepository } from "./auth.repository";
@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthRepository,
    { provide: OTP_EMAIL, useClass: EmailOtpSender },
  ],
  exports: [AuthService],
})
export class AuthModule {}
