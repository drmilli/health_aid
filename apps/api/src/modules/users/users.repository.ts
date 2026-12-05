import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { CompleteProfileDto, UpdateProfileDto } from "./dto/profile.dto";
export interface Profile {
  version: number;
  allergies: string[];
  chronicConditions: string[];
  firstName: string;
  lastName: string;
  phoneNumber: string;
  phoneVerified: boolean;
  dateOfBirth: string | null;
  gender: string | null;
  city: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
}
@Injectable()
export class UsersRepository {
  async notificationContact(c: PoolClient, id: string) {
    return (
      await c.query(
        "SELECT u.email,CASE WHEN p.phone_verified_at IS NOT NULL THEN p.contact_phone ELSE NULL END AS phone FROM users u LEFT JOIN user_profiles p ON p.user_id=u.id WHERE u.id=$1 AND u.status='active' AND u.email_verified_at IS NOT NULL",
        [id],
      )
    ).rows[0] as { email: string; phone: string | null } | undefined;
  }

  constructor(private readonly database: DatabaseService) {}
  private async transaction<T>(
    work: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const client = await this.database.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  async hasCurrentOnboarding(
    userId: string,
    consentVersion: string,
  ): Promise<boolean> {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const result = await this.database.pool.query<{ allowed: boolean }>(
      `SELECT EXISTS(
      SELECT 1 FROM user_profiles p WHERE p.user_id=$1 AND EXISTS(
        SELECT 1 FROM consents c WHERE c.patient_user_id=p.user_id AND c.type='data_processing'
        AND c.version=$2 AND c.revoked_at IS NULL AND (c.expires_at IS NULL OR c.expires_at>now())
      )) AS allowed`,
      [userId, consentVersion],
    );
    return result.rows[0]?.allowed === true;
  }
  async profile(userId: string): Promise<Profile | null> {
    return this.transaction(async (client) => {
      const result = await client.query<Profile>(
        `SELECT version,allergies,chronic_conditions AS "chronicConditions",first_name AS "firstName",last_name AS "lastName",contact_phone AS "phoneNumber",
        phone_verified_at IS NOT NULL AS "phoneVerified",to_char(date_of_birth,'YYYY-MM-DD') AS "dateOfBirth",gender,city,
        emergency_contact_name AS "emergencyContactName",emergency_contact_phone AS "emergencyContactPhone" FROM user_profiles WHERE user_id=$1`,
        [userId],
      );
      await client.query(
        "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'read','user',$1)",
        [userId],
      );
      return result.rows[0] ?? null;
    });
  }
  async complete(
    userId: string,
    profile: CompleteProfileDto,
  ): Promise<boolean> {
    return this.transaction(async (client) => {
      const result = await client.query(
        `INSERT INTO user_profiles(user_id,first_name,last_name,contact_phone,date_of_birth,gender,city,emergency_contact_name,emergency_contact_phone)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(user_id) DO NOTHING RETURNING user_id`,
        [
          userId,
          profile.firstName,
          profile.lastName,
          profile.phoneNumber,
          profile.dateOfBirth ?? null,
          profile.gender ?? null,
          profile.city ?? null,
          profile.emergencyContactName ?? null,
          profile.emergencyContactPhone ?? null,
        ],
      );
      if (!result.rows.length) return false;
      const consent = await client.query<{ id: string }>(
        "INSERT INTO consents(patient_user_id,type,version) VALUES($1,'data_processing',$2) RETURNING id",
        [userId, profile.consentVersion],
      );
      await client.query(
        "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','consent',$2)",
        [userId, consent.rows[0]?.id],
      );
      await client.query(
        "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','user',$1)",
        [userId],
      );
      return true;
    });
  }
  async update(
    userId: string,
    dto: UpdateProfileDto,
    consentVersion: string | undefined,
  ) {
    return this.transaction(async (client) => {
      const current = await client.query(
        "SELECT version FROM user_profiles WHERE user_id=$1 FOR UPDATE",
        [userId],
      );
      if (!current.rows.length) throw new NotFoundException();
      if (current.rows[0].version !== dto.version)
        throw new ConflictException();
      // Serialize with consent grants/revocations on the same profile lock.
      const consent = await client.query(
        `SELECT 1 FROM consents WHERE patient_user_id=$1 AND type='data_processing'
        AND version=$2 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>now())`,
        [userId, consentVersion ?? ""],
      );
      if (!consent.rows.length) throw new ForbiddenException();
      const columns: Record<string, string> = {
        firstName: "first_name",
        lastName: "last_name",
        phoneNumber: "contact_phone",
        dateOfBirth: "date_of_birth",
        gender: "gender",
        city: "city",
        emergencyContactName: "emergency_contact_name",
        emergencyContactPhone: "emergency_contact_phone",
        allergies: "allergies",
        chronicConditions: "chronic_conditions",
      };
      const values: unknown[] = [userId];
      const updates: string[] = [];
      for (const [key, column] of Object.entries(columns)) {
        const value = dto[key as keyof UpdateProfileDto];
        if (value !== undefined) {
          values.push(value);
          updates.push(`${column}=$${values.length}`);
        }
      }
      if (dto.phoneNumber !== undefined) {
        values.push(dto.phoneNumber);
        updates.push(
          `phone_verified_at=CASE WHEN contact_phone=$${values.length} THEN phone_verified_at ELSE NULL END`,
        );
      }
      await client.query(
        `UPDATE user_profiles SET ${updates.join(",")},version=version+1,updated_at=now() WHERE user_id=$1`,
        values,
      );
      await this.audit(client, userId, "write");
      return { version: dto.version + 1 };
    });
  }
  private async audit(
    client: PoolClient,
    userId: string,
    action: "read" | "write" | "export",
    consentId?: string,
  ) {
    await client.query(
      "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,$2,$3,$4)",
      [userId, action, consentId ? "consent" : "user", consentId ?? userId],
    );
  }
  async consents(userId: string, offset: number) {
    return this.transaction(async (client) => {
      const result = await client.query(
        `SELECT id,type,version,granted_at AS "grantedAt",expires_at AS "expiresAt",revoked_at AS "revokedAt"
        FROM consents WHERE patient_user_id=$1 ORDER BY granted_at DESC,id LIMIT 50 OFFSET $2`,
        [userId, offset],
      );
      for (const row of result.rows)
        await this.audit(client, userId, "read", row.id);
      return { items: result.rows, offset, limit: 50 };
    });
  }
  async grantConsent(userId: string, version: string) {
    return this.transaction(async (client) => {
      const profile = await client.query(
        "SELECT user_id FROM user_profiles WHERE user_id=$1 FOR UPDATE",
        [userId],
      );
      if (!profile.rows.length) throw new NotFoundException();
      const previous = await client.query(
        `UPDATE consents SET revoked_at=now() WHERE patient_user_id=$1 AND type='data_processing' AND revoked_at IS NULL RETURNING id`,
        [userId],
      );
      for (const row of previous.rows)
        await this.audit(client, userId, "write", row.id);
      const result = await client.query(
        `INSERT INTO consents(patient_user_id,type,version) VALUES($1,'data_processing',$2) RETURNING id,version`,
        [userId, version],
      );
      await this.audit(client, userId, "write", result.rows[0].id);
      return result.rows[0];
    });
  }
  async revokeConsent(userId: string, id: string) {
    return this.transaction(async (client) => {
      await client.query(
        "SELECT user_id FROM user_profiles WHERE user_id=$1 FOR UPDATE",
        [userId],
      );
      const result = await client.query(
        "UPDATE consents SET revoked_at=COALESCE(revoked_at,now()) WHERE id=$1 AND patient_user_id=$2 RETURNING id",
        [id, userId],
      );
      if (!result.rows.length) throw new NotFoundException();
      await this.audit(client, userId, "write", id);
    });
  }
  async privacyRequests(userId: string, offset: number) {
    return this.transaction(async (client) => {
      const result = await client.query(
        `SELECT id,type,status,created_at AS "createdAt",updated_at AS "updatedAt" FROM privacy_requests WHERE user_id=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2`,
        [userId, offset],
      );
      await this.audit(client, userId, "read");
      return { items: result.rows, offset, limit: 50 };
    });
  }
  async requestPrivacy(userId: string, type: "export" | "deletion") {
    return this.transaction(async (client) => {
      const result = await client.query(
        `INSERT INTO privacy_requests(user_id,type) VALUES($1,$2)
        ON CONFLICT(user_id,type) WHERE status='pending' DO UPDATE SET type=EXCLUDED.type
        RETURNING id,type,status,created_at AS "createdAt"`,
        [userId, type],
      );
      await this.audit(client, userId, "write");
      return result.rows[0];
    });
  }
  async cancelPrivacy(userId: string, id: string) {
    return this.transaction(async (client) => {
      const result = await client.query(
        `UPDATE privacy_requests SET status='cancelled',updated_at=now() WHERE id=$1 AND user_id=$2 AND status IN ('pending','cancelled') RETURNING id`,
        [id, userId],
      );
      if (!result.rows.length) throw new NotFoundException();
      await this.audit(client, userId, "write");
    });
  }
  async currentConsentInTransaction(
    client: PoolClient,
    userId: string,
    version: string,
  ): Promise<boolean> {
    const profile = await client.query(
      "SELECT user_id FROM user_profiles WHERE user_id=$1 FOR SHARE",
      [userId],
    );
    if (!profile.rows.length) return false;
    const result = await client.query(
      `SELECT 1 FROM consents WHERE patient_user_id=$1 AND type='data_processing' AND version=$2 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>now())`,
      [userId, version],
    );
    return result.rows.length > 0;
  }
}
