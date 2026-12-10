import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ENVIRONMENT, Environment } from "../../config/environment";
import { sendEmail } from "./email.sender";
export const OTP_EMAIL = Symbol("OTP_EMAIL");
export interface OtpEmail {
  send(email: string, code: string, challengeId: string): Promise<void>;
}
/**
 * Sends sign-in codes with the configured provider (Gmail, Resend or Apps Script); disabled until configured.
 * Never logs codes, except with EMAIL_PROVIDER=console, which the environment refuses in
 * production: it prints the code to the API's own output so sign-in can be tried locally.
 */
@Injectable()
export class EmailOtpSender implements OtpEmail {
  constructor(@Inject(ENVIRONMENT) private readonly env: Environment) {}
  async send(email: string, code: string, challengeId: string): Promise<void> {
    if (this.env.EMAIL_PROVIDER === "console" && this.env.NODE_ENV !== "production") {
      process.stdout.write(`[local sign-in] code for ${email}: ${code} (expires in 10 minutes)\n`);
      return;
    }
    try {
      await sendEmail(this.env, {
        to: email,
        subject: "Your Health Aid sign-in code",
        text: `Your Health Aid code is ${code}. It expires in 10 minutes. Do not share it. If you did not request this code, ignore this email.`,
        idempotencyKey: `otp/${challengeId}`,
      });
    } catch {
      throw new ServiceUnavailableException();
    }
  }
}
