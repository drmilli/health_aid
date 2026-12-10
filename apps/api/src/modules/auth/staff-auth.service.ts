import {
  HttpException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { ENVIRONMENT, Environment, isSignInTestEmail } from "../../config/environment";
import { OTP_EMAIL, OtpEmail } from "../../integrations/email/email.adapter";
import { AuthRepository } from "./auth.repository";
import { AuthService, hashToken } from "./auth.service";
import { sameHash, setupCodeHash } from "./staff-setup-code";
import { StaffAuthRepository } from "./staff-auth.repository";

const STAFF_SESSION_SECONDS = 12 * 60 * 60;

/**
 * Staff sign-in: an emailed code proves the address, then a passkey proves the person (MFA).
 * A first passkey can only be registered with a one-time setup code issued by an operator, so
 * someone with access to the mailbox alone can't enrol.
 */
@Injectable()
export class StaffAuthService {
  constructor(
    private readonly repository: StaffAuthRepository,
    private readonly auth: AuthRepository,
    private readonly sessions: AuthService,
    @Inject(ENVIRONMENT) private readonly env: Environment,
    @Inject(OTP_EMAIL) private readonly email: OtpEmail,
  ) {}

  private relyingParty() {
    if (
      !this.env.WEBAUTHN_RP_ID ||
      !this.env.WEBAUTHN_ORIGINS ||
      !this.env.AUTH_OTP_SECRET
    )
      throw new ServiceUnavailableException();
    return {
      rpID: this.env.WEBAUTHN_RP_ID,
      origins: this.env.WEBAUTHN_ORIGINS.split(",").map((value) =>
        value.trim(),
      ),
      secret: this.env.AUTH_OTP_SECRET,
    };
  }

  private digest(value: string): string {
    return createHmac("sha256", this.relyingParty().secret)
      .update(value)
      .digest("hex");
  }

  private async limit(key: string, maximum: number, seconds: number) {
    if (!(await this.auth.rateLimit(this.digest(key), maximum, seconds)))
      throw new HttpException("Too many requests", 429);
  }

  async requestOtp(email: string, ip: string): Promise<{ message: string; testCode?: string }> {
    this.relyingParty();
    await this.limit(`staff-request-ip:${ip}`, 20, 3600);
    await this.limit(`staff-request-email:${email}`, 5, 3600);
    // Codes go only to active staff; the reply is the same either way.
    if (await this.repository.activeStaff(email)) {
      const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
      const id = randomUUID();
      if (
        await this.auth.createChallenge(
          email,
          id,
          this.digest(`staff-otp:${email}:${code}`),
        )
      ) {
        // Test mode (SIGN_IN_TEST_EMAILS): the code goes back to the screen. A passkey is still
        // required after it, so the code alone never opens a staff account.
        if (isSignInTestEmail(this.env, email)) {
          process.stdout.write("[test mode] staff sign-in code returned to the screen\n");
          return { message: "Test mode: your code is shown on screen.", testCode: code };
        }
        try {
          await this.email.send(email, code, id);
        } catch {
          await this.auth.invalidateChallenge(id);
          throw new ServiceUnavailableException();
        }
      }
    }
    return {
      message: "If this is a staff account, a verification code has been sent.",
    };
  }

  async verifyOtp(email: string, code: string, ip: string) {
    this.relyingParty();
    await this.limit(`staff-verify-ip:${ip}`, 30, 900);
    const ticket = randomBytes(32).toString("base64url");
    const result = await this.repository.verifyOtp(
      email,
      this.digest(`staff-otp:${email}:${code}`),
      hashToken(ticket),
    );
    if (!result) throw new UnauthorizedException();
    return {
      ticket,
      passkeyRegistered: result.passkeyRegistered,
      expiresIn: 600,
    };
  }

  async registrationOptions(ticket: string, setupCode: string, ip: string) {
    const rp = this.relyingParty();
    await this.limit(`staff-passkey-ip:${ip}`, 30, 900);
    const options = await this.repository.transaction(async (c) => {
      const row = await this.repository.lockTicket(c, hashToken(ticket));
      if (!row) return null;
      const stored = await this.repository.lockSetupCode(c, row.user_id);
      if (
        !stored ||
        !sameHash(stored, setupCodeHash(rp.secret, row.user_id, setupCode))
      )
        return null;
      const existing = await this.repository.passkeys(c, row.user_id);
      const result = await generateRegistrationOptions({
        rpName: "Health Aid",
        rpID: rp.rpID,
        userName: row.email,
        userID: new TextEncoder().encode(row.user_id),
        attestationType: "none",
        excludeCredentials: existing.map((key) => ({
          id: key.credential_id,
          transports: key.transports,
        })),
        authenticatorSelection: {
          residentKey: "preferred",
          userVerification: "required",
        },
        timeout: 120000,
      });
      await this.repository.setChallenge(
        c,
        hashToken(ticket),
        "register",
        result.challenge,
      );
      return result;
    });
    if (!options) throw new UnauthorizedException();
    return options;
  }

  async register(
    ticket: string,
    response: Record<string, unknown>,
    ip: string,
  ) {
    const rp = this.relyingParty();
    await this.limit(`staff-passkey-ip:${ip}`, 30, 900);
    const tokens = this.sessions.tokens();
    const userId = await this.repository.transaction(async (c) => {
      const row = await this.repository.lockTicket(c, hashToken(ticket));
      if (!row || row.purpose !== "register" || !row.challenge) return null;
      // The setup code must still be valid at the moment the passkey is saved.
      if (!(await this.repository.lockSetupCode(c, row.user_id))) return null;
      let verified;
      try {
        verified = await verifyRegistrationResponse({
          response: response as unknown as RegistrationResponseJSON,
          expectedChallenge: row.challenge,
          expectedOrigin: rp.origins,
          expectedRPID: rp.rpID,
          requireUserVerification: true,
        });
      } catch {
        return null;
      }
      if (!verified.verified) return null;
      const { credential, credentialDeviceType, credentialBackedUp } =
        verified.registrationInfo;
      await this.repository.addPasskey(c, row.user_id, {
        credentialId: credential.id,
        publicKey: credential.publicKey,
        counter: credential.counter,
        transports: credential.transports ?? [],
        deviceType: credentialDeviceType,
        backedUp: credentialBackedUp,
      });
      await this.repository.createSession(
        c,
        hashToken(ticket),
        row.user_id,
        tokens,
      );
      return row.user_id;
    });
    if (!userId) throw new UnauthorizedException();
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: 900,
      sessionSeconds: STAFF_SESSION_SECONDS,
      userId,
    };
  }

  async authenticationOptions(ticket: string, ip: string) {
    const rp = this.relyingParty();
    await this.limit(`staff-passkey-ip:${ip}`, 30, 900);
    const options = await this.repository.transaction(async (c) => {
      const row = await this.repository.lockTicket(c, hashToken(ticket));
      if (!row) return null;
      const keys = await this.repository.passkeys(c, row.user_id);
      if (!keys.length) return null;
      const result = await generateAuthenticationOptions({
        rpID: rp.rpID,
        allowCredentials: keys.map((key) => ({
          id: key.credential_id,
          transports: key.transports,
        })),
        userVerification: "required",
        timeout: 120000,
      });
      await this.repository.setChallenge(
        c,
        hashToken(ticket),
        "authenticate",
        result.challenge,
      );
      return result;
    });
    if (!options) throw new UnauthorizedException();
    return options;
  }

  async authenticate(
    ticket: string,
    response: Record<string, unknown>,
    ip: string,
  ) {
    const rp = this.relyingParty();
    await this.limit(`staff-passkey-ip:${ip}`, 30, 900);
    const tokens = this.sessions.tokens();
    const userId = await this.repository.transaction(async (c) => {
      const row = await this.repository.lockTicket(c, hashToken(ticket));
      if (!row || row.purpose !== "authenticate" || !row.challenge) return null;
      const key = (await this.repository.passkeys(c, row.user_id)).find(
        (item) => item.credential_id === response.id,
      );
      if (!key) return null;
      let verified;
      try {
        verified = await verifyAuthenticationResponse({
          response: response as unknown as AuthenticationResponseJSON,
          expectedChallenge: row.challenge,
          expectedOrigin: rp.origins,
          expectedRPID: rp.rpID,
          credential: {
            id: key.credential_id,
            publicKey: new Uint8Array(key.public_key),
            counter: Number(key.counter),
            transports: key.transports,
          },
          requireUserVerification: true,
        });
      } catch {
        return null;
      }
      if (!verified.verified) return null;
      await this.repository.usePasskey(
        c,
        key.id,
        verified.authenticationInfo.newCounter,
      );
      await this.repository.createSession(
        c,
        hashToken(ticket),
        row.user_id,
        tokens,
      );
      return row.user_id;
    });
    if (!userId) throw new UnauthorizedException();
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: 900,
      sessionSeconds: STAFF_SESSION_SECONDS,
      userId,
    };
  }
}
