import { timingSafeEqual } from "node:crypto";
import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import type { SessionTokens } from "./auth.types";

const STAFF =
  "EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role NOT IN ('patient','caregiver'))";

export interface StaffTicket {
  user_id: string;
  email: string;
  purpose: "register" | "authenticate" | null;
  challenge: string | null;
}
export interface StaffPasskey {
  id: string;
  credential_id: string;
  public_key: Buffer;
  counter: string;
  transports: string[];
}

@Injectable()
export class StaffAuthRepository {
  constructor(private readonly database: DatabaseService) {}

  async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const client = await this.database.pool.connect();
    try {
      await client.query("BEGIN");
      const value = await work(client);
      await client.query("COMMIT");
      return value;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async activeStaff(email: string): Promise<boolean> {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const result = await this.database.pool.query(
      `SELECT 1 FROM users u WHERE lower(u.email)=$1 AND u.status='active' AND ${STAFF}`,
      [email],
    );
    return result.rows.length > 0;
  }

  /** Checks the emailed code (5 attempts) and, for an active staff member, issues a sign-in ticket. */
  verifyOtp(email: string, hash: string, ticketHash: string) {
    return this.transaction(async (c) => {
      const row = (
        await c.query<{ code_hash: string; attempts: number; valid: boolean }>(
          "SELECT code_hash,attempts,(expires_at>now() AND consumed_at IS NULL) AS valid FROM email_otp_challenges WHERE email=$1 FOR UPDATE",
          [email],
        )
      ).rows[0];
      if (!row?.valid || row.attempts >= 5) return null;
      // Failed attempts are kept: returning null commits.
      await c.query(
        "UPDATE email_otp_challenges SET attempts=attempts+1 WHERE email=$1",
        [email],
      );
      const expected = Buffer.from(row.code_hash, "hex");
      const supplied = Buffer.from(hash, "hex");
      if (
        expected.length !== supplied.length ||
        !timingSafeEqual(expected, supplied)
      )
        return null;
      await c.query(
        "UPDATE email_otp_challenges SET consumed_at=now() WHERE email=$1",
        [email],
      );
      const user = (
        await c.query<{ id: string; passkeys: number }>(
          `SELECT u.id,(SELECT count(*)::int FROM staff_passkeys p WHERE p.user_id=u.id AND p.revoked_at IS NULL) AS passkeys
           FROM users u WHERE lower(u.email)=$1 AND u.status='active' AND ${STAFF}`,
          [email],
        )
      ).rows[0];
      if (!user) return null;
      await c.query(
        "INSERT INTO staff_sign_in_tickets(ticket_hash,user_id,expires_at) VALUES($1,$2,now()+interval '10 minutes')",
        [ticketHash, user.id],
      );
      return { userId: user.id, passkeyRegistered: user.passkeys > 0 };
    });
  }

  /** Locks a usable ticket (unexpired, unused, under 5 attempts, staff still active). */
  async lockTicket(
    c: PoolClient,
    ticketHash: string,
  ): Promise<StaffTicket | null> {
    const ticket = (
      await c.query<StaffTicket>(
        `SELECT t.user_id,u.email,t.purpose,t.challenge FROM staff_sign_in_tickets t JOIN users u ON u.id=t.user_id
         WHERE t.ticket_hash=$1 AND t.expires_at>now() AND t.consumed_at IS NULL AND t.attempts<5 AND u.status='active' AND ${STAFF}
         FOR UPDATE OF t`,
        [ticketHash],
      )
    ).rows[0];
    if (!ticket) return null;
    await c.query(
      "UPDATE staff_sign_in_tickets SET attempts=attempts+1 WHERE ticket_hash=$1",
      [ticketHash],
    );
    return ticket;
  }

  async setChallenge(
    c: PoolClient,
    ticketHash: string,
    purpose: "register" | "authenticate",
    challenge: string,
  ) {
    await c.query(
      "UPDATE staff_sign_in_tickets SET purpose=$2,challenge=$3 WHERE ticket_hash=$1",
      [ticketHash, purpose, challenge],
    );
  }

  /** The setup code's stored hash, if one is still usable; each check counts as an attempt (5 max). */
  async lockSetupCode(c: PoolClient, userId: string): Promise<string | null> {
    const row = (
      await c.query<{ code_hash: string }>(
        "SELECT code_hash FROM staff_setup_codes WHERE user_id=$1 AND expires_at>now() AND attempts<5 FOR UPDATE",
        [userId],
      )
    ).rows[0];
    if (!row) return null;
    await c.query(
      "UPDATE staff_setup_codes SET attempts=attempts+1 WHERE user_id=$1",
      [userId],
    );
    return row.code_hash;
  }

  async passkeys(c: PoolClient, userId: string): Promise<StaffPasskey[]> {
    return (
      await c.query<StaffPasskey>(
        "SELECT id,credential_id,public_key,counter,transports FROM staff_passkeys WHERE user_id=$1 AND revoked_at IS NULL ORDER BY created_at",
        [userId],
      )
    ).rows;
  }

  async addPasskey(
    c: PoolClient,
    userId: string,
    passkey: {
      credentialId: string;
      publicKey: Uint8Array;
      counter: number;
      transports: string[];
      deviceType: string;
      backedUp: boolean;
    },
  ) {
    await c.query(
      `INSERT INTO staff_passkeys(user_id,credential_id,public_key,counter,transports,device_type,backed_up) VALUES($1,$2,$3,$4,$5,$6,$7)`,
      [
        userId,
        passkey.credentialId,
        Buffer.from(passkey.publicKey),
        passkey.counter,
        passkey.transports,
        passkey.deviceType,
        passkey.backedUp,
      ],
    );
    await c.query("DELETE FROM staff_setup_codes WHERE user_id=$1", [userId]);
    await c.query(
      "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','user',$1)",
      [userId],
    );
  }

  async usePasskey(c: PoolClient, id: string, counter: number) {
    await c.query(
      "UPDATE staff_passkeys SET counter=$2,last_used_at=now() WHERE id=$1",
      [id, counter],
    );
  }

  /** A staff session with MFA evidence (the passkey step), valid for 12 hours. */
  async createSession(
    c: PoolClient,
    ticketHash: string,
    userId: string,
    tokens: SessionTokens,
  ) {
    await c.query(
      "UPDATE staff_sign_in_tickets SET consumed_at=now() WHERE ticket_hash=$1",
      [ticketHash],
    );
    await c.query(
      `INSERT INTO auth_sessions(id,user_id,access_hash,refresh_hash,access_expires_at,refresh_expires_at,kind,mfa_verified_at)
       VALUES($1,$2,$3,$4,now()+interval '15 minutes',now()+interval '12 hours','staff',now())`,
      [tokens.sessionId, userId, tokens.accessHash, tokens.refreshHash],
    );
    await c.query(
      "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','user',$1)",
      [userId],
    );
  }
}
