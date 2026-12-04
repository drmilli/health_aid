import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { z } from "zod";
import { DatabaseService } from "../../database/database.service";
import { transaction, audit } from "../../database/transaction";
import { TelehealthService } from "../telehealth";
import { DirectoryService } from "../directory";
import type { Identity } from "../auth/auth.types";
import { intakeFields, validateAnswers } from "../telehealth/intake.validation";
import {
  SafetyProtocolDto,
  SafetyAssessmentDto,
  ResolveSafetyDto,
} from "./safeguards.dto";
@Injectable()
export class SafeguardsRepository {
  constructor(
    private readonly db: DatabaseService,
    private readonly telehealth: TelehealthService,
    private readonly directory: DirectoryService,
  ) {}
  protocol(actor: string, d: SafetyProtocolDto) {
    const fields = intakeFields(d.questions);
    const contacts = z
      .array(
        z
          .object({
            name: z.string().min(1).max(100),
            phone: z.string().regex(/^\+?[0-9 ]{3,25}$/),
          })
          .strict(),
      )
      .min(1)
      .max(20)
      .safeParse(d.emergencyContacts);
    if (!contacts.success) throw new BadRequestException();
    return transaction(this.db, async (c) => {
      const r = (
        await c.query(
          "INSERT INTO safety_protocols(specialty,version,questions,instructions,emergency_contacts,evidence_reference,approved_by) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
          [
            d.specialty,
            d.version,
            JSON.stringify(fields),
            d.instructions,
            JSON.stringify(contacts.data),
            d.evidenceReference,
            actor,
          ],
        )
      ).rows[0];
      await audit(c, actor, "safety", r.id);
      return r;
    });
  }
  protocols(identity: Identity, id: string) {
    return this.telehealth.withAccess(identity, id, true, async (c, row) => {
      const offer = await this.directory.bookingOffer(c, row.service_id);
      const r = (
        await c.query(
          "SELECT id,specialty,version,questions,instructions,emergency_contacts FROM safety_protocols WHERE specialty=$1 ORDER BY created_at DESC,id DESC LIMIT 1",
          [offer.specialty],
        )
      ).rows[0];
      if (!r) throw new NotFoundException();
      await audit(c, identity.userId, "safety", r.id, "read");
      return r;
    });
  }
  assess(identity: Identity, id: string, d: SafetyAssessmentDto) {
    return this.telehealth.withAccess(identity, id, true, async (c, row) => {
      if (identity.userId !== row.provider_user_id || row.state !== "active")
        throw new ForbiddenException();
      const offer = await this.directory.bookingOffer(c, row.service_id);
      const p = (
        await c.query(
          "SELECT * FROM safety_protocols WHERE id=$1 AND specialty=$2",
          [d.protocolId, offer.specialty],
        )
      ).rows[0];
      if (!p) throw new NotFoundException();
      validateAnswers(p.questions, d.answers);
      const r = (
        await c.query(
          "INSERT INTO safety_assessments(consultation_id,protocol_id,answers,risk,clinician_id,state) VALUES($1,$2,$3,$4,$5,$6) RETURNING *",
          [
            id,
            d.protocolId,
            JSON.stringify(d.answers),
            d.risk,
            identity.userId,
            d.risk === "routine" ? "reviewed" : "escalated",
          ],
        )
      ).rows[0];
      await audit(c, identity.userId, "safety", r.id);
      return r;
    });
  }
  list(identity: Identity, id: string) {
    return this.telehealth.withAccess(identity, id, false, async (c) => {
      const r = (
        await c.query(
          "SELECT * FROM safety_assessments WHERE consultation_id=$1 ORDER BY created_at,id LIMIT 100",
          [id],
        )
      ).rows;
      for (const x of r)
        await audit(c, identity.userId, "safety", x.id, "read");
      return { items: r };
    });
  }
  resolve(
    identity: Identity,
    id: string,
    assessment: string,
    d: ResolveSafetyDto,
  ) {
    return this.telehealth.withAccess(identity, id, true, async (c, row) => {
      if (identity.userId !== row.provider_user_id || row.state !== "active")
        throw new ForbiddenException();
      const r = (
        await c.query(
          "UPDATE safety_assessments SET state='resolved',resolution=$4,resolved_at=now(),version=version+1 WHERE id=$1 AND consultation_id=$2 AND version=$3 AND state='escalated' RETURNING *",
          [assessment, id, d.version, d.resolution],
        )
      ).rows[0];
      if (!r) throw new ConflictException();
      await audit(c, identity.userId, "safety", r.id);
      return r;
    });
  }
}
