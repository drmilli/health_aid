import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import {
  SpecialtyDto,
  SpecialtyCredentialDto,
  SpecialtyBindDto,
} from "./specialties.dto";
export const specialtyTemplates = [
  "Primary care",
  "Internal medicine",
  "Counselling",
  "Psychiatry",
  "Dental",
  "Eye care",
  "ENT",
  "Dermatology and skin care",
  "Gynaecology and obstetrics",
  "Sexual and reproductive health",
  "Urology",
  "Neurology",
  "Surgery",
  "Physiotherapy and rehabilitation",
  "Nursing services",
  "Beauty and wellness",
];
@Injectable()
export class SpecialtiesService {
  constructor(private readonly db: DatabaseService) {}
  list(offset: number) {
    return transaction(this.db, async (c) => ({
      items: (
        await c.query(
          "SELECT id,name,category,formats,sensitive,scope_description,referral_instructions,emergency_instructions FROM specialty_configs WHERE enabled ORDER BY name,id LIMIT 50 OFFSET $1",
          [offset],
        )
      ).rows,
      offset,
      limit: 50,
    }));
  }
  save(actor: string, d: SpecialtyDto) {
    return transaction(this.db, async (c) => {
      if (
        d.name === "Nursing services" &&
        (d.formats.length !== 1 || d.formats[0] !== "in_person")
      )
        throw new BadRequestException();
      const old = d.id
        ? (
            await c.query(
              "SELECT * FROM specialty_configs WHERE id=$1 FOR UPDATE",
              [d.id],
            )
          ).rows[0]
        : null;
      if (
        d.id &&
        (!old ||
          old.version !== d.version ||
          old.name !== d.name ||
          old.category !== d.category)
      )
        throw new ConflictException();
      const values = [
        d.name,
        d.category,
        d.formats,
        d.sensitive,
        d.scopeDescription,
        d.referralInstructions,
        d.emergencyInstructions,
        d.enabled,
        d.evidenceReference,
      ];
      const r = old
        ? (
            await c.query(
              "UPDATE specialty_configs SET name=$1,category=$2,formats=$3,sensitive=$4,scope_description=$5,referral_instructions=$6,emergency_instructions=$7,enabled=$8,evidence_reference=$9,version=version+1 WHERE id=$10 RETURNING *",
              [...values, d.id],
            )
          ).rows[0]
        : (
            await c.query(
              "INSERT INTO specialty_configs(name,category,formats,sensitive,scope_description,referral_instructions,emergency_instructions,enabled,evidence_reference) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *",
              values,
            )
          ).rows[0];
      await audit(c, actor, "specialty", r.id);
      return r;
    });
  }
  credential(actor: string, id: string, d: SpecialtyCredentialDto) {
    return transaction(this.db, async (c) => {
      if (Date.parse(d.expiresAt) <= Date.now())
        throw new BadRequestException();
      if (
        !(
          await c.query(
            "SELECT id FROM specialty_configs WHERE id=$1 FOR SHARE",
            [id],
          )
        ).rows.length
      )
        throw new NotFoundException();
      if (
        !(
          await c.query(
            "SELECT p.id FROM provider_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=$1 AND p.status='verified' AND u.status='active' AND p.licence_expires_on>CURRENT_DATE AND p.verification_expires_at>now()",
            [d.providerUserId],
          )
        ).rows.length
      )
        throw new NotFoundException();
      const r = (
        await c.query(
          "INSERT INTO specialty_credentials(specialty_id,provider_user_id,enabled,expires_at,evidence_reference) VALUES($1,$2,$3,$4,$5) ON CONFLICT(specialty_id,provider_user_id) DO UPDATE SET enabled=$3,expires_at=$4,evidence_reference=$5 RETURNING *",
          [id, d.providerUserId, d.enabled, d.expiresAt, d.evidenceReference],
        )
      ).rows[0];
      await audit(c, actor, "specialty", id);
      return r;
    });
  }
  bind(actor: string, id: string, d: SpecialtyBindDto) {
    return transaction(this.db, async (c) => {
      const spec = (
        await c.query("SELECT * FROM specialty_configs WHERE id=$1 FOR SHARE", [
          id,
        ])
      ).rows[0];
      const svc = (
        await c.query(
          "SELECT s.*,p.specialty FROM directory_services s JOIN provider_profiles p ON p.id=s.provider_id WHERE s.id=$1 FOR UPDATE OF s",
          [d.serviceId],
        )
      ).rows[0];
      if (
        !spec ||
        !svc ||
        svc.specialty !== spec.name ||
        svc.category !== spec.category
      )
        throw new NotFoundException();
      if (svc.mode === "in_person" && !spec.formats.includes("in_person"))
        throw new ConflictException();
      if (
        svc.mode === "telehealth" &&
        (!d.intakeFormId ||
          !spec.formats.some((m: string) => m !== "in_person") ||
          !(
            await c.query(
              "SELECT id FROM specialty_intake_forms WHERE id=$1 AND specialty=$2",
              [d.intakeFormId, spec.name],
            )
          ).rows.length)
      )
        throw new ConflictException();
      const old = (
        await c.query("SELECT * FROM specialty_services WHERE service_id=$1", [
          d.serviceId,
        ])
      ).rows[0];
      if (old) {
        if (
          old.specialty_id !== id ||
          old.intake_form_id !== (d.intakeFormId ?? null)
        )
          throw new ConflictException();
        return old;
      }
      const r = (
        await c.query(
          "INSERT INTO specialty_services(service_id,specialty_id,intake_form_id) VALUES($1,$2,$3) RETURNING *",
          [d.serviceId, id, d.intakeFormId],
        )
      ).rows[0];
      await audit(c, actor, "specialty", id);
      return r;
    });
  }
}
