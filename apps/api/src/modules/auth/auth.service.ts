import {
  HttpException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import {
  createHash,
  createHmac,
  randomBytes,
  randomInt,
  randomUUID,
} from "node:crypto";
import { ENVIRONMENT, Environment, isSignInTestEmail } from "../../config/environment";
import { OTP_EMAIL, OtpEmail } from "../../integrations/email/email.adapter";
import { AuthRepository } from "./auth.repository";
import type { Identity } from "./auth.types";
export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");
@Injectable()
export class AuthService {
  adminUsers(actor: string, offset: number) {
    return this.repository.adminUsers(actor, offset);
  }
  adminStatus(
    actor: string,
    id: string,
    status: "active" | "suspended",
    evidence: string,
  ) {
    return this.repository.adminStatus(actor, id, status, evidence);
  }

  constructor(
    private readonly repository: AuthRepository,
    @Inject(ENVIRONMENT) private readonly env: Environment,
    @Inject(OTP_EMAIL) private readonly email: OtpEmail,
  ) {}
  private digest(value: string): string {
    if (!this.env.AUTH_OTP_SECRET) throw new ServiceUnavailableException();
    return createHmac("sha256", this.env.AUTH_OTP_SECRET)
      .update(value)
      .digest("hex");
  }
  private async limit(
    key: string,
    maximum: number,
    seconds: number,
  ): Promise<void> {
    if (!(await this.repository.rateLimit(this.digest(key), maximum, seconds)))
      throw new HttpException("Too many requests", 429);
  }
  async requestOtp(
    email: string,
    ip: string,
  ): Promise<{ message: string; testCode?: string }> {
    await this.limit(`request-ip:${ip}`, 20, 3600);
    await this.limit(`request-email:${email}`, 5, 3600);
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const id = randomUUID();
    if (
      await this.repository.createChallenge(
        email,
        id,
        this.digest(`otp:${email}:${code}`),
      )
    ) {
      // Test mode (SIGN_IN_TEST_EMAILS): the code goes back to the screen, not by email.
      if (isSignInTestEmail(this.env, email)) {
        process.stdout.write("[test mode] patient sign-in code returned to the screen\n");
        return { message: "Test mode: your code is shown on screen.", testCode: code };
      }
      try {
        await this.email.send(email, code, id);
      } catch {
        await this.repository.invalidateChallenge(id);
        throw new ServiceUnavailableException();
      }
    }
    return {
      message: "If sign-in is available, a verification code has been sent.",
    };
  }
  tokens() {
    const accessToken = randomBytes(32).toString("base64url");
    const refreshToken = randomBytes(32).toString("base64url");
    return {
      accessToken,
      refreshToken,
      sessionId: randomUUID(),
      accessHash: hashToken(accessToken),
      refreshHash: hashToken(refreshToken),
    };
  }
  async verify(email: string, code: string, ip: string) {
    await this.limit(`verify-ip:${ip}`, 60, 900);
    const tokens = this.tokens();
    const userId = await this.repository.verify(
      email,
      this.digest(`otp:${email}:${code}`),
      tokens,
    );
    if (!userId) throw new UnauthorizedException();
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: 900,
      userId,
    };
  }
  async authenticate(token: string): Promise<Identity> {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new UnauthorizedException();
    const identity = await this.repository.authenticate(hashToken(token));
    if (!identity) throw new UnauthorizedException();
    return identity;
  }
  async refresh(token: string, ip: string, kind: "patient" | "staff" = "patient") {
    await this.limit(`refresh-ip:${ip}`, 60, 900);
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new UnauthorizedException();
    const tokens = this.tokens();
    const userId = await this.repository.rotate(hashToken(token), tokens, kind);
    if (!userId) throw new UnauthorizedException();
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: 900,
      userId,
    };
  }
  async logout(sessionId: string): Promise<void> {
    await this.repository.logout(sessionId);
  }
  hasActiveRole(userId: string, role: string) {
    return this.repository.hasActiveRole(userId, role);
  }
}
