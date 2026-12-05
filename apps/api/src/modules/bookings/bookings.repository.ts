import { NotificationsService } from "../notifications/notifications.service";
import { UsersService } from "../users";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { DirectoryService } from "../directory";
import { SlotDto, HoldDto } from "./dto/booking.dto";
@Injectable()
export class BookingsRepository {
  constructor(
    private readonly database: DatabaseService,
    private readonly directory: DirectoryService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
  ) {}
  async careContext(c: PoolClient, id: string) {
    const row = (
      await c.query(
        `SELECT b.*,s.service_id,s.starts_at,s.ends_at,p.user_id AS provider_user_id,d.organization_id FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id JOIN directory_services d ON d.id=s.service_id JOIN provider_profiles p ON p.id=d.provider_id WHERE b.id=$1 FOR SHARE OF b,s`,
        [id],
      )
    ).rows[0];
    if (!row || row.status !== "confirmed") throw new NotFoundException();
    await this.directory.bookingOffer(c, row.service_id);
    return row;
  }
  async publishNotifications() {
    return this.tx(async (c) => {
      const events = (
        await c.query(
          "SELECT e.id,e.booking_id,b.patient_user_id FROM booking_events e JOIN bookings b ON b.id=e.booking_id WHERE e.processed_at IS NULL ORDER BY e.created_at,e.id LIMIT 100 FOR UPDATE OF e SKIP LOCKED",
        )
      ).rows;
      for (const e of events) {
        await this.notifications.enqueue(
          c,
          e.patient_user_id,
          "booking-event:" + e.id,
        );
        await c.query(
          "UPDATE booking_events SET processed_at=now() WHERE id=$1",
          [e.id],
        );
      }
      const reminders = (
        await c.query(
          "SELECT b.id,b.patient_user_id,b.version FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id WHERE b.status='confirmed' AND s.starts_at>now() AND s.starts_at<=now()+interval '1 hour' AND NOT EXISTS(SELECT 1 FROM booking_reminders r WHERE r.booking_id=b.id AND r.version=b.version) ORDER BY s.starts_at,b.id LIMIT 100",
        )
      ).rows;
      for (const r of reminders) {
        await this.notifications.enqueue(
          c,
          r.patient_user_id,
          `booking-reminder:${r.id}:${r.version}`,
        );
        await c.query(
          "INSERT INTO booking_reminders(booking_id,version) VALUES($1,$2) ON CONFLICT DO NOTHING",
          [r.id, r.version],
        );
      }
      return { events: events.length, reminders: reminders.length };
    });
  }
  private async tx<T>(work: (c: PoolClient) => Promise<T>) {
    if (!this.database.pool) throw new ServiceUnavailableException();
    const c = await this.database.pool.connect();
    try {
      await c.query("BEGIN");
      const result = await work(c);
      await c.query("COMMIT");
      return result;
    } catch (error) {
      await c.query("ROLLBACK");
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "23514"
      )
        throw new ConflictException();
      throw error;
    } finally {
      c.release();
    }
  }
  private async audit(
    c: PoolClient,
    actor: string | null,
    id: string,
    action = "write",
    kind = "booking",
  ) {
    await c.query(
      "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,$2,$3,$4)",
      [actor, action, kind, id],
    );
  }
  private async patientLock(c: PoolClient, actor: string) {
    await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
      actor,
    ]);
  }
  private async expire(c: PoolClient, slotId: string) {
    const expired = await c.query(
      `UPDATE bookings SET status='expired',version=version+1,updated_at=now() WHERE slot_id=$1 AND status='held' AND hold_expires_at<=now() RETURNING id`,
      [slotId],
    );
    for (const row of expired.rows) await this.audit(c, null, row.id);
  }
  async paymentOffer(c: PoolClient, actor: string, id: string) {
    await this.patientLock(c, actor);
    await this.users.assertCurrentConsentInTransaction(c, actor);
    const b = await this.own(c, actor, id);
    if (
      b.status !== "held" ||
      new Date(b.hold_expires_at).getTime() <= Date.now() ||
      b.price_minor <= 0
    )
      throw new ConflictException();
    const slot = await this.slot(c, b.slot_id);
    const offer = await this.directory.bookingOffer(
      c,
      slot.service_id,
      new Date(slot.ends_at),
    );
    return {
      amount: b.price_minor,
      currency: b.currency,
      organizationId: offer.organization_id,
    };
  }
  async confirmPayment(
    c: PoolClient,
    actor: string,
    id: string,
    amount: number,
    currency: string,
  ) {
    // Savepoint lets an ineligible/expired booking leave the received money durably unallocated.
    await c.query("SAVEPOINT payment_booking");
    try {
      const offer = await this.paymentOffer(c, actor, id);
      if (offer.amount !== amount || offer.currency !== currency)
        throw new ConflictException();
      await c.query(
        "UPDATE bookings SET status='confirmed',version=version+1,updated_at=now() WHERE id=$1",
        [id],
      );
      await c.query(
        "INSERT INTO booking_events(booking_id,type) VALUES($1,'confirmed')",
        [id],
      );
      await this.audit(c, actor, id);
      await c.query("RELEASE SAVEPOINT payment_booking");
      return true;
    } catch (e) {
      await c.query("ROLLBACK TO SAVEPOINT payment_booking");
      await c.query("RELEASE SAVEPOINT payment_booking");
      if (
        e instanceof ConflictException ||
        e instanceof NotFoundException ||
        (e instanceof Error && ["ForbiddenException"].includes(e.name))
      )
        return false;
      throw e;
    }
  }
  async settlementEligible(c: PoolClient, id: string) {
    const r = await c.query(
      "SELECT b.status,s.ends_at FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id WHERE b.id=$1 FOR SHARE OF b,s",
      [id],
    );
    return (
      r.rows[0]?.status === "confirmed" &&
      new Date(r.rows[0].ends_at).getTime() < Date.now()
    );
  }
  async createSlot(actor: string, dto: SlotDto) {
    return this.tx(async (c) => {
      // Serialize availability across all services for the same clinician.
      await c.query(
        `SELECT id FROM provider_profiles WHERE id=(SELECT provider_id FROM directory_services WHERE id=$1) FOR UPDATE`,
        [dto.serviceId],
      );
      const offer = await this.directory.bookingOffer(c, dto.serviceId);
      const start = new Date(dto.startsAt),
        end = new Date(start.getTime() + offer.duration_minutes * 60000);
      if (start.getTime() <= Date.now()) throw new BadRequestException();
      await this.directory.bookingOffer(c, dto.serviceId, end);
      const overlaps = await c.query(
        "SELECT 1 FROM appointment_slots WHERE provider_id=$1 AND starts_at<$3 AND ends_at>$2",
        [offer.provider_id, start, end],
      );
      if (overlaps.rows.length) throw new ConflictException();
      const result = await c.query(
        `INSERT INTO appointment_slots(service_id,provider_id,starts_at,ends_at) VALUES($1,$2,$3,$4) RETURNING *`,
        [dto.serviceId, offer.provider_id, start, end],
      );
      await this.audit(c, actor, result.rows[0].id, "write", "slot");
      return result.rows[0];
    });
  }
  async disableSlot(actor: string, id: string) {
    return this.tx(async (c) => {
      const slot = await c.query(
        "SELECT id FROM appointment_slots WHERE id=$1 FOR UPDATE",
        [id],
      );
      if (!slot.rows.length) throw new NotFoundException();
      await this.expire(c, id);
      if (
        (
          await c.query(
            `SELECT 1 FROM bookings WHERE slot_id=$1 AND status IN ('held','confirmed')`,
            [id],
          )
        ).rows.length
      )
        throw new ConflictException();
      await c.query("UPDATE appointment_slots SET enabled=false WHERE id=$1", [
        id,
      ]);
      await this.audit(c, actor, id, "write", "slot");
    });
  }
  async availability(serviceId: string, offset: number) {
    return this.tx(async (c) => {
      const offer = await this.directory.bookingOffer(c, serviceId);
      const expiry = new Date(
        Math.min(
          ...[
            offer.licence_expires_on,
            offer.provider_expiry,
            offer.partner_expiry,
          ].map((x) => new Date(x).getTime()),
        ),
      );
      const result = await c.query(
        `SELECT s.id,s.starts_at,s.ends_at FROM appointment_slots s WHERE s.service_id=$1 AND s.enabled AND s.starts_at>now() AND s.ends_at<=$3
    AND NOT EXISTS(SELECT 1 FROM bookings b WHERE b.slot_id=s.id AND (b.status='confirmed' OR (b.status='held' AND b.hold_expires_at>now()))) ORDER BY s.starts_at,s.id LIMIT 50 OFFSET $2`,
        [serviceId, offset, expiry],
      );
      return {
        items: result.rows,
        offset,
        limit: 50,
        timeZone: "Africa/Lagos",
      };
    });
  }
  private async slot(c: PoolClient, id: string) {
    const result = await c.query(
      "SELECT * FROM appointment_slots WHERE id=$1 FOR UPDATE",
      [id],
    );
    const row = result.rows[0];
    if (!row || !row.enabled || new Date(row.starts_at).getTime() <= Date.now())
      throw new ConflictException();
    return row;
  }
  private async occupied(c: PoolClient, id: string) {
    return (
      (
        await c.query(
          `SELECT 1 FROM bookings WHERE slot_id=$1 AND status IN ('held','confirmed')`,
          [id],
        )
      ).rows.length > 0
    );
  }
  private async overlap(
    c: PoolClient,
    actor: string,
    start: Date,
    end: Date,
    except?: string,
  ) {
    return (
      (
        await c.query(
          `SELECT 1 FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id WHERE b.patient_user_id=$1
   AND (b.status='confirmed' OR (b.status='held' AND b.hold_expires_at>now())) AND s.starts_at<$3 AND s.ends_at>$2 AND ($4::uuid IS NULL OR b.id<>$4)`,
          [actor, start, end, except ?? null],
        )
      ).rows.length > 0
    );
  }
  async hold(actor: string, dto: HoldDto) {
    return this.tx(async (c) => {
      await this.patientLock(c, actor);
      await this.users.assertCurrentConsentInTransaction(c, actor);
      const previous = await c.query(
        "SELECT * FROM bookings WHERE patient_user_id=$1 AND idempotency_key=$2",
        [actor, dto.idempotencyKey],
      );
      if (previous.rows[0]) {
        if (previous.rows[0].slot_id !== dto.slotId)
          throw new ConflictException();
        await this.expire(c, dto.slotId);
        const current = await c.query("SELECT * FROM bookings WHERE id=$1", [
          previous.rows[0].id,
        ]);
        await this.audit(c, actor, previous.rows[0].id, "read");
        return current.rows[0];
      }
      const slot = await this.slot(c, dto.slotId);
      const offer = await this.directory.bookingOffer(
        c,
        slot.service_id,
        new Date(slot.ends_at),
      );
      await this.expire(c, dto.slotId);
      if (
        (await this.occupied(c, dto.slotId)) ||
        (await this.overlap(c, actor, slot.starts_at, slot.ends_at))
      )
        throw new ConflictException();
      const result = await c.query(
        `INSERT INTO bookings(patient_user_id,slot_id,idempotency_key,status,hold_expires_at,price_minor,currency,cancellation_notice_minutes,reschedule_notice_minutes)
    VALUES($1,$2,$3,'held',LEAST(now()+$4*interval '1 minute',$8::timestamptz),$5,'NGN',$6,$7) RETURNING *`,
        [
          actor,
          dto.slotId,
          dto.idempotencyKey,
          offer.hold_minutes,
          offer.price_minor,
          offer.cancellation_notice_minutes,
          offer.reschedule_notice_minutes,
          slot.starts_at,
        ],
      );
      await this.audit(c, actor, result.rows[0].id);
      return result.rows[0];
    });
  }
  private async own(c: PoolClient, actor: string, id: string) {
    const result = await c.query(
      "SELECT * FROM bookings WHERE id=$1 AND patient_user_id=$2 FOR UPDATE",
      [id, actor],
    );
    if (!result.rows[0]) throw new NotFoundException();
    return result.rows[0];
  }
  async read(actor: string, id?: string, offset = 0) {
    return this.tx(async (c) => {
      // Expired holds are computed in reads; slot acquisition materializes expiry before reuse.
      const result = await c.query(
        `SELECT b.*,CASE WHEN b.status='held' AND b.hold_expires_at<=now() THEN 'expired' ELSE b.status END AS status,
    s.starts_at,s.ends_at,s.service_id FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id WHERE b.patient_user_id=$1 ${id ? "AND b.id=$3" : ""} ORDER BY b.created_at DESC,b.id LIMIT 50 OFFSET $2`,
        id ? [actor, offset, id] : [actor, offset],
      );
      if (id && !result.rows.length) throw new NotFoundException();
      for (const row of result.rows) await this.audit(c, actor, row.id, "read");
      return id ? result.rows[0] : { items: result.rows, offset, limit: 50 };
    });
  }
  async change(
    actor: string,
    id: string,
    version: number,
    action: "confirm" | "cancel" | "reschedule",
    targetId?: string,
  ) {
    return this.tx(async (c) => {
      await this.patientLock(c, actor);
      if (action !== "cancel")
        await this.users.assertCurrentConsentInTransaction(c, actor);
      const booking = await this.own(c, actor, id);
      if (
        (action === "confirm" && booking.status === "confirmed") ||
        (action === "cancel" && booking.status === "cancelled")
      ) {
        await this.audit(c, actor, id, "read");
        return booking;
      }
      if (booking.version !== version) throw new ConflictException();
      if (
        booking.status === "held" &&
        new Date(booking.hold_expires_at).getTime() <= Date.now()
      ) {
        await this.expire(c, booking.slot_id);
        return null;
      }
      if (!["held", "confirmed"].includes(booking.status))
        throw new ConflictException();
      const current = (
        await c.query("SELECT * FROM appointment_slots WHERE id=$1", [
          booking.slot_id,
        ])
      ).rows[0];
      let nextStatus = booking.status;
      if (action === "confirm") {
        if (booking.price_minor !== 0) throw new ConflictException(); // Payment confirmation must come from verified reconciliation.
        await this.slot(c, booking.slot_id);
        await this.directory.bookingOffer(
          c,
          current.service_id,
          new Date(current.ends_at),
        );
        nextStatus = "confirmed";
      } else if (action === "cancel") {
        if (
          booking.status === "confirmed" &&
          Date.now() >=
            new Date(current.starts_at).getTime() -
              booking.cancellation_notice_minutes * 60000
        )
          throw new ConflictException();
        nextStatus = "cancelled";
      } else {
        if (
          booking.status !== "confirmed" ||
          Date.now() >=
            new Date(current.starts_at).getTime() -
              booking.reschedule_notice_minutes * 60000 ||
          !targetId ||
          targetId === booking.slot_id
        )
          throw new ConflictException();
        const target = await this.slot(c, targetId);
        if (target.service_id !== current.service_id)
          throw new ConflictException();
        const offer = await this.directory.bookingOffer(
          c,
          target.service_id,
          new Date(target.ends_at),
        );
        if (offer.price_minor !== booking.price_minor)
          throw new ConflictException();
        await this.expire(c, targetId);
        if (
          (await this.occupied(c, targetId)) ||
          (await this.overlap(c, actor, target.starts_at, target.ends_at, id))
        )
          throw new ConflictException();
      }
      const result = await c.query(
        `UPDATE bookings SET status=$2,slot_id=$3,version=version+1,updated_at=now() WHERE id=$1 RETURNING *`,
        [id, nextStatus, targetId ?? booking.slot_id],
      );
      await c.query(
        "INSERT INTO booking_events(booking_id,type) VALUES($1,$2)",
        [
          id,
          action === "confirm"
            ? "confirmed"
            : action === "cancel"
              ? "cancelled"
              : "rescheduled",
        ],
      );
      await this.audit(c, actor, id);
      return result.rows[0];
    });
  }
}
