import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { createHash, randomUUID } from "node:crypto";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { STORAGE, StoragePort } from "../../integrations/storage/storage.port";
import {
  FILE_SCANNER,
  FileScanner,
} from "../../integrations/storage/file-scanner";
import { validateAsset } from "../../integrations/storage/cloudinary-storage.adapter";
import { TelehealthService } from "../telehealth";
import type { Identity } from "../auth/auth.types";
import { FileUploadDto } from "./safeguards.dto";
const columns =
  "id,consultation_id,uploaded_by,bytes,content_type,status,created_at,deleted_at";
@Injectable()
export class FilesRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly telehealth: TelehealthService,
    @Inject(STORAGE) private readonly storage: StoragePort,
    @Inject(FILE_SCANNER) private readonly scanner: FileScanner,
  ) {}
  async upload(identity: Identity, id: string, d: FileUploadDto) {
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
    const file = await this.telehealth.withAccess(
      identity,
      id,
      true,
      async (c, row) => {
        if (!["waiting", "active"].includes(row.state))
          throw new ConflictException();
        const previous = (
          await c.query(
            "SELECT * FROM record_files WHERE uploaded_by=$1 AND idempotency_key=$2 FOR UPDATE",
            [identity.userId, d.idempotencyKey],
          )
        ).rows[0];
        if (previous) {
          if (previous.consultation_id !== id || previous.sha256 !== hash)
            throw new ConflictException();
          return previous;
        }
        const fileId = randomUUID();
        const r = (
          await c.query(
            "INSERT INTO record_files(id,consultation_id,uploaded_by,idempotency_key,sha256,bytes,content_type,public_id,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'uploading') RETURNING *",
            [
              fileId,
              id,
              identity.userId,
              d.idempotencyKey,
              hash,
              content.length,
              type,
              "health-aid/clinical/" + fileId,
            ],
          )
        ).rows[0];
        await audit(c, identity.userId, "attachment", fileId);
        return r;
      },
    );
    if (file.status === "uploading") {
      await this.storage.upload(content, file.public_id);
      // Consent and treatment are checked again after the external upload.
      try {
        await this.telehealth.withAccess(identity, id, true, async (c) => {
          const updated = await c.query(
            "UPDATE record_files SET status='quarantined' WHERE id=$1 AND status='uploading' RETURNING id",
            [file.id],
          );
          if (!updated.rows.length)
            await c.query(
              "INSERT INTO file_deletions(public_id) VALUES($1) ON CONFLICT(public_id) DO UPDATE SET processed_at=NULL",
              [file.public_id],
            );
          await audit(c, identity.userId, "attachment", file.id);
        });
      } catch (e) {
        await transaction(this.db, async (c) => {
          await c.query(
            "UPDATE record_files SET status='deleted',deleted_at=now() WHERE id=$1",
            [file.id],
          );
          await c.query(
            "INSERT INTO file_deletions(public_id) VALUES($1) ON CONFLICT DO NOTHING",
            [file.public_id],
          );
        });
        throw e;
      }
    }
    return this.telehealth.withAccess(
      identity,
      id,
      false,
      async (c) =>
        (
          await c.query(`SELECT ${columns} FROM record_files WHERE id=$1`, [
            file.id,
          ])
        ).rows[0],
    );
  }
  list(identity: Identity, id: string, offset: number) {
    return this.telehealth.withAccess(identity, id, false, async (c) => {
      const r = (
        await c.query(
          `SELECT ${columns} FROM record_files WHERE consultation_id=$1 AND status<>'deleted' ORDER BY created_at,id LIMIT 50 OFFSET $2`,
          [id, offset],
        )
      ).rows;
      for (const x of r)
        await audit(c, identity.userId, "attachment", x.id, "read");
      return { items: r, offset, limit: 50 };
    });
  }
  download(identity: Identity, id: string, fileId: string) {
    return this.telehealth.withAccess(identity, id, false, async (c) => {
      const f = (
        await c.query(
          "SELECT * FROM record_files WHERE id=$1 AND consultation_id=$2 AND status='clean' FOR SHARE",
          [fileId, id],
        )
      ).rows[0];
      if (!f) throw new NotFoundException();
      const content = await this.storage.read(f.public_id);
      if (createHash("sha256").update(content).digest("hex") !== f.sha256)
        throw new ConflictException();
      await audit(c, identity.userId, "attachment", fileId, "read");
      return { content, type: f.content_type };
    });
  }
  delete(identity: Identity, id: string, fileId: string) {
    return this.telehealth.withAccess(identity, id, false, async (c) => {
      const f = (
        await c.query(
          "SELECT * FROM record_files WHERE id=$1 AND consultation_id=$2 FOR UPDATE",
          [fileId, id],
        )
      ).rows[0];
      if (!f) throw new NotFoundException();
      if (f.uploaded_by !== identity.userId) throw new ForbiddenException();
      await c.query(
        "UPDATE record_files SET status='deleted',deleted_at=now() WHERE id=$1",
        [fileId],
      );
      await c.query(
        "INSERT INTO file_deletions(public_id) VALUES($1) ON CONFLICT DO NOTHING",
        [f.public_id],
      );
      await audit(c, identity.userId, "attachment", fileId, "delete");
      return { deleted: true };
    });
  }
  async processFiles() {
    let scanned = 0,
      deleted = 0,
      failed = 0;
    const pending = await transaction(
      this.db,
      async (c) =>
        (
          await c.query(
            "SELECT id,public_id,sha256,consultation_id FROM record_files WHERE status='quarantined' ORDER BY created_at LIMIT 20",
          )
        ).rows,
    );
    for (const f of pending) {
      try {
        await transaction(this.db, async (c) => {
          await this.telehealth.assertProcessingConsent(c, f.consultation_id);
          await audit(c, null, "attachment", f.id, "read");
        });
        const bytes = await this.storage.read(f.public_id);
        if (createHash("sha256").update(bytes).digest("hex") !== f.sha256)
          throw new Error();
        const verdict = await this.scanner.scan(bytes, f.sha256);
        await transaction(this.db, async (c) => {
          await this.telehealth.assertProcessingConsent(c, f.consultation_id);
          await c.query(
            "UPDATE record_files SET status=$2,scan_reference=$3 WHERE id=$1 AND status='quarantined'",
            [f.id, verdict.clean ? "clean" : "rejected", verdict.reference],
          );
          await audit(c, null, "attachment", f.id);
        });
        scanned++;
      } catch {
        failed++;
      }
    }
    const deletions = await transaction(this.db, async (c) => {
      await c.query(
        "INSERT INTO file_deletions(public_id) SELECT public_id FROM record_files WHERE status='uploading' AND created_at<now()-interval '1 hour' ON CONFLICT DO NOTHING",
      );
      await c.query(
        "UPDATE record_files SET status='deleted',deleted_at=now() WHERE status='uploading' AND created_at<now()-interval '1 hour'",
      );
      return (
        await c.query(
          "SELECT public_id FROM file_deletions WHERE processed_at IS NULL ORDER BY created_at LIMIT 20",
        )
      ).rows;
    });
    for (const f of deletions) {
      try {
        await this.storage.delete(f.public_id);
        await transaction(this.db, async (c) => {
          await c.query(
            "UPDATE file_deletions SET processed_at=now() WHERE public_id=$1",
            [f.public_id],
          );
          const row = (
            await c.query("SELECT id FROM record_files WHERE public_id=$1", [
              f.public_id,
            ])
          ).rows[0];
          if (row) await audit(c, null, "attachment", row.id, "delete");
        });
        deleted++;
      } catch {
        failed++;
      }
    }
    return { scanned, deleted, failed };
  }
}
