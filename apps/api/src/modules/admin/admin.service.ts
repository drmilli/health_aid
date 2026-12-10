import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ENVIRONMENT, type Environment } from "../../config/environment";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { AuthService } from "../auth/auth.service";
import { newSetupCode, setupCodeHash } from "../auth/staff-setup-code";

const STAFF_ROLES = ["provider", "facility_admin", "vendor", "admin"];

@Injectable()
export class AdminService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auth: AuthService,
    @Inject(ENVIRONMENT) private readonly env: Environment,
  ) {}
  users(actor: string, offset: number) {
    return this.auth.adminUsers(actor, offset);
  }
  status(
    actor: string,
    id: string,
    status: "active" | "suspended",
    evidence: string,
  ) {
    return this.auth.adminStatus(actor, id, status, evidence);
  }
  auditLog(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          "SELECT id,actor_user_id,action,resource_type,resource_id,occurred_at FROM audit_events ORDER BY occurred_at DESC,id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows;
      await audit(c, actor, "admin", actor, "read");
      return { items, offset, limit: 50 };
    });
  }

  /** One account by exact email, so patients' addresses are never listed in bulk. */
  findUser(actor: string, email: string) {
    return transaction(this.db, async (c) => {
      const user = (
        await c.query(
          `SELECT u.id,u.email,u.status,u.created_at,
             COALESCE(array_agg(r.role ORDER BY r.role) FILTER (WHERE r.role IS NOT NULL),'{}') AS roles
           FROM users u LEFT JOIN user_roles r ON r.user_id=u.id
           WHERE lower(u.email)=lower($1) GROUP BY u.id`,
          [email.trim()],
        )
      ).rows[0];
      if (!user) throw new NotFoundException();
      await audit(c, actor, "user", user.id, "read");
      return user;
    });
  }

  /** Staff accounts with their sign-in state: passkeys and any unused setup code. */
  staff(actor: string, offset: number) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          `SELECT u.id,u.email,u.status,array_agg(DISTINCT r.role) AS roles,
             (SELECT count(*) FROM staff_passkeys p WHERE p.user_id=u.id AND p.revoked_at IS NULL)::int AS passkeys,
             (SELECT s.expires_at FROM staff_setup_codes s WHERE s.user_id=u.id AND s.expires_at>now() AND s.attempts<5) AS setup_code_expires_at
           FROM users u JOIN user_roles r ON r.user_id=u.id AND r.role = ANY($2)
           GROUP BY u.id ORDER BY lower(u.email),u.id LIMIT 50 OFFSET $1`,
          [offset, STAFF_ROLES],
        )
      ).rows;
      await audit(c, actor, "admin", actor, "read");
      return { items, offset, limit: 50 };
    });
  }

  /**
   * Issues a one-time passkey setup code (72 hours, 5 tries) and returns it once.
   * Not for yourself or another administrator: those go through the server script.
   * With replace, the person's passkeys are removed and they are signed out everywhere.
   */
  setupCode(actor: string, id: string, replace: boolean, evidence: string) {
    const secret = this.env.AUTH_OTP_SECRET;
    if (!secret) throw new ServiceUnavailableException();
    if (actor === id) throw new ForbiddenException();
    return transaction(this.db, async (c) => {
      const user = (
        await c.query<{ status: string; roles: string[] }>(
          `SELECT u.status,ARRAY(SELECT r.role FROM user_roles r WHERE r.user_id=u.id) AS roles
           FROM users u WHERE u.id=$1 FOR UPDATE`,
          [id],
        )
      ).rows[0];
      if (!user || !user.roles.some((role) => STAFF_ROLES.includes(role)))
        throw new NotFoundException();
      if (user.roles.includes("admin") || user.status !== "active")
        throw new ForbiddenException();
      if (replace) {
        await c.query(
          "UPDATE staff_passkeys SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL",
          [id],
        );
        await c.query(
          "UPDATE auth_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE user_id=$1",
          [id],
        );
      }
      const code = newSetupCode();
      const expires = (
        await c.query<{ expires_at: string }>(
          `INSERT INTO staff_setup_codes(user_id,code_hash,expires_at,created_by) VALUES($1,$2,now()+interval '72 hours',$3)
           ON CONFLICT(user_id) DO UPDATE SET code_hash=EXCLUDED.code_hash,expires_at=EXCLUDED.expires_at,attempts=0,created_by=EXCLUDED.created_by,created_at=now()
           RETURNING expires_at`,
          [id, setupCodeHash(secret, id, code), `admin:${actor}`],
        )
      ).rows[0]!.expires_at;
      await c.query(
        "INSERT INTO admin_actions(actor_id,target_user_id,action,evidence_reference) VALUES($1,$2,$3,$4)",
        [actor, id, replace ? "staff_setup_code_replace" : "staff_setup_code", evidence],
      );
      await audit(c, actor, "user", id);
      return { code, expiresAt: expires, passkeysRemoved: replace };
    });
  }
}
