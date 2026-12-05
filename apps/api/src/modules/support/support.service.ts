import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { NotificationsService } from "../notifications/notifications.service";
import type { Identity } from "../auth/auth.types";
import {
  TicketDto,
  SupportMessageDto,
  TicketActionDto,
  ArticleDto,
} from "./support.dto";
@Injectable()
export class SupportService {
  constructor(
    private readonly db: DatabaseService,
    private readonly notifications: NotificationsService,
  ) {}
  private async access(
    c: PoolClient,
    identity: Identity,
    id: string,
    staff: boolean,
  ) {
    const t = (
      await c.query("SELECT * FROM support_tickets WHERE id=$1 FOR UPDATE", [
        id,
      ])
    ).rows[0];
    if (!t || (!staff && t.user_id !== identity.userId))
      throw new NotFoundException();
    if (staff && t.assigned_to !== identity.userId)
      throw new ForbiddenException();
    return t;
  }
  create(identity: Identity, d: TicketDto) {
    return transaction(this.db, async (c) => {
      await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
        identity.userId,
      ]);
      const old = (
        await c.query(
          "SELECT * FROM support_tickets WHERE user_id=$1 AND request_key=$2",
          [identity.userId, d.requestKey],
        )
      ).rows[0];
      if (old) {
        const m = (
          await c.query(
            "SELECT body FROM support_messages WHERE ticket_id=$1 ORDER BY created_at,id LIMIT 1",
            [old.id],
          )
        ).rows[0];
        if (
          old.category !== d.category ||
          old.subject !== d.subject ||
          m.body !== d.message
        )
          throw new ConflictException();
        return old;
      }
      if (
        (
          await c.query(
            "SELECT count(*)::int n FROM support_tickets WHERE user_id=$1 AND state NOT IN ('closed','resolved')",
            [identity.userId],
          )
        ).rows[0].n >= 20
      )
        throw new ConflictException();
      const t = (
        await c.query(
          "INSERT INTO support_tickets(user_id,request_key,category,subject) VALUES($1,$2,$3,$4) RETURNING *",
          [identity.userId, d.requestKey, d.category, d.subject],
        )
      ).rows[0];
      await c.query(
        "INSERT INTO support_messages(ticket_id,sender_id,request_key,body) VALUES($1,$2,$3,$4)",
        [t.id, identity.userId, d.requestKey, d.message],
      );
      await audit(c, identity.userId, "support", t.id);
      return t;
    });
  }
  list(identity: Identity, offset: number, staff = false) {
    return transaction(this.db, async (c) => {
      const items = (
        await c.query(
          staff
            ? "SELECT id,category,state,assigned_to,version,created_at FROM support_tickets WHERE state<>'closed' ORDER BY created_at,id LIMIT 50 OFFSET $1"
            : "SELECT * FROM support_tickets WHERE user_id=$2 ORDER BY created_at DESC,id LIMIT 50 OFFSET $1",
          staff ? [offset] : [offset, identity.userId],
        )
      ).rows;
      for (const t of items)
        await audit(c, identity.userId, "support", t.id, "read");
      return { items, offset, limit: 50 };
    });
  }
  messages(identity: Identity, id: string, offset: number, staff = false) {
    return transaction(this.db, async (c) => {
      await this.access(c, identity, id, staff);
      const items = (
        await c.query(
          "SELECT id,sender_id,body,created_at FROM support_messages WHERE ticket_id=$1 ORDER BY created_at,id LIMIT 50 OFFSET $2",
          [id, offset],
        )
      ).rows;
      await audit(c, identity.userId, "support", id, "read");
      return { items, offset, limit: 50 };
    });
  }
  message(identity: Identity, id: string, d: SupportMessageDto, staff = false) {
    return transaction(this.db, async (c) => {
      const t = await this.access(c, identity, id, staff);
      if (["resolved", "closed"].includes(t.state))
        throw new ConflictException();
      const old = (
        await c.query(
          "SELECT * FROM support_messages WHERE ticket_id=$1 AND sender_id=$2 AND request_key=$3",
          [id, identity.userId, d.requestKey],
        )
      ).rows[0];
      if (old) {
        if (old.body !== d.body) throw new ConflictException();
        return old;
      }
      const m = (
        await c.query(
          "INSERT INTO support_messages(ticket_id,sender_id,request_key,body) VALUES($1,$2,$3,$4) RETURNING id,sender_id,body,created_at",
          [id, identity.userId, d.requestKey, d.body],
        )
      ).rows[0];
      const recipient = staff ? t.user_id : t.assigned_to;
      if (recipient)
        await this.notifications.enqueue(c, recipient, "support:" + m.id);
      await audit(c, identity.userId, "support", id);
      return m;
    });
  }
  action(identity: Identity, id: string, d: TicketActionDto, staff = false) {
    return transaction(this.db, async (c) => {
      const t = (
        await c.query("SELECT * FROM support_tickets WHERE id=$1 FOR UPDATE", [
          id,
        ])
      ).rows[0];
      if (!t || (!staff && t.user_id !== identity.userId))
        throw new NotFoundException();
      if (t.version !== d.version) throw new ConflictException();
      let state = t.state,
        assigned = t.assigned_to;
      if (d.action === "claim") {
        if (
          !staff ||
          (t.assigned_to && t.assigned_to !== identity.userId) ||
          !["open", "escalated"].includes(t.state)
        )
          throw new ForbiddenException();
        assigned = identity.userId;
        state = "in_progress";
      } else {
        if (staff && t.assigned_to !== identity.userId)
          throw new ForbiddenException();
        if (
          d.action === "escalate" &&
          ["open", "in_progress"].includes(t.state)
        ) {
          state = "escalated";
          assigned = null;
        } else if (
          d.action === "resolve" &&
          staff &&
          ["open", "in_progress", "escalated"].includes(t.state)
        )
          state = "resolved";
        else if (d.action === "close" && t.state === "resolved")
          state = "closed";
        else if (
          d.action === "reopen" &&
          !staff &&
          ["resolved", "closed"].includes(t.state)
        )
          state = "open";
        else throw new ConflictException();
      }
      const r = (
        await c.query(
          "UPDATE support_tickets SET state=$2,assigned_to=$3,version=version+1,evidence_reference=$4,updated_at=now() WHERE id=$1 RETURNING *",
          [id, state, assigned, d.evidenceReference],
        )
      ).rows[0];
      await this.notifications.enqueue(
        c,
        t.user_id,
        "ticket:" + id + ":" + r.version,
      );
      await audit(c, identity.userId, "support", id);
      return r;
    });
  }
  articles(offset: number) {
    return transaction(this.db, async (c) => ({
      items: (
        await c.query(
          "SELECT id,title,body,version FROM help_articles WHERE published ORDER BY updated_at DESC,id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows,
      offset,
      limit: 50,
    }));
  }
  article(actor: string, d: ArticleDto, id?: string) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          id
            ? "UPDATE help_articles SET title=$2,body=$3,published=$4,version=version+1,updated_at=now() WHERE id=$1 AND version=$5 RETURNING *"
            : "INSERT INTO help_articles(title,body,published) VALUES($1,$2,$3) RETURNING *",
          id
            ? [id, d.title, d.body, d.published, d.version]
            : [d.title, d.body, d.published],
        )
      ).rows[0];
      if (!r) throw new ConflictException();
      await audit(c, actor, "support", r.id);
      return r;
    });
  }
}
