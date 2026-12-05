import { DirectoryService } from "../directory";
import { createHash, randomUUID } from "node:crypto";
import { STORAGE, StoragePort } from "../../integrations/storage/storage.port";
import {
  FILE_SCANNER,
  FileScanner,
} from "../../integrations/storage/file-scanner";
import { validateAsset } from "../../integrations/storage/cloudinary-storage.adapter";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { BookingsService } from "../bookings/bookings.service";
import { UsersService } from "../users";
import { NotificationsService } from "../notifications/notifications.service";
import type { Identity } from "../auth/auth.types";
import {
  OfferingDto,
  DiagnosticOrderDto,
  ResultDto,
  CareConsentDto,
  PreventiveRecordDto,
  DiagnosticFileDto,
} from "./care.dto";
@Injectable()
export class DiagnosticsService {
  constructor(
    private readonly directory: DirectoryService,
    private readonly db: DatabaseService,
    private readonly bookings: BookingsService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
    @Inject(STORAGE) private readonly storage: StoragePort,
    @Inject(FILE_SCANNER) private readonly scanner: FileScanner,
  ) {}
  async upload(i: Identity, id: string, d: DiagnosticFileDto) {
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(d.contentBase64))
      throw new BadRequestException();
    const content = Buffer.from(d.contentBase64, "base64");
    if (content.toString("base64") !== d.contentBase64)
      throw new BadRequestException();
    validateAsset(content);
    const hash = createHash("sha256").update(content).digest("hex");
    const type =
      content.subarray(0, 5).toString() === "%PDF-"
        ? "application/pdf"
        : content[0] === 137
          ? "image/png"
          : "image/jpeg";
    const file = await transaction(this.db, async (c) => {
      const r = await this.access(c, i, id, d.purpose === "result");
      if (d.purpose === "request" && r.patient_user_id !== i.userId)
        throw new ForbiddenException();
      if (
        !r.consent_active ||
        new Date(r.consent_expires_at).getTime() <= Date.now()
      )
        throw new ConflictException();
      await this.users.assertCurrentConsentInTransaction(c, r.patient_user_id);
      await this.bookings.careContext(c, r.booking_id);
      const old = (
        await c.query(
          "SELECT * FROM diagnostic_files WHERE uploaded_by=$1 AND request_key=$2 FOR UPDATE",
          [i.userId, d.requestKey],
        )
      ).rows[0];
      if (old) {
        if (
          old.order_id !== id ||
          old.sha256 !== hash ||
          old.purpose !== d.purpose ||
          old.status === "uploading"
        )
          throw new ConflictException();
        return old;
      }
      if (
        Number(
          (
            await c.query(
              "SELECT count(*) AS n FROM diagnostic_files WHERE order_id=$1 AND status<>'deleted'",
              [id],
            )
          ).rows[0].n,
        ) >= 50
      )
        throw new ConflictException();
      const fileId = randomUUID();
      const out = (
        await c.query(
          "INSERT INTO diagnostic_files(id,order_id,uploaded_by,request_key,purpose,sha256,bytes,content_type,public_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *",
          [
            fileId,
            id,
            i.userId,
            d.requestKey,
            d.purpose,
            hash,
            content.length,
            type,
            "health-aid/clinical/" + fileId,
          ],
        )
      ).rows[0];
      await audit(c, i.userId, "attachment", fileId);
      return out;
    });
    if (file.status === "uploading") {
      try {
        await this.storage.upload(content, file.public_id);
        const scan = await this.scanner.scan(content, hash);
        if (!scan.clean) throw new BadRequestException();
        await transaction(this.db, async (c) => {
          const r = await this.access(c, i, id, d.purpose === "result");
          await this.users.assertCurrentConsentInTransaction(
            c,
            r.patient_user_id,
          );
          await this.bookings.careContext(c, r.booking_id);
          if (
            !r.consent_active ||
            new Date(r.consent_expires_at).getTime() <= Date.now()
          )
            throw new ConflictException();
          const updated = await c.query(
            "UPDATE diagnostic_files SET status='clean' WHERE id=$1 AND status='uploading' RETURNING id",
            [file.id],
          );
          if (!updated.rows.length) throw new ConflictException();
        });
        file.status = "clean";
      } catch (e) {
        await transaction(this.db, async (c) => {
          await c.query(
            "UPDATE diagnostic_files SET status='rejected' WHERE id=$1",
            [file.id],
          );
          await c.query(
            "INSERT INTO file_deletions(public_id) VALUES($1) ON CONFLICT(public_id) DO UPDATE SET processed_at=NULL",
            [file.public_id],
          );
        });
        throw e;
      }
    }
    return {
      id: file.id,
      status: file.status,
      purpose: file.purpose,
      bytes: file.bytes,
      contentType: file.content_type,
    };
  }
  async download(i: Identity, id: string, fileId: string) {
    const check = async (c: PoolClient) => {
      const r = await this.access(c, i, id);
      const f = (
        await c.query(
          "SELECT * FROM diagnostic_files WHERE id=$1 AND order_id=$2 AND status='clean'",
          [fileId, id],
        )
      ).rows[0];
      if (!f) throw new NotFoundException();
      if (
        i.userId === r.patient_user_id &&
        f.purpose === "result" &&
        !(
          await c.query(
            "SELECT 1 FROM diagnostic_result_files rf JOIN diagnostic_results dr ON dr.id=rf.result_id WHERE rf.file_id=$1 AND dr.status IN ('released','superseded')",
            [fileId],
          )
        ).rows.length
      )
        throw new NotFoundException();
      return f;
    };
    const f = await transaction(this.db, check);
    const content = await this.storage.read(f.public_id);
    await transaction(this.db, async (c) => {
      await check(c);
      await audit(c, i.userId, "attachment", fileId, "read");
    });
    return { content, type: f.content_type };
  }
  offering(actor: string, d: OfferingDto) {
    return transaction(this.db, async (c) => {
      const service = (
        await c.query(
          `SELECT s.*,p.category AS partner_category FROM directory_services s JOIN partner_profiles p ON p.organization_id=s.organization_id WHERE s.id=$1 FOR SHARE OF s,p`,
          [d.serviceId],
        )
      ).rows[0];
      if (!service || service.mode !== "in_person")
        throw new NotFoundException();
      if (
        (d.kind === "laboratory" &&
          service.partner_category !== "laboratory") ||
        (d.kind === "imaging" && service.partner_category !== "imaging") ||
        (d.kind === "wellness") !== (service.category === "wellness") ||
        (d.kind === "imaging" && d.mode === "home")
      )
        throw new BadRequestException();
      const old = (
        await c.query(
          "SELECT * FROM care_offerings WHERE service_id=$1 FOR UPDATE",
          [d.serviceId],
        )
      ).rows[0];
      if (
        old &&
        (old.version !== d.version ||
          old.kind !== d.kind ||
          old.mode !== d.mode)
      )
        throw new ConflictException();
      const r = old
        ? (
            await c.query(
              "UPDATE care_offerings SET instructions=$2,active=$3,version=version+1 WHERE service_id=$1 RETURNING *",
              [d.serviceId, d.instructions, d.active],
            )
          ).rows[0]
        : (
            await c.query(
              "INSERT INTO care_offerings(service_id,kind,mode,instructions,active) VALUES($1,$2,$3,$4,$5) RETURNING *",
              [d.serviceId, d.kind, d.mode, d.instructions, d.active],
            )
          ).rows[0];
      await audit(c, actor, "service", d.serviceId);
      return r;
    });
  }
  catalogue(preventive: boolean, offset: number, wellness = false) {
    return transaction(this.db, async (c) => ({
      items: (
        await c.query(
          `SELECT s.*,o.kind,o.mode AS attendance_mode,o.instructions FROM care_offerings o JOIN bookable_services s ON s.id=o.service_id WHERE o.active AND (o.kind IN ('laboratory','imaging'))=$1 AND (s.category='wellness')=$2 ORDER BY s.name,s.id LIMIT 50 OFFSET $3`,
          [!preventive, wellness, offset],
        )
      ).rows,
      offset,
      limit: 50,
    }));
  }
  create(i: Identity, d: DiagnosticOrderDto) {
    return transaction(this.db, async (c) => {
      await c.query("SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE", [
        i.userId,
      ]);
      await this.users.assertCurrentConsentInTransaction(c, i.userId);
      const prior = (
        await c.query(
          "SELECT * FROM diagnostic_orders WHERE patient_user_id=$1 AND (request_key=$2 OR booking_id=$3) FOR UPDATE",
          [i.userId, d.requestKey, d.bookingId],
        )
      ).rows[0];
      if (prior) {
        if (
          prior.request_key !== d.requestKey ||
          prior.booking_id !== d.bookingId ||
          prior.address !== (d.address ?? null) ||
          prior.area !== (d.area ?? null) ||
          new Date(prior.consent_expires_at).getTime() !==
            Date.parse(d.consentExpiresAt)
        )
          throw new ConflictException();
        return prior;
      }
      if (
        Date.parse(d.consentExpiresAt) <= Date.now() ||
        Date.parse(d.consentExpiresAt) > Date.now() + 365 * 86400000
      )
        throw new BadRequestException();
      const b = await this.bookings.careContext(c, d.bookingId);
      if (b.patient_user_id !== i.userId) throw new NotFoundException();
      const o = (
        await c.query(
          "SELECT * FROM care_offerings WHERE service_id=$1 AND active AND kind IN ('laboratory','imaging') FOR SHARE",
          [b.service_id],
        )
      ).rows[0];
      if (!o) throw new NotFoundException();
      if (o.mode === "home" && (!d.address || !d.area))
        throw new BadRequestException();
      if (o.mode === "centre" && (d.address || d.area))
        throw new BadRequestException();
      const row = (
        await c.query(
          "INSERT INTO diagnostic_orders(booking_id,patient_user_id,provider_user_id,organization_id,service_id,request_key,mode,address,area,consent_expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *",
          [
            b.id,
            i.userId,
            b.provider_user_id,
            b.organization_id,
            b.service_id,
            d.requestKey,
            o.mode,
            d.address,
            d.area,
            d.consentExpiresAt,
          ],
        )
      ).rows[0];
      await audit(c, i.userId, "diagnostic", row.id);
      return row;
    });
  }
  private async access(c: PoolClient, i: Identity, id: string, write = false) {
    const r = (
      await c.query("SELECT * FROM diagnostic_orders WHERE id=$1 FOR UPDATE", [
        id,
      ])
    ).rows[0];
    if (!r) throw new NotFoundException();
    if (i.userId === r.patient_user_id && !write) return r;
    if (i.userId === r.patient_user_id && write) throw new ForbiddenException();
    if (
      i.userId !== r.provider_user_id ||
      !i.roles.includes("provider") ||
      !i.mfaVerified ||
      !r.consent_active ||
      new Date(r.consent_expires_at).getTime() <= Date.now() ||
      r.state === "cancelled"
    )
      throw new NotFoundException();
    await this.users.assertCurrentConsentInTransaction(c, r.patient_user_id);
    await this.bookings.careContext(c, r.booking_id);
    return r;
  }
  list(i: Identity, offset: number) {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          "SELECT id,booking_id,state,version,created_at FROM diagnostic_orders WHERE patient_user_id=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2",
          [i.userId, offset],
        )
      ).rows;
      for (const r of rows)
        await audit(c, i.userId, "diagnostic", r.id, "read");
      return { items: rows, offset, limit: 50 };
    });
  }
  assigned(i: Identity, offset: number) {
    return transaction(this.db, async (c) => {
      const candidates = (
        await c.query(
          "SELECT id FROM diagnostic_orders WHERE provider_user_id=$1 AND consent_active AND consent_expires_at>now() ORDER BY created_at DESC,id LIMIT 50 OFFSET $2",
          [i.userId, offset],
        )
      ).rows;
      const items = [];
      for (const candidate of candidates) {
        try {
          const r = await this.access(c, i, candidate.id, true);
          items.push({
            id: r.id,
            booking_id: r.booking_id,
            state: r.state,
            version: r.version,
            created_at: r.created_at,
          });
          await audit(c, i.userId, "diagnostic", r.id, "read");
        } catch (error) {
          if (!(
            error instanceof ForbiddenException ||
            error instanceof NotFoundException
          ))
            throw error;
        }
      }
      return { items, offset, limit: 50 };
    });
  }
  read(i: Identity, id: string) {
    return transaction(this.db, async (c) => {
      const r = await this.access(c, i, id);
      const results = (
        await c.query(
          `SELECT * FROM diagnostic_results WHERE order_id=$1 ${i.userId === r.patient_user_id ? "AND status IN ('released','superseded')" : ""} ORDER BY revision`,
          [id],
        )
      ).rows;
      const files = (
        await c.query(
          `SELECT f.id,f.purpose,f.bytes,f.content_type,f.status FROM diagnostic_files f WHERE f.order_id=$1 AND f.status='clean' AND (f.purpose='request' OR $2 OR EXISTS(SELECT 1 FROM diagnostic_result_files rf JOIN diagnostic_results dr ON dr.id=rf.result_id WHERE rf.file_id=f.id AND dr.status IN ('released','superseded')))`,
          [id, i.userId !== r.patient_user_id],
        )
      ).rows;
      await audit(c, i.userId, "diagnostic", id, "read");
      return { ...r, results, files };
    });
  }
  consent(i: Identity, id: string, d: CareConsentDto) {
    return transaction(this.db, async (c) => {
      const r = await this.access(c, i, id);
      if (r.patient_user_id !== i.userId) throw new ForbiddenException();
      if (r.version !== d.version) throw new ConflictException();
      if (d.active) {
        await this.users.assertCurrentConsentInTransaction(c, i.userId);
        if (new Date(r.consent_expires_at).getTime() <= Date.now())
          throw new ConflictException();
      }
      const out = (
        await c.query(
          "UPDATE diagnostic_orders SET consent_active=$2,version=version+1 WHERE id=$1 RETURNING *",
          [id, d.active],
        )
      ).rows[0];
      await audit(c, i.userId, "diagnostic", id);
      return out;
    });
  }
  receive(i: Identity, id: string, version: number) {
    return transaction(this.db, async (c) => {
      const r = await this.access(c, i, id, true);
      if (r.version !== version || r.state !== "booked" || r.mode !== "centre")
        throw new ConflictException();
      return this.received(c, id, i.userId);
    });
  }
  private async received(c: PoolClient, id: string, actor: string) {
    const r = (
      await c.query(
        "UPDATE diagnostic_orders SET state='received',version=version+1 WHERE id=$1 RETURNING *",
        [id],
      )
    ).rows[0];
    await audit(c, actor, "diagnostic", id);
    return r;
  }
  draft(i: Identity, id: string, d: ResultDto) {
    return transaction(this.db, async (c) => {
      const r = await this.access(c, i, id, true);
      if (
        r.version !== d.version ||
        !["received", "released"].includes(r.state) ||
        (r.state === "released" && !d.correctionReason) ||
        (d.critical && !d.escalationReference)
      )
        throw new ConflictException();
      if (new Set(d.values.map((v) => v.code)).size !== d.values.length)
        throw new BadRequestException();
      const revision = Number(
        (
          await c.query(
            "SELECT COALESCE(max(revision),0)+1 AS n FROM diagnostic_results WHERE order_id=$1",
            [id],
          )
        ).rows[0].n,
      );
      const result = (
        await c.query(
          "INSERT INTO diagnostic_results(order_id,revision,content,critical,escalation_reference,correction_reason,created_by) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
          [
            id,
            revision,
            JSON.stringify({ report: d.report, values: d.values }),
            d.critical,
            d.escalationReference,
            d.correctionReason,
            i.userId,
          ],
        )
      ).rows[0];
      for (const fileId of d.fileIds ?? []) {
        const f = (
          await c.query(
            "SELECT id FROM diagnostic_files WHERE id=$1 AND order_id=$2 AND purpose='result' AND status='clean' FOR SHARE",
            [fileId, id],
          )
        ).rows[0];
        if (!f) throw new NotFoundException();
        await c.query(
          "INSERT INTO diagnostic_result_files(result_id,file_id) VALUES($1,$2)",
          [result.id, fileId],
        );
      }
      await c.query(
        "UPDATE diagnostic_orders SET version=version+1 WHERE id=$1",
        [id],
      );
      await audit(c, i.userId, "diagnostic", id);
      return result;
    });
  }
  release(i: Identity, id: string, resultId: string, version: number) {
    return transaction(this.db, async (c) => {
      const r = await this.access(c, i, id, true);
      if (r.version !== version) throw new ConflictException();
      const draft = (
        await c.query(
          "SELECT * FROM diagnostic_results WHERE id=$1 AND order_id=$2 AND status='draft' FOR UPDATE",
          [resultId, id],
        )
      ).rows[0];
      if (!draft || (draft.critical && !draft.escalation_reference))
        throw new ConflictException();
      await c.query(
        "UPDATE diagnostic_results SET status='superseded' WHERE order_id=$1 AND status='released'",
        [id],
      );
      await c.query(
        "UPDATE diagnostic_results SET status='released',released_at=now() WHERE id=$1",
        [resultId],
      );
      await c.query(
        "UPDATE diagnostic_orders SET state='released',version=version+1 WHERE id=$1",
        [id],
      );
      await this.notifications.enqueue(
        c,
        r.patient_user_id,
        "diagnostic-release:" + resultId,
      );
      await audit(c, i.userId, "diagnostic", id);
      return { released: true };
    });
  }
  trends(i: Identity, offset: number) {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          "SELECT o.id AS order_id,r.id AS result_id,r.released_at,r.content->'values' AS values FROM diagnostic_results r JOIN diagnostic_orders o ON o.id=r.order_id WHERE o.patient_user_id=$1 AND r.status='released' ORDER BY r.released_at DESC,r.id LIMIT 50 OFFSET $2",
          [i.userId, offset],
        )
      ).rows;
      for (const r of rows)
        await audit(c, i.userId, "diagnostic", r.order_id, "read");
      return { items: rows, offset, limit: 50 };
    });
  }
  async logisticsOffer(c: PoolClient, actor: string, id: string) {
    const r = (
      await c.query(
        "SELECT * FROM diagnostic_orders WHERE id=$1 AND patient_user_id=$2 AND mode='home' AND state='booked' AND consent_active AND consent_expires_at>now() FOR UPDATE",
        [id, actor],
      )
    ).rows[0];
    if (!r) throw new NotFoundException();
    await this.users.assertCurrentConsentInTransaction(c, actor);
    const b = await this.bookings.careContext(c, r.booking_id);
    return {
      ...r,
      starts_at: b.starts_at,
      facility_address: await this.directory.fulfillmentLocation(
        c,
        r.organization_id,
      ),
    };
  }
  async completeCollection(c: PoolClient, id: string, actor: string) {
    const r = (
      await c.query(
        "SELECT patient_user_id FROM diagnostic_orders WHERE id=$1",
        [id],
      )
    ).rows[0];
    if (!r) throw new NotFoundException();
    await this.logisticsOffer(c, r.patient_user_id, id);
    await this.received(c, id, actor);
  }
  preventiveRecord(i: Identity, d: PreventiveRecordDto) {
    return transaction(this.db, async (c) => {
      const b = await this.bookings.careContext(c, d.bookingId);
      if (
        b.provider_user_id !== i.userId ||
        !i.mfaVerified ||
        !i.roles.includes("provider") ||
        new Date(b.starts_at).getTime() > Date.now()
      )
        throw new ForbiddenException();
      await this.users.assertCurrentConsentInTransaction(c, b.patient_user_id);
      const o = (
        await c.query(
          "SELECT kind FROM care_offerings WHERE service_id=$1 AND active AND kind NOT IN ('laboratory','imaging')",
          [b.service_id],
        )
      ).rows[0];
      if (!o) throw new NotFoundException();
      if (o.kind === "vaccination" && (!d.vaccine || !d.batch || !d.dose))
        throw new BadRequestException();
      if (d.dueAt && Date.parse(d.dueAt) <= Date.now())
        throw new BadRequestException();
      const r = (
        await c.query(
          "INSERT INTO preventive_records(booking_id,patient_user_id,provider_user_id,kind,details,due_at) VALUES($1,$2,$3,$4,$5,$6) RETURNING *",
          [
            b.id,
            b.patient_user_id,
            i.userId,
            o.kind,
            JSON.stringify({
              notes: d.notes,
              vaccine: d.vaccine,
              batch: d.batch,
              dose: d.dose,
            }),
            d.dueAt,
          ],
        )
      ).rows[0];
      await audit(c, i.userId, "preventive", r.id);
      await this.notifications.enqueue(
        c,
        b.patient_user_id,
        "preventive-record:" + r.id,
      );
      return r;
    });
  }
  preventiveRecords(i: Identity, offset: number) {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          "SELECT * FROM preventive_records WHERE patient_user_id=$1 ORDER BY created_at DESC,id LIMIT 50 OFFSET $2",
          [i.userId, offset],
        )
      ).rows;
      for (const r of rows)
        await audit(c, i.userId, "preventive", r.id, "read");
      return { items: rows, offset, limit: 50 };
    });
  }
  cleanupFiles() {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          "UPDATE diagnostic_files SET status='deleted' WHERE status='uploading' AND created_at<now()-interval '1 hour' RETURNING public_id",
        )
      ).rows;
      for (const r of rows)
        await c.query(
          "INSERT INTO file_deletions(public_id) VALUES($1) ON CONFLICT(public_id) DO UPDATE SET processed_at=NULL",
          [r.public_id],
        );
      return { queued: rows.length };
    });
  }
  reminders() {
    return transaction(this.db, async (c) => {
      const rows = (
        await c.query(
          "SELECT * FROM preventive_records WHERE due_at<=now() AND reminded_at IS NULL ORDER BY due_at,id LIMIT 100 FOR UPDATE SKIP LOCKED",
        )
      ).rows;
      for (const r of rows) {
        await this.notifications.enqueue(
          c,
          r.patient_user_id,
          "preventive-reminder:" + r.id,
        );
        await c.query(
          "UPDATE preventive_records SET reminded_at=now() WHERE id=$1",
          [r.id],
        );
      }
      return { queued: rows.length };
    });
  }
}
