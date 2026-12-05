import { Injectable } from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { AuthService } from "../auth/auth.service";
@Injectable()
export class AdminService {
  constructor(
    private readonly db: DatabaseService,
    private readonly auth: AuthService,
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
}
