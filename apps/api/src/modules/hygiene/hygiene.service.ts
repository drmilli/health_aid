import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";
import { audit, transaction } from "../../database/transaction";
import { notifyPatient } from "../notifications/notifications.service";
import { UsersService } from "../users";
import { WalletService } from "../wallet/wallet.service";
import type { HygieneAdminUpdateDto, HygieneRequestDto } from "./hygiene.dto";

const COLUMNS =
  "id,service,property,rooms,address,city,to_char(preferred_date,'YYYY-MM-DD') AS preferred_date,time_window,notes,state,quote_minor,scheduled_for,staff_note,paid_minor,paid_at,refunded_at,version,created_at,updated_at";

/** Lagos calendar date today, as YYYY-MM-DD. */
function lagosToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

@Injectable()
export class HygieneService {
  constructor(
    private readonly db: DatabaseService,
    private readonly users: UsersService,
    private readonly wallet: WalletService,
  ) {}

  /** Pays a quoted price from the wallet. Paying twice is refused by the wallet's own (kind, reference) key. */
  pay(actor: string, id: string, version: number) {
    return transaction(this.db, async (c) => {
      const row = (
        await c.query("SELECT state,version,quote_minor,paid_at FROM hygiene_requests WHERE id=$1 AND patient_user_id=$2 FOR UPDATE", [id, actor])
      ).rows[0];
      if (!row) throw new NotFoundException();
      if (row.version !== version || row.paid_at || !row.quote_minor || !["quoted", "scheduled"].includes(row.state)) throw new ConflictException();
      await this.wallet.postInTransaction(c, actor, -row.quote_minor, "purchase", id);
      const r = (
        await c.query(
          `UPDATE hygiene_requests SET paid_minor=quote_minor,paid_at=now(),version=version+1,updated_at=now() WHERE id=$1 RETURNING ${COLUMNS}`,
          [id],
        )
      ).rows[0];
      await audit(c, actor, "hygiene", id);
      return r;
    });
  }

  /** A cancelled request that was paid gets its money back in the wallet, once. */
  private async refundIfPaid(c: import("pg").PoolClient, id: string, user: string) {
    const r = (
      await c.query("UPDATE hygiene_requests SET refunded_at=now() WHERE id=$1 AND paid_at IS NOT NULL AND refunded_at IS NULL RETURNING paid_minor", [id])
    ).rows[0];
    if (r) await this.wallet.postInTransaction(c, user, r.paid_minor, "refund", id);
  }

  create(actor: string, d: HygieneRequestDto) {
    const date = new Date(`${d.preferredDate}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== d.preferredDate) throw new BadRequestException();
    const today = lagosToday();
    const latest = new Date(`${today}T00:00:00Z`);
    latest.setUTCDate(latest.getUTCDate() + 180);
    if (d.preferredDate < today || date > latest) throw new BadRequestException();
    const notes = d.notes?.trim() || null;
    return transaction(this.db, async (c) => {
      await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [actor]);
      await this.users.assertCurrentConsentInTransaction(c, actor);
      const prior = (
        await c.query(`SELECT ${COLUMNS},request_key FROM hygiene_requests WHERE patient_user_id=$1 AND request_key=$2`, [actor, d.requestKey])
      ).rows[0];
      if (prior) {
        if (
          prior.service !== d.service ||
          prior.property !== d.property ||
          prior.rooms !== d.rooms ||
          prior.address !== d.address.trim() ||
          prior.preferred_date !== d.preferredDate
        )
          throw new ConflictException();
        delete prior.request_key;
        return prior;
      }
      const open = (
        await c.query("SELECT count(*)::int AS n FROM hygiene_requests WHERE patient_user_id=$1 AND state IN ('submitted','quoted','scheduled')", [actor])
      ).rows[0].n;
      if (open >= 10) throw new ConflictException();
      const r = (
        await c.query(
          `INSERT INTO hygiene_requests(patient_user_id,request_key,service,property,rooms,address,city,preferred_date,time_window,notes) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING ${COLUMNS}`,
          [actor, d.requestKey, d.service, d.property, d.rooms, d.address.trim(), d.city.trim(), d.preferredDate, d.timeWindow, notes],
        )
      ).rows[0];
      await audit(c, actor, "hygiene", r.id);
      return r;
    });
  }

  list(actor: string, offset: number) {
    return transaction(this.db, async (c) => ({
      items: (
        await c.query(`SELECT ${COLUMNS} FROM hygiene_requests WHERE patient_user_id=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2`, [actor, offset])
      ).rows,
      offset,
      limit: 50,
    }));
  }

  cancel(actor: string, id: string, version: number) {
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          `UPDATE hygiene_requests SET state='cancelled',version=version+1,updated_at=now() WHERE id=$1 AND patient_user_id=$2 AND version=$3 AND state IN ('submitted','quoted') RETURNING ${COLUMNS}`,
          [id, actor, version],
        )
      ).rows[0];
      if (!r) {
        const exists = (await c.query("SELECT 1 FROM hygiene_requests WHERE id=$1 AND patient_user_id=$2", [id, actor])).rows.length;
        if (!exists) throw new NotFoundException();
        throw new ConflictException();
      }
      await this.refundIfPaid(c, id, actor);
      await audit(c, actor, "hygiene", id);
      if (r.paid_at) r.refunded_at = new Date();
      return r;
    });
  }

  adminList(actor: string, state: string | undefined, offset: number) {
    void actor;
    return transaction(this.db, async (c) => {
      return {
        items: (
          await c.query(
            `SELECT h.id,h.service,h.property,h.rooms,h.address,h.city,to_char(h.preferred_date,'YYYY-MM-DD') AS preferred_date,h.time_window,h.notes,h.state,h.quote_minor,h.scheduled_for,h.staff_note,h.paid_minor,h.paid_at,h.refunded_at,h.version,h.created_at,h.updated_at,
              p.first_name,p.contact_phone FROM hygiene_requests h LEFT JOIN user_profiles p ON p.user_id=h.patient_user_id
             WHERE ($1::text IS NULL OR h.state=$1) ORDER BY (h.state IN ('submitted','quoted','scheduled')) DESC,h.preferred_date,h.created_at LIMIT 50 OFFSET $2`,
            [state ?? null, offset],
          )
        ).rows,
        offset,
        limit: 50,
      };
    });
  }

  adminUpdate(actor: string, id: string, d: HygieneAdminUpdateDto) {
    const allowed: Record<string, string[]> = {
      quote: ["submitted", "quoted"],
      schedule: ["submitted", "quoted", "scheduled"],
      complete: ["scheduled"],
      cancel: ["submitted", "quoted", "scheduled"],
    };
    const next: Record<string, string> = { quote: "quoted", schedule: "scheduled", complete: "completed", cancel: "cancelled" };
    if (d.action === "quote" && !d.quoteMinor) throw new BadRequestException();
    if (d.action === "schedule" && !d.scheduledFor) throw new BadRequestException();
    const note = d.note?.trim() || null;
    return transaction(this.db, async (c) => {
      const row = (await c.query("SELECT state,version,quote_minor,paid_at,patient_user_id FROM hygiene_requests WHERE id=$1 FOR UPDATE", [id])).rows[0];
      if (!row) throw new NotFoundException();
      if (row.version !== d.version || !allowed[d.action]!.includes(row.state)) throw new ConflictException();
      if (d.action === "schedule" && !row.quote_minor && !d.quoteMinor) throw new BadRequestException();
      // Once paid, the price is fixed: changing it would leave the patient over- or under-charged.
      if (row.paid_at && d.quoteMinor && d.quoteMinor !== row.quote_minor) throw new ConflictException();
      const r = (
        await c.query(
          `UPDATE hygiene_requests SET state=$2,
             quote_minor=COALESCE($3,quote_minor),
             scheduled_for=COALESCE($4::timestamptz,scheduled_for),
             staff_note=COALESCE($5,staff_note),
             version=version+1,updated_at=now()
           WHERE id=$1 RETURNING ${COLUMNS}`,
          [id, next[d.action], d.quoteMinor ?? null, d.scheduledFor ?? null, note],
        )
      ).rows[0];
      if (d.action === "cancel" && row.paid_at) {
        await this.refundIfPaid(c, id, row.patient_user_id);
        r.refunded_at = new Date();
      }
      await audit(c, actor, "hygiene", id);
      const kind = { quote: "hygiene-quote", schedule: "hygiene-scheduled", complete: "hygiene-done", cancel: "hygiene" }[d.action];
      await notifyPatient(c, row.patient_user_id, `${kind}:${id}:${r.version}`);
      return r;
    });
  }
}
