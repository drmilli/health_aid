import { timingSafeEqual } from "node:crypto";
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import type { Identity, SessionTokens } from "./auth.types";
@Injectable()
export class AuthRepository {
  adminUsers(actor: string, offset: number) {
    return this.transaction(async (c) => {
      const items = (
        await c.query(
          "SELECT id,status,created_at FROM users ORDER BY created_at,id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows;
      await c.query(
        "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'read','admin',$1)",
        [actor],
      );
      return { items, offset, limit: 50 };
    });
  }
  adminStatus(
    actor: string,
    id: string,
    status: "active" | "suspended",
    evidence: string,
  ) {
    return this.transaction(async (c) => {
      if (actor === id) throw new ForbiddenException();
      const user = (
        await c.query("SELECT status FROM users WHERE id=$1 FOR UPDATE", [id])
      ).rows[0];
      if (!user) throw new NotFoundException();
      if (
        (
          await c.query(
            "SELECT 1 FROM user_roles WHERE user_id=$1 AND role='admin'",
            [id],
          )
        ).rows.length
      )
        throw new ForbiddenException();
      if (!["active", "suspended"].includes(user.status))
        throw new ConflictException();
      await c.query("UPDATE users SET status=$2 WHERE id=$1", [id, status]);
      if (status === "suspended")
        await c.query(
          "UPDATE auth_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE user_id=$1",
          [id],
        );
      await c.query(
        "INSERT INTO admin_actions(actor_id,target_user_id,action,evidence_reference) VALUES($1,$2,$3,$4)",
        [actor, id, status, evidence],
      );
      await c.query(
        "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','user',$2)",
        [actor, id],
      );
      return { id, status };
    });
  }

  constructor(private readonly database: DatabaseService) {}
  private pool() {
    if (!this.database.pool) throw new ServiceUnavailableException();
    return this.database.pool;
  }
  private async transaction<T>(
    work: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await this.pool().connect();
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
  async rateLimit(
    bucket: string,
    maximum: number,
    seconds: number,
  ): Promise<boolean> {
    const result = await this.pool().query<{ count: number }>(
      `INSERT INTO auth_rate_limits(bucket,count,reset_at)
      VALUES ($1,1,now()+$2*interval '1 second') ON CONFLICT(bucket) DO UPDATE
      SET count=CASE WHEN auth_rate_limits.reset_at<=now() THEN 1 ELSE auth_rate_limits.count+1 END,
      reset_at=CASE WHEN auth_rate_limits.reset_at<=now() THEN now()+$2*interval '1 second' ELSE auth_rate_limits.reset_at END RETURNING count`,
      [bucket, seconds],
    );
    return (result.rows[0]?.count ?? maximum + 1) <= maximum;
  }
  async createChallenge(
    email: string,
    id: string,
    hash: string,
  ): Promise<boolean> {
    const result = await this.pool().query(
      `INSERT INTO email_otp_challenges(email,challenge_id,code_hash,expires_at)
      VALUES ($1,$2,$3,now()+interval '10 minutes') ON CONFLICT(email) DO UPDATE SET
      challenge_id=$2,code_hash=$3,expires_at=now()+interval '10 minutes',attempts=0,consumed_at=NULL,created_at=now()
      WHERE email_otp_challenges.created_at<=now()-interval '60 seconds' RETURNING email`,
      [email, id, hash],
    );
    return result.rows.length > 0;
  }
  async invalidateChallenge(id: string): Promise<void> {
    await this.pool().query(
      "UPDATE email_otp_challenges SET consumed_at=now() WHERE challenge_id=$1",
      [id],
    );
  }
  async verify(
    email: string,
    hash: string,
    tokens: SessionTokens,
  ): Promise<string | null> {
    return this.transaction(async (client) => {
      const challenge = await client.query<{
        code_hash: string;
        attempts: number;
        valid: boolean;
      }>(
        `SELECT code_hash,attempts,(expires_at>now() AND consumed_at IS NULL) AS valid FROM email_otp_challenges WHERE email=$1 FOR UPDATE`,
        [email],
      );
      const row = challenge.rows[0];
      if (!row?.valid || row.attempts >= 5) return null;
      // Persist every failed attempt: returning null commits, throwing would roll back.
      await client.query(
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
      await client.query(
        "UPDATE email_otp_challenges SET consumed_at=now() WHERE email=$1",
        [email],
      );
      const existing = await client.query<{ id: string; status: string }>(
        "SELECT id,status FROM users WHERE lower(email)=$1 FOR UPDATE",
        [email],
      );
      let user = existing.rows[0];
      if (user && !["active", "pending"].includes(user.status)) return null;
      if (user) {
        const staff = await client.query(
          "SELECT 1 FROM user_roles WHERE user_id=$1 AND role NOT IN ('patient','caregiver')",
          [user.id],
        );
        if (staff.rows.length) return null; // Staff must use a separate MFA-capable flow.
      } else {
        const inserted = await client.query<{ id: string; status: string }>(
          "INSERT INTO users(email,status,email_verified_at) VALUES ($1,'active',now()) RETURNING id,status",
          [email],
        );
        user = inserted.rows[0];
      }
      if (!user) throw new ServiceUnavailableException();
      await client.query(
        "UPDATE users SET email_verified_at=coalesce(email_verified_at,now()),status='active',updated_at=now() WHERE id=$1",
        [user.id],
      );
      await client.query(
        "INSERT INTO user_roles(user_id,role) VALUES ($1,'patient') ON CONFLICT DO NOTHING",
        [user.id],
      );
      await client.query(
        `INSERT INTO auth_sessions(id,user_id,access_hash,refresh_hash,access_expires_at,refresh_expires_at)
        VALUES($1,$2,$3,$4,now()+interval '15 minutes',now()+interval '7 days')`,
        [tokens.sessionId, user.id, tokens.accessHash, tokens.refreshHash],
      );
      await client.query(
        "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','user',$1)",
        [user.id],
      );
      return user.id;
    });
  }
  async authenticate(accessHash: string): Promise<Identity | null> {
    const result = await this.pool().query<Identity>(
      `SELECT s.id AS "sessionId",u.id AS "userId",u.email,
      ARRAY(SELECT role FROM user_roles WHERE user_id=u.id) AS roles,
      (s.mfa_verified_at IS NOT NULL AND s.mfa_verified_at>=s.created_at AND s.mfa_verified_at<=now()) AS "mfaVerified" FROM auth_sessions s JOIN users u ON u.id=s.user_id
      WHERE s.access_hash=$1 AND s.access_expires_at>now() AND s.refresh_expires_at>now() AND s.revoked_at IS NULL AND u.status='active'
      AND (
        (s.kind='patient' AND NOT EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role NOT IN ('patient','caregiver')))
        OR (s.kind='staff' AND s.mfa_verified_at IS NOT NULL AND EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role NOT IN ('patient','caregiver'))))`,
      [accessHash],
    );
    return result.rows[0] ?? null;
  }
  async rotate(
    oldHash: string,
    tokens: SessionTokens,
    kind: "patient" | "staff" = "patient",
  ): Promise<string | null> {
    return this.transaction(async (client) => {
      // Retain all used hashes until absolute expiry to detect replay of older rotations.
      const used = await client.query<{ session_id: string }>(
        "SELECT session_id FROM used_refresh_tokens WHERE token_hash=$1",
        [oldHash],
      );
      if (used.rows[0]) {
        await client.query(
          "UPDATE auth_sessions SET revoked_at=now() WHERE id=$1",
          [used.rows[0].session_id],
        );
        return null;
      }
      const result = await client.query<{
        id: string;
        user_id: string;
        refresh_expires_at: Date;
      }>(
        `SELECT s.* FROM auth_sessions s JOIN users u ON u.id=s.user_id
        WHERE s.refresh_hash=$1 AND s.revoked_at IS NULL AND s.refresh_expires_at>now() AND u.status='active' AND s.kind=$2
        AND (
        (s.kind='patient' AND NOT EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role NOT IN ('patient','caregiver')))
        OR (s.kind='staff' AND s.mfa_verified_at IS NOT NULL AND EXISTS(SELECT 1 FROM user_roles r WHERE r.user_id=u.id AND r.role NOT IN ('patient','caregiver')))) FOR UPDATE OF s`,
        [oldHash, kind],
      );
      const session = result.rows[0];
      if (!session) return null;
      await client.query(
        "INSERT INTO used_refresh_tokens(token_hash,session_id,expires_at) VALUES($1,$2,$3)",
        [oldHash, session.id, session.refresh_expires_at],
      );
      await client.query(
        "UPDATE auth_sessions SET access_hash=$1,refresh_hash=$2,access_expires_at=least(now()+interval '15 minutes',refresh_expires_at) WHERE id=$3",
        [tokens.accessHash, tokens.refreshHash, session.id],
      );
      return session.user_id;
    });
  }
  async logout(sessionId: string): Promise<void> {
    await this.pool().query(
      "UPDATE auth_sessions SET revoked_at=now() WHERE id=$1",
      [sessionId],
    );
  }
  async hasActiveRole(userId: string, role: string): Promise<boolean> {
    const result = await this.pool().query(
      `SELECT 1 FROM users u JOIN user_roles r ON r.user_id=u.id WHERE u.id=$1 AND u.status='active' AND r.role=$2`,
      [userId, role],
    );
    return result.rows.length > 0;
  }
}
