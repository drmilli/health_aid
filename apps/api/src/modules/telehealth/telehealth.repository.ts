import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { ENVIRONMENT, Environment } from "../../config/environment";
import { VIDEO, VideoAdapter } from "../../integrations/video/video.adapter";
import { DirectoryService } from "../directory";
import { UsersService } from "../users";
import { AuthorizationService } from "../authorization";
import type { Identity } from "../auth/auth.types";
import {
  IntakeFormDto,
  JoinConsultationDto,
  MessageDto,
  PresenceDto,
} from "./dto/telehealth.dto";
import { intakeFields, validateAnswers } from "./intake.validation";
export interface Consultation {
  id: string;
  patient_user_id: string;
  provider_user_id: string;
  service_id: string;
  booking_id: string | null;
  state: string;
  version: number;
  mode: "video" | "audio" | "chat";
  consent_id: string;
  intake_form_id: string;
  intake_answers: Record<string, unknown>;
  room_name: string;
  patient_room_identity: string;
  provider_room_identity: string;
  expires_at: Date;
  created_at: Date;
}
@Injectable()
export class TelehealthRepository {
  constructor(
    private readonly database: DatabaseService,
    private readonly directory: DirectoryService,
    private readonly users: UsersService,
    private readonly authorization: AuthorizationService,
    @Inject(ENVIRONMENT) private readonly env: Environment,
    @Inject(VIDEO) private readonly video: VideoAdapter,
  ) {}
  async assertProcessingConsent(c: PoolClient, id: string) {
    const row = (
      await c.query("SELECT patient_user_id FROM consultations WHERE id=$1", [
        id,
      ])
    ).rows[0];
    if (!row) throw new NotFoundException();
    await this.users.assertCurrentConsentInTransaction(c, row.patient_user_id);
  }
  async tx<T>(work: (c: PoolClient) => Promise<T>) {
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
  async audit(
    c: PoolClient,
    actor: string,
    id: string,
    action = "write",
    kind = "consultation",
  ) {
    await c.query(
      "INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,$2,$3,$4)",
      [actor, action, kind, id],
    );
  }
  async createForm(actor: string, dto: IntakeFormDto) {
    const fields = intakeFields(dto.fields);
    return this.tx(async (c) => {
      const result = await c.query(
        "INSERT INTO specialty_intake_forms(specialty,version,fields) VALUES($1,$2,$3) ON CONFLICT(specialty,version) DO NOTHING RETURNING *",
        [dto.specialty, dto.version, JSON.stringify(fields)],
      );
      if (!result.rows.length) throw new ConflictException();
      await this.audit(c, actor, result.rows[0].id, "write", "intake");
      return result.rows[0];
    });
  }
  async forms(serviceId: string) {
    return this.tx(async (c) => {
      const offer = await this.directory.bookingOffer(c, serviceId);
      return {
        items: (
          await c.query(
            "SELECT * FROM specialty_intake_forms WHERE specialty=$1 ORDER BY created_at DESC,id LIMIT 50",
            [offer.specialty],
          )
        ).rows,
      };
    });
  }
  async join(identity: Identity, dto: JoinConsultationDto) {
    if (!this.env.TELEHEALTH_CONSENT_VERSION)
      throw new ServiceUnavailableException();
    if (
      dto.consentVersion !== this.env.TELEHEALTH_CONSENT_VERSION ||
      dto.accepted !== true
    )
      throw new BadRequestException();
    return this.tx(async (c) => {
      await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
        identity.userId,
      ]);
      await this.users.assertCurrentConsentInTransaction(c, identity.userId);
      const previous = await c.query<Consultation>(
        "SELECT * FROM consultations WHERE patient_user_id=$1 AND request_key=$2",
        [identity.userId, dto.requestKey],
      );
      if (previous.rows[0]) {
        const row = previous.rows[0];
        if (
          row.service_id !== dto.serviceId ||
          row.booking_id !== (dto.bookingId ?? null)
        )
          throw new ConflictException();
        await this.audit(c, identity.userId, row.id, "read");
        return this.safe(row);
      }
      const offer = await this.directory.bookingOffer(c, dto.serviceId);
      if (
        (offer.allowed_modes && !offer.allowed_modes.includes(dto.mode)) ||
        offer.mode !== "telehealth" ||
        offer.provider_user_id === identity.userId
      )
        throw new ConflictException();
      if (dto.bookingId) {
        const booked = await c.query(
          `SELECT b.*,s.starts_at,s.ends_at,s.service_id FROM bookings b JOIN appointment_slots s ON s.id=b.slot_id WHERE b.id=$1 AND b.patient_user_id=$2 FOR SHARE OF b,s`,
          [dto.bookingId, identity.userId],
        );
        const booking = booked.rows[0];
        if (
          !booking ||
          booking.service_id !== dto.serviceId ||
          booking.status !== "confirmed" ||
          new Date(booking.starts_at).getTime() > Date.now() + 30 * 60000 ||
          new Date(booking.ends_at).getTime() <= Date.now()
        )
          throw new ConflictException();
        if (
          (
            await c.query("SELECT id FROM consultations WHERE booking_id=$1", [
              dto.bookingId,
            ])
          ).rows.length
        )
          throw new ConflictException();
      } else if (offer.price_minor !== 0) throw new ConflictException();
      if (
        (
          await c.query(
            `SELECT id FROM consultations WHERE patient_user_id=$1 AND state IN ('queued','waiting','active') AND expires_at>now()`,
            [identity.userId],
          )
        ).rows.length
      )
        throw new ConflictException();
      if (
        offer.specialty_intake_form_id &&
        offer.specialty_intake_form_id !== dto.intakeFormId
      )
        throw new ConflictException();
      const form = (
        await c.query(
          "SELECT * FROM specialty_intake_forms WHERE id=$1 AND specialty=$2",
          [dto.intakeFormId, offer.specialty],
        )
      ).rows[0];
      if (!form) throw new BadRequestException();
      validateAnswers(form.fields, dto.answers);
      const consent = await c.query(
        `INSERT INTO consents(patient_user_id,granted_to_user_id,type,version,expires_at) VALUES($1,$2,'telehealth',$3,now()+interval '12 hours') RETURNING id`,
        [identity.userId, offer.provider_user_id, dto.consentVersion],
      );
      const result = await c.query<Consultation>(
        `INSERT INTO consultations(patient_user_id,provider_user_id,service_id,booking_id,request_key,mode,intake_form_id,intake_answers,consent_id)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [
          identity.userId,
          offer.provider_user_id,
          dto.serviceId,
          dto.bookingId ?? null,
          dto.requestKey,
          dto.mode,
          dto.intakeFormId,
          JSON.stringify(dto.answers),
          consent.rows[0].id,
        ],
      );
      const row = result.rows[0]!;
      await this.audit(
        c,
        identity.userId,
        consent.rows[0].id,
        "write",
        "consent",
      );
      await this.audit(c, identity.userId, row.id);
      return this.safe(row);
    });
  }
  private safe(row: Consultation) {
    return {
      id: row.id,
      state: row.state,
      version: row.version,
      mode: row.mode,
      serviceId: row.service_id,
      bookingId: row.booking_id,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    };
  }
  async authorize(
    c: PoolClient,
    identity: Identity,
    row: Consultation,
    live: boolean,
    allowQueuedProvider = false,
  ) {
    const patient =
      identity.userId === row.patient_user_id &&
      identity.roles.includes("patient");
    const provider =
      identity.userId === row.provider_user_id &&
      identity.roles.includes("provider") &&
      identity.mfaVerified;
    if (!patient && !provider) throw new NotFoundException();
    if (patient && !live) return;
    if (
      new Date(row.expires_at).getTime() <= Date.now() ||
      ["completed", "cancelled"].includes(row.state)
    )
      throw new ForbiddenException();
    await this.users.assertCurrentConsentInTransaction(c, row.patient_user_id);
    const consent = (
      await c.query(
        `SELECT * FROM consents WHERE id=$1 AND patient_user_id=$2 AND granted_to_user_id=$3 AND type='telehealth' AND version=$4 AND revoked_at IS NULL AND expires_at>now() FOR SHARE`,
        [
          row.consent_id,
          row.patient_user_id,
          row.provider_user_id,
          this.env.TELEHEALTH_CONSENT_VERSION ?? "",
        ],
      )
    ).rows[0];
    if (!consent) throw new ForbiddenException();
    if (
      row.booking_id &&
      !(
        await c.query(
          `SELECT id FROM bookings WHERE id=$1 AND status='confirmed' FOR SHARE`,
          [row.booking_id],
        )
      ).rows.length
    )
      throw new ForbiddenException();
    const offer = await this.directory.bookingOffer(c, row.service_id);
    if (offer.allowed_modes && !offer.allowed_modes.includes(row.mode))
      throw new ForbiddenException();
    if (provider)
      this.authorization.assertPatientResource(
        identity,
        {
          id: row.id,
          patientUserId: row.patient_user_id,
          sensitive: true,
          kind: "records",
        },
        "read",
        {
          providerUserId: row.provider_user_id,
          patientUserId: row.patient_user_id,
          resourceId: row.id,
          resourceKind: "records",
          action: "read",
          providerVerified: true,
          licenceValidUntil: new Date(offer.licence_expires_on).getTime(),
          activeRelationship:
            ["waiting", "active"].includes(row.state) ||
            (allowQueuedProvider && row.state === "queued"),
          consentGranted: true,
          consentRevoked: false,
          consentExpiresAt: new Date(consent.expires_at).getTime(),
        },
      );
  }
  async withAccess<T>(
    identity: Identity,
    id: string,
    live: boolean,
    work: (c: PoolClient, row: Consultation) => Promise<T>,
  ) {
    return this.tx(async (c) => {
      const row = (
        await c.query<Consultation>(
          "SELECT * FROM consultations WHERE id=$1 FOR UPDATE",
          [id],
        )
      ).rows[0];
      if (!row) throw new NotFoundException();
      await this.authorize(c, identity, row, live);
      return work(c, row);
    });
  }
  async read(identity: Identity, id: string) {
    return this.withAccess(identity, id, false, async (c, row) => {
      const presence = (
        await c.query(
          `SELECT user_id=$2 AS self,connection,mode,updated_at,(updated_at>now()-interval '45 seconds') AS fresh FROM consultation_presence WHERE consultation_id=$1`,
          [id, identity.userId],
        )
      ).rows;
      // The assigned clinician sees who they're treating. withAccess has already required an accepted or
      // in-progress visit, a verified licence and the patient's current consent; the queue stays anonymous.
      const patient =
        identity.userId === row.provider_user_id
          ? ((
              await c.query<{ firstName: string; lastName: string }>(
                `SELECT first_name AS "firstName",last_name AS "lastName" FROM user_profiles WHERE user_id=$1`,
                [row.patient_user_id],
              )
            ).rows[0] ?? null)
          : undefined;
      await this.audit(c, identity.userId, id, "read");
      return {
        ...this.safe(row),
        intakeAnswers: row.intake_answers,
        presence,
        ...(patient !== undefined ? { patient } : {}),
      };
    });
  }
  async queue(identity: Identity, offset: number) {
    return this.tx(async (c) => {
      // Queue metadata deliberately excludes patient identity, intake and clinical content.
      const result = await c.query(
        `SELECT id,state,version,created_at,expires_at FROM consultations WHERE provider_user_id=$1 AND state IN ('queued','waiting','active') AND expires_at>now() ORDER BY created_at,id LIMIT 50 OFFSET $2`,
        [identity.userId, offset],
      );
      for (const row of result.rows)
        await this.audit(c, identity.userId, row.id, "read");
      return { items: result.rows, offset, limit: 50 };
    });
  }
  async mine(identity: Identity, offset: number) {
    return this.tx(async (c) => {
      // The clinician's public listing name and specialty, so the patient's timeline is readable.
      const result = await c.query<
        Consultation & { provider_name: string; specialty: string }
      >(
        `SELECT c.*,p.display_name AS provider_name,p.specialty FROM consultations c
         JOIN directory_services s ON s.id=c.service_id JOIN provider_profiles p ON p.id=s.provider_id
         WHERE c.patient_user_id=$1 ORDER BY c.created_at DESC,c.id LIMIT 50 OFFSET $2`,
        [identity.userId, offset],
      );
      for (const row of result.rows)
        await this.audit(c, identity.userId, row.id, "read");
      return {
        items: result.rows.map((row) => ({
          ...this.safe(row),
          providerName: row.provider_name,
          specialty: row.specialty,
        })),
        offset,
        limit: 50,
      };
    });
  }
  async transition(
    identity: Identity,
    id: string,
    version: number,
    action: string,
  ) {
    return this.tx(async (c) => {
      if (identity.roles.includes("provider")) {
        await c.query(
          "INSERT INTO consultation_clinician_locks(user_id) VALUES($1) ON CONFLICT(user_id) DO NOTHING",
          [identity.userId],
        );
        await c.query(
          "SELECT user_id FROM consultation_clinician_locks WHERE user_id=$1 FOR UPDATE",
          [identity.userId],
        );
      }
      const row = (
        await c.query<Consultation>(
          "SELECT * FROM consultations WHERE id=$1 FOR UPDATE",
          [id],
        )
      ).rows[0];
      if (!row) throw new NotFoundException();
      const patient =
        identity.userId === row.patient_user_id &&
        identity.roles.includes("patient");
      await this.authorize(
        c,
        identity,
        row,
        action !== "cancel",
        action === "claim",
      );
      if (row.version !== version) throw new ConflictException();
      let state: string;
      if (
        action === "cancel" &&
        ["queued", "waiting", "active"].includes(row.state)
      )
        state = "cancelled";
      else if (!patient && action === "claim" && row.state === "queued") {
        if (
          (
            await c.query(
              `SELECT id FROM consultations WHERE provider_user_id=$1 AND state IN ('waiting','active')`,
              [identity.userId],
            )
          ).rows.length
        )
          throw new ConflictException();
        state = "waiting";
      } else if (!patient && action === "start" && row.state === "waiting")
        state = "active";
      else if (!patient && action === "complete" && row.state === "active")
        state = "completed";
      else throw new ConflictException();
      const result = await c.query<Consultation>(
        "UPDATE consultations SET state=$2,version=version+1,updated_at=now() WHERE id=$1 RETURNING *",
        [id, state],
      );
      if (["completed", "cancelled"].includes(state))
        await c.query(
          "INSERT INTO media_room_closures(room_name) VALUES($1) ON CONFLICT(room_name) DO UPDATE SET processed_at=NULL",
          [row.room_name],
        );
      await this.audit(c, identity.userId, id);
      return this.safe(result.rows[0]!);
    });
  }
  async presence(identity: Identity, id: string, dto: PresenceDto) {
    return this.withAccess(identity, id, true, async (c, row) => {
      if (!["waiting", "active"].includes(row.state))
        throw new ConflictException();
      const offer = await this.directory.bookingOffer(c, row.service_id);
      if (offer.allowed_modes && !offer.allowed_modes.includes(dto.mode)) throw new ConflictException();
      await c.query(
        `INSERT INTO consultation_presence(consultation_id,user_id,connection,mode) VALUES($1,$2,$3,$4) ON CONFLICT(consultation_id,user_id) DO UPDATE SET connection=EXCLUDED.connection,mode=EXCLUDED.mode,updated_at=now()`,
        [id, identity.userId, dto.connection, dto.mode],
      );
      await this.audit(c, identity.userId, id);
      return {
        accepted: true,
        reconnectAfterSeconds: 3,
        refreshPresenceAfterSeconds: 15,
        fallbackModes: ["audio", "chat"].filter(mode => !offer.allowed_modes || offer.allowed_modes.includes(mode)),
      };
    });
  }
  async message(identity: Identity, id: string, dto: MessageDto) {
    return this.withAccess(identity, id, true, async (c, row) => {
      if (!["waiting", "active"].includes(row.state))
        throw new ConflictException();
      const existing = (
        await c.query(
          "SELECT * FROM consultation_messages WHERE consultation_id=$1 AND sender_user_id=$2 AND client_message_id=$3",
          [id, identity.userId, dto.clientMessageId],
        )
      ).rows[0];
      if (existing) {
        if (existing.body !== dto.body) throw new ConflictException();
        await this.audit(c, identity.userId, existing.id, "read", "chat");
        return existing;
      }
      const result = await c.query(
        "INSERT INTO consultation_messages(consultation_id,sender_user_id,client_message_id,body) VALUES($1,$2,$3,$4) RETURNING *",
        [id, identity.userId, dto.clientMessageId, dto.body],
      );
      await this.audit(c, identity.userId, result.rows[0].id, "write", "chat");
      return result.rows[0];
    });
  }
  async messages(identity: Identity, id: string, offset: number) {
    return this.withAccess(identity, id, false, async (c) => {
      const result = await c.query(
        "SELECT * FROM consultation_messages WHERE consultation_id=$1 ORDER BY created_at,id LIMIT 50 OFFSET $2",
        [id, offset],
      );
      for (const row of result.rows)
        await this.audit(c, identity.userId, row.id, "read", "chat");
      return { items: result.rows, offset, limit: 50 };
    });
  }
  async lease(identity: Identity, id: string, mode: "video" | "audio") {
    return this.withAccess(identity, id, true, async (c, row) => {
      if (row.state !== "active") throw new ConflictException();
      const offer = await this.directory.bookingOffer(c, row.service_id);
      if (offer.allowed_modes && !offer.allowed_modes.includes(mode))
        throw new ForbiddenException();
      const expiresAt = Math.min(
        Math.floor(Date.now() / 1000) + 60,
        Math.floor(new Date(row.expires_at).getTime() / 1000),
      );
      const lease = await this.video.lease({
        room: row.room_name,
        participant:
          identity.userId === row.patient_user_id
            ? row.patient_room_identity
            : row.provider_room_identity,
        expiresAt,
        roomExpiresAt: Math.floor(new Date(row.expires_at).getTime() / 1000),
        mode,
      });
      await c.query("UPDATE consultations SET media_created=true WHERE id=$1", [
        id,
      ]);
      await this.audit(c, identity.userId, id);
      return { ...lease, renewAfterSeconds: 40, mode };
    });
  }
  async cleanup() {
    const rooms = await this.tx(async (c) => {
      await c.query(
        `INSERT INTO media_room_closures(room_name) SELECT t.room_name FROM consultations t WHERE t.state IN ('completed','cancelled') OR t.expires_at<=now()
    OR NOT EXISTS(SELECT 1 FROM consents x WHERE x.id=t.consent_id AND x.version=$1 AND x.revoked_at IS NULL AND x.expires_at>now())
    OR NOT EXISTS(SELECT 1 FROM consents dp WHERE dp.patient_user_id=t.patient_user_id AND dp.type='data_processing' AND dp.version=$2 AND dp.revoked_at IS NULL AND (dp.expires_at IS NULL OR dp.expires_at>now())) OR NOT EXISTS(SELECT 1 FROM bookable_services s WHERE s.id=t.service_id) OR (t.booking_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM bookings b WHERE b.id=t.booking_id AND b.status='confirmed')) ON CONFLICT(room_name) DO NOTHING`,
        [
          this.env.TELEHEALTH_CONSENT_VERSION ?? "",
          this.env.DATA_PROCESSING_CONSENT_VERSION ?? "",
        ],
      );
      const expired = await c.query(
        `UPDATE consultations SET state='cancelled',version=version+1,updated_at=now() WHERE (expires_at<=now() OR EXISTS(SELECT 1 FROM media_room_closures m WHERE m.room_name=consultations.room_name)) AND state IN ('queued','waiting','active') RETURNING id,patient_user_id`,
      );
      for (const row of expired.rows)
        await this.audit(c, row.patient_user_id, row.id);
      return (
        await c.query(
          "SELECT m.room_name,t.media_created FROM media_room_closures m JOIN consultations t ON t.room_name=m.room_name WHERE m.processed_at IS NULL ORDER BY m.created_at LIMIT 100",
        )
      ).rows;
    });
    let processed = 0;
    for (const row of rooms) {
      try {
        if (row.media_created) await this.video.close(row.room_name);
        await this.tx(async (c) => {
          await c.query(
            "UPDATE media_room_closures SET processed_at=now() WHERE room_name=$1",
            [row.room_name],
          );
        });
        processed++;
      } catch {
        /* No room IDs or clinical details in job output. Retried next run. */
      }
    }
    return { processed, pending: rooms.length - processed };
  }
}
