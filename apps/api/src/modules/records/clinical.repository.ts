import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { DatabaseService } from "../../database/database.service";
import { TelehealthService } from "../telehealth";
import type { Identity } from "../auth/auth.types";
import {
  ClinicalDraftDto,
  FormularyDto,
  ScopeDto,
} from "../telehealth/dto/telehealth.dto";
import { clinicalContent } from "./clinical.validation";
@Injectable()
export class ClinicalRepository {
  dispensingPrescription(
    identity: Identity,
    consultationId: string,
    id: string,
  ) {
    return this.telehealth.withAccess(
      identity,
      consultationId,
      false,
      async (c) => {
        const row = (
          await c.query(
            "SELECT content FROM clinical_artifacts WHERE id=$1 AND consultation_id=$2 AND kind='prescription' AND status='reviewed'",
            [id, consultationId],
          )
        ).rows[0];
        if (!row) throw new NotFoundException();
        await this.audit(c, identity.userId, id, "read");
        return row.content as {
          items: Array<{ code: string; quantity: number }>;
        };
      },
    );
  }

  constructor(
    private readonly telehealth: TelehealthService,
    private readonly database: DatabaseService,
  ) {}
  private async audit(
    c: PoolClient,
    actor: string,
    id: string,
    action: string,
  ) {
    await c.query(
      `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,$2,'clinical_artifact',$3)`,
      [actor, action, id],
    );
  }
  async list(identity: Identity, consultationId: string, offset: number) {
    return this.telehealth.withAccess(
      identity,
      consultationId,
      false,
      async (c, row) => {
        const patient = identity.userId === row.patient_user_id;
        const result = await c.query(
          `SELECT * FROM clinical_artifacts WHERE consultation_id=$1 ${patient ? "AND status='reviewed'" : ""} ORDER BY created_at,id LIMIT 50 OFFSET $2`,
          [consultationId, offset],
        );
        for (const artifact of result.rows)
          await this.audit(c, identity.userId, artifact.id, "read");
        return { items: result.rows, offset, limit: 50 };
      },
    );
  }
  async draft(
    identity: Identity,
    consultationId: string,
    dto: ClinicalDraftDto,
    id?: string,
    version?: number,
  ) {
    const content = clinicalContent(dto.kind, dto.content);
    return this.telehealth.withAccess(
      identity,
      consultationId,
      true,
      async (c, row) => {
        if (
          identity.userId !== row.provider_user_id ||
          !identity.roles.includes("provider") ||
          !identity.mfaVerified ||
          row.state !== "active"
        )
          throw new ForbiddenException();
        let artifact;
        if (id) {
          const old = (
            await c.query(
              "SELECT * FROM clinical_artifacts WHERE id=$1 AND consultation_id=$2 FOR UPDATE",
              [id, consultationId],
            )
          ).rows[0];
          if (!old) throw new NotFoundException();
          if (
            old.version !== version ||
            old.status !== "draft" ||
            old.kind !== dto.kind
          )
            throw new ConflictException();
          artifact = (
            await c.query(
              "UPDATE clinical_artifacts SET content=$2,version=version+1,updated_at=now() WHERE id=$1 RETURNING *",
              [id, JSON.stringify(content)],
            )
          ).rows[0];
        } else
          artifact = (
            await c.query(
              "INSERT INTO clinical_artifacts(consultation_id,kind,content,author_user_id) VALUES($1,$2,$3,$4) RETURNING *",
              [
                consultationId,
                dto.kind,
                JSON.stringify(content),
                identity.userId,
              ],
            )
          ).rows[0];
        await this.audit(c, identity.userId, artifact.id, "write");
        return artifact;
      },
    );
  }
  async review(
    identity: Identity,
    consultationId: string,
    id: string,
    version: number,
  ) {
    return this.telehealth.withAccess(
      identity,
      consultationId,
      true,
      async (c, row) => {
        if (
          identity.userId !== row.provider_user_id ||
          !identity.roles.includes("provider") ||
          !identity.mfaVerified ||
          row.state !== "active"
        )
          throw new ForbiddenException();
        const artifact = (
          await c.query(
            "SELECT * FROM clinical_artifacts WHERE id=$1 AND consultation_id=$2 FOR UPDATE",
            [id, consultationId],
          )
        ).rows[0];
        if (!artifact) throw new NotFoundException();
        if (artifact.status !== "draft" || artifact.version !== version)
          throw new ConflictException();
        clinicalContent(artifact.kind, artifact.content);
        let content = artifact.content;
        if (artifact.kind === "prescription") {
          const scope = (
            await c.query(
              "SELECT enabled FROM prescribing_scopes WHERE provider_user_id=$1 FOR SHARE",
              [identity.userId],
            )
          ).rows[0];
          if (!scope?.enabled) throw new ForbiddenException();
          const provider = (
            await c.query(
              `SELECT display_name,licence_number,licensing_body,jurisdiction FROM provider_profiles WHERE user_id=$1 AND jurisdiction='NG' AND status='verified' AND licence_expires_on>CURRENT_DATE AND verification_expires_at>now() FOR SHARE`,
              [identity.userId],
            )
          ).rows[0];
          if (!provider) throw new ForbiddenException();
          const items = [];
          for (const item of content.items as Array<{ code: string }>) {
            const drug = (
              await c.query(
                "SELECT code,name,strength FROM prescribing_formulary WHERE code=$1 AND enabled FOR SHARE",
                [item.code],
              )
            ).rows[0];
            if (!drug) throw new ForbiddenException();
            items.push({ ...item, ...drug });
          }
          content = { ...content, items, issuer: provider, jurisdiction: "NG" };
        }
        if (artifact.kind === "referral") {
          if (
            !(
              await c.query(
                `SELECT organization_id FROM partner_profiles WHERE organization_id=$1 AND status='verified' AND verification_expires_at>now() FOR SHARE`,
                [content.targetOrganizationId],
              )
            ).rows.length
          )
            throw new ConflictException();
        }
        const result = await c.query(
          `UPDATE clinical_artifacts SET status='reviewed',content=$2,reviewed_by=$3,reviewed_at=now(),version=version+1,updated_at=now() WHERE id=$1 RETURNING *`,
          [id, JSON.stringify(content), identity.userId],
        );
        await this.audit(c, identity.userId, id, "write");
        return result.rows[0];
      },
    );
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
      throw error;
    } finally {
      c.release();
    }
  }
  async scope(actor: string, providerId: string, dto: ScopeDto) {
    return this.tx(async (c) => {
      if (
        !(
          await c.query(
            "SELECT user_id FROM provider_profiles WHERE user_id=$1",
            [providerId],
          )
        ).rows.length
      )
        throw new NotFoundException();
      await c.query(
        `INSERT INTO prescribing_scopes(provider_user_id,enabled,evidence_reference) VALUES($1,$2,$3) ON CONFLICT(provider_user_id) DO UPDATE SET enabled=EXCLUDED.enabled,evidence_reference=EXCLUDED.evidence_reference,updated_at=now()`,
        [providerId, dto.enabled, dto.evidenceReference],
      );
      await c.query(
        `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','user',$2)`,
        [actor, providerId],
      );
      return { enabled: dto.enabled };
    });
  }
  /** Whether this clinician may prescribe, and the medicines they can choose from (enabled only). */
  async prescribing(identity: Identity) {
    if (!identity.roles.includes("provider") || !identity.mfaVerified)
      throw new ForbiddenException();
    return this.tx(async (c) => {
      const scope = (
        await c.query<{ enabled: boolean }>(
          "SELECT enabled FROM prescribing_scopes WHERE provider_user_id=$1",
          [identity.userId],
        )
      ).rows[0];
      const formulary = scope?.enabled
        ? (
            await c.query<{ code: string; name: string; strength: string }>(
              "SELECT code,name,strength FROM prescribing_formulary WHERE enabled ORDER BY name,strength,code LIMIT 500",
            )
          ).rows
        : [];
      return { enabled: scope?.enabled ?? false, formulary };
    });
  }
  /** A clinician's prescribing permission, for admins (keyed by the clinician's user id). */
  async scopeFor(actor: string, providerId: string) {
    return this.tx(async (c) => {
      const row = (
        await c.query(
          "SELECT enabled,evidence_reference,updated_at FROM prescribing_scopes WHERE provider_user_id=$1",
          [providerId],
        )
      ).rows[0];
      await c.query(
        `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'read','user',$2)`,
        [actor, providerId],
      );
      return row
        ? {
            enabled: row.enabled,
            evidenceReference: row.evidence_reference,
            updatedAt: row.updated_at,
          }
        : { enabled: false, evidenceReference: null, updatedAt: null };
    });
  }
  /** The whole medicine list, switched off entries included, for admins. */
  async formularyList(actor: string) {
    return this.tx(async (c) => {
      const items = (
        await c.query(
          "SELECT code,name,strength,enabled,evidence_reference AS \"evidenceReference\",updated_at AS \"updatedAt\" FROM prescribing_formulary ORDER BY name,strength,code LIMIT 1000",
        )
      ).rows;
      await c.query(
        `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'read','user',$1)`,
        [actor],
      );
      return { items };
    });
  }
  async formulary(actor: string, code: string, dto: FormularyDto) {
    if (dto.restricted || !/^[A-Za-z0-9_-]{1,60}$/.test(code))
      throw new BadRequestException();
    return this.tx(async (c) => {
      await c.query(
        `INSERT INTO prescribing_formulary(code,name,strength,enabled,evidence_reference) VALUES($1,$2,$3,$4,$5) ON CONFLICT(code) DO UPDATE SET name=EXCLUDED.name,strength=EXCLUDED.strength,enabled=EXCLUDED.enabled,evidence_reference=EXCLUDED.evidence_reference,updated_at=now()`,
        [code, dto.name, dto.strength, dto.enabled, dto.evidenceReference],
      );
      await c.query(
        `INSERT INTO audit_events(actor_user_id,action,resource_type,resource_id) VALUES($1,'write','user',$1)`,
        [actor],
      );
      return { code, enabled: dto.enabled };
    });
  }
}
