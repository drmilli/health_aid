import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ENVIRONMENT, Environment } from "../../config/environment";
export const OTP_EMAIL = Symbol("OTP_EMAIL");
export interface OtpEmail {
  send(email: string, code: string, challengeId: string): Promise<void>;
}
/** Optional Resend transport; disabled until explicitly configured. Never logs codes. */
@Injectable()
export class ResendOtpEmail implements OtpEmail {
  constructor(@Inject(ENVIRONMENT) private readonly env: Environment) {}
  async send(email: string, code: string, challengeId: string): Promise<void> {
    if (
      this.env.EMAIL_PROVIDER !== "resend" ||
      !this.env.RESEND_API_KEY ||
      !this.env.EMAIL_FROM
    )
      throw new ServiceUnavailableException();
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: `Bearer ${this.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `otp/${challengeId}`,
        },
        body: JSON.stringify({
          from: this.env.EMAIL_FROM,
          to: [email],
          subject: "Your Health Aid sign-in code",
          text: `Your Health Aid code is ${code}. It expires in 10 minutes. Do not share it. If you did not request this code, ignore this email.`,
        }),
      });
      if (!response.ok) throw new Error();
      await response.body?.cancel();
    } catch {
      throw new ServiceUnavailableException();
    }
  }
}
