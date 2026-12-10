import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import type { Identity } from "../auth/auth.types";
import { DirectoryService } from "../directory";

const DAY = 86_400_000;
/** A booking that still occupies its slot. */
const occupying = `(b.status='confirmed' OR (b.status='held' AND b.hold_expires_at>now()))`;

/** A clinician's own services, opening hours (slots) and the bookings in them. */
@Injectable()
export class ProviderScheduleRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly directory: DirectoryService,
  ) {}

  private clinician(identity: Identity) {
    if (!identity.roles.includes("provider") || !identity.mfaVerified)
      throw new ForbiddenException();
  }

  private range(from: string, to: string, maxDays: number) {
    const start = new Date(from),
      end = new Date(to);
    if (!(end > start) || end.getTime() - start.getTime() > maxDays * DAY)
      throw new BadRequestException();
    return { start, end };
  }

  /** The clinician's provider profile id, locked so slot changes for one clinician run one at a time. */
  private async profile(c: PoolClient, userId: string) {
    const row = (
      await c.query<{ id: string }>(
        "SELECT id FROM provider_profiles WHERE user_id=$1 FOR UPDATE",
        [userId],
      )
    ).rows[0];
    if (!row) throw new NotFoundException();
    return row.id;
  }

  schedule(identity: Identity, from: string, to: string) {
    this.clinician(identity);
    const { start, end } = this.range(from, to, 42);
    return transaction(this.db, async (c) => {
      const services = (
        await c.query(
          `SELECT d.id,d.name,d.mode,d.duration_minutes AS "durationMinutes",
             EXISTS(SELECT 1 FROM bookable_services b WHERE b.id=d.id) AS bookable
           FROM directory_services d JOIN provider_profiles p ON p.id=d.provider_id
           WHERE p.user_id=$1 ORDER BY d.name,d.id`,
          [identity.userId],
        )
      ).rows;
      // Patients' names only for confirmed bookings with this clinician; no contact or health details.
      const slots = (
        await c.query(
          `SELECT s.id,s.service_id AS "serviceId",s.starts_at AS "startsAt",s.ends_at AS "endsAt",
             b.id AS "bookingId",b.status AS "bookingStatus",
             CASE WHEN b.status='confirmed' THEN up.first_name END AS "patientFirstName",
             CASE WHEN b.status='confirmed' THEN up.last_name END AS "patientLastName",
             cs.id AS "consultationId",cs.state AS "consultationState",
             EXISTS(SELECT 1 FROM service_completions sc WHERE sc.booking_id=b.id) AS "serviceCompleted"
           FROM appointment_slots s JOIN provider_profiles p ON p.id=s.provider_id
           LEFT JOIN bookings b ON b.slot_id=s.id AND ${occupying}
           LEFT JOIN user_profiles up ON up.user_id=b.patient_user_id
           LEFT JOIN consultations cs ON cs.booking_id=b.id
           WHERE p.user_id=$1 AND s.starts_at<$3 AND s.ends_at>$2 AND (s.enabled OR b.id IS NOT NULL)
           ORDER BY s.starts_at,s.id LIMIT 1000`,
          [identity.userId, start, end],
        )
      ).rows;
      for (const slot of slots)
        if (slot.patientFirstName)
          await audit(c, identity.userId, "booking", slot.bookingId, "read");
      return { services, slots };
    });
  }

  /** Opens slots for one of the clinician's services. Past, overlapping or beyond-licence times are skipped. */
  open(identity: Identity, serviceId: string, startsAt: string[]) {
    this.clinician(identity);
    return transaction(this.db, async (c) => {
      const providerId = await this.profile(c, identity.userId);
      const owned = (
        await c.query(
          "SELECT 1 FROM directory_services WHERE id=$1 AND provider_id=$2",
          [serviceId, providerId],
        )
      ).rows.length;
      if (!owned) throw new NotFoundException();
      // Throws a conflict unless the service can be booked by patients right now.
      const offer = await this.directory.bookingOffer(c, serviceId);
      const limit = Math.min(
        ...[
          offer.licence_expires_on,
          offer.provider_expiry,
          offer.partner_expiry,
        ].map((value) => new Date(value).getTime()),
      );
      const minutes = Number(offer.duration_minutes);
      let created = 0,
        skipped = 0;
      const times = [
        ...new Set(startsAt.map((value) => new Date(value).getTime())),
      ].sort((a, b) => a - b);
      for (const time of times) {
        const start = new Date(time),
          end = new Date(time + minutes * 60_000);
        if (time <= Date.now() || end.getTime() > limit) {
          skipped++;
          continue;
        }
        const overlap = await c.query(
          "SELECT 1 FROM appointment_slots WHERE provider_id=$1 AND enabled AND starts_at<$3 AND ends_at>$2 LIMIT 1",
          [providerId, start, end],
        );
        if (overlap.rows.length) {
          skipped++;
          continue;
        }
        // A switched-off slot at the same start time is reused for this service.
        const row = (
          await c.query<{ id: string }>(
            `INSERT INTO appointment_slots(service_id,provider_id,starts_at,ends_at) VALUES($1,$2,$3,$4)
             ON CONFLICT(provider_id,starts_at) DO UPDATE SET service_id=EXCLUDED.service_id,ends_at=EXCLUDED.ends_at,enabled=true
               WHERE NOT appointment_slots.enabled
                 AND NOT EXISTS(SELECT 1 FROM bookings b WHERE b.slot_id=appointment_slots.id AND ${occupying})
             RETURNING id`,
            [serviceId, providerId, start, end],
          )
        ).rows[0];
        if (!row) {
          skipped++;
          continue;
        }
        await audit(c, identity.userId, "slot", row.id);
        created++;
      }
      return { created, skipped };
    });
  }

  /** Time off: switches off every free slot in the range. Booked slots are kept and counted. */
  close(identity: Identity, from: string, to: string) {
    this.clinician(identity);
    const { start, end } = this.range(from, to, 366);
    return transaction(this.db, async (c) => {
      const providerId = await this.profile(c, identity.userId);
      await c.query(
        `UPDATE bookings b SET status='expired',version=version+1,updated_at=now() FROM appointment_slots s
         WHERE b.slot_id=s.id AND s.provider_id=$1 AND s.starts_at>=$2 AND s.starts_at<$3 AND b.status='held' AND b.hold_expires_at<=now()`,
        [providerId, start, end],
      );
      const closed = (
        await c.query<{ id: string }>(
          `UPDATE appointment_slots s SET enabled=false WHERE s.provider_id=$1 AND s.enabled AND s.starts_at>=$2 AND s.starts_at<$3
             AND NOT EXISTS(SELECT 1 FROM bookings b WHERE b.slot_id=s.id AND b.status IN ('held','confirmed'))
           RETURNING s.id`,
          [providerId, start, end],
        )
      ).rows;
      for (const row of closed) await audit(c, identity.userId, "slot", row.id);
      const kept = (
        await c.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM appointment_slots s WHERE s.provider_id=$1 AND s.enabled AND s.starts_at>=$2 AND s.starts_at<$3`,
          [providerId, start, end],
        )
      ).rows[0]!.n;
      return { closed: closed.length, booked: kept };
    });
  }

  /** Removes one free slot. */
  remove(identity: Identity, slotId: string) {
    this.clinician(identity);
    return transaction(this.db, async (c) => {
      const providerId = await this.profile(c, identity.userId);
      const slot = (
        await c.query(
          "SELECT id FROM appointment_slots WHERE id=$1 AND provider_id=$2 FOR UPDATE",
          [slotId, providerId],
        )
      ).rows[0];
      if (!slot) throw new NotFoundException();
      await c.query(
        "UPDATE bookings SET status='expired',version=version+1,updated_at=now() WHERE slot_id=$1 AND status='held' AND hold_expires_at<=now()",
        [slotId],
      );
      if (
        (
          await c.query(
            "SELECT 1 FROM bookings WHERE slot_id=$1 AND status IN ('held','confirmed')",
            [slotId],
          )
        ).rows.length
      )
        throw new ConflictException();
      await c.query("UPDATE appointment_slots SET enabled=false WHERE id=$1", [
        slotId,
      ]);
      await audit(c, identity.userId, "slot", slotId);
    });
  }
}
