import {
  Injectable,
  ServiceUnavailableException,
  NotFoundException,
} from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";
import type { OrganizationMembership } from "./authorization.types";
@Injectable()
export class AuthorizationRepository {
  constructor(private readonly database: DatabaseService) {}
  async membership(
    userId: string,
    organizationId: string,
  ): Promise<OrganizationMembership | null> {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const result = await this.database.pool.query<OrganizationMembership>(
      `SELECT m.organization_id AS "organizationId",array_agg(r.role) AS roles
      FROM organization_memberships m JOIN organization_membership_roles r ON r.organization_id=m.organization_id AND r.user_id=m.user_id
      WHERE m.user_id=$1 AND m.organization_id=$2 AND m.status='active' GROUP BY m.organization_id`,
      [userId, organizationId],
    );
    return result.rows[0] ?? null;
  }
  async members(actor: string, organizationId: string, offset: number) {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const client = await this.database.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        `SELECT m.user_id AS "userId",m.status,coalesce(array_agg(r.role) FILTER(WHERE r.role IS NOT NULL),'{}') AS roles FROM organization_memberships m LEFT JOIN organization_membership_roles r ON r.organization_id=m.organization_id AND r.user_id=m.user_id WHERE m.organization_id=$1 GROUP BY m.user_id,m.status ORDER BY m.user_id LIMIT 100 OFFSET $2`,
        [organizationId, offset],
      );
      await client.query(
        `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'read','membership',$2)`,
        [actor, organizationId],
      );
      await client.query("COMMIT");
      return { items: result.rows, offset, limit: 100 };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  async setMember(
    actor: string,
    organizationId: string,
    userId: string,
    role?: string,
  ) {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const client = await this.database.pool.connect();
    try {
      await client.query("BEGIN");
      const org = await client.query(
        "SELECT id FROM organizations WHERE id=$1 FOR UPDATE",
        [organizationId],
      );
      if (!org.rows.length) throw new NotFoundException();
      if (role) {
        // Membership never grants a global role. Only an existing active staff identity is eligible.
        const eligible = await client.query(
          `SELECT u.id FROM users u JOIN user_roles r ON r.user_id=u.id WHERE u.id=$1 AND u.status='active' AND r.role=$2 FOR SHARE OF u,r`,
          [userId, role],
        );
        if (!eligible.rows.length) throw new NotFoundException();
        await client.query(
          `INSERT INTO organization_memberships(organization_id,user_id,status) VALUES($1,$2,'active') ON CONFLICT(organization_id,user_id) DO UPDATE SET status='active'`,
          [organizationId, userId],
        );
        await client.query(
          "DELETE FROM organization_membership_roles WHERE organization_id=$1 AND user_id=$2",
          [organizationId, userId],
        );
        await client.query(
          "INSERT INTO organization_membership_roles(organization_id,user_id,role) VALUES($1,$2,$3)",
          [organizationId, userId, role],
        );
      } else {
        const result = await client.query(
          `UPDATE organization_memberships SET status='revoked' WHERE organization_id=$1 AND user_id=$2 RETURNING user_id`,
          [organizationId, userId],
        );
        if (!result.rows.length) throw new NotFoundException();
        await client.query(
          "DELETE FROM organization_membership_roles WHERE organization_id=$1 AND user_id=$2",
          [organizationId, userId],
        );
      }
      await client.query(
        `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','membership',$2)`,
        [actor, organizationId],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}
