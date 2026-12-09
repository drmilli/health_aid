import { Injectable } from "@nestjs/common";
import { ClinicalRepository } from "./clinical.repository";
import type { Identity } from "../auth/auth.types";
import {
  ClinicalDraftDto,
  FormularyDto,
  ScopeDto,
} from "../telehealth/dto/telehealth.dto";
@Injectable()
export class ClinicalService {
  dispensingPrescription(
    identity: Identity,
    consultationId: string,
    id: string,
  ) {
    return this.repository.dispensingPrescription(identity, consultationId, id);
  }

  constructor(private readonly repository: ClinicalRepository) {}
  list(identity: Identity, id: string, offset: number) {
    return this.repository.list(identity, id, offset);
  }
  draft(
    identity: Identity,
    id: string,
    dto: ClinicalDraftDto,
    artifactId?: string,
    version?: number,
  ) {
    return this.repository.draft(identity, id, dto, artifactId, version);
  }
  review(identity: Identity, id: string, artifactId: string, version: number) {
    return this.repository.review(identity, id, artifactId, version);
  }
  scope(actor: string, id: string, dto: ScopeDto) {
    return this.repository.scope(actor, id, dto);
  }
  prescribing(identity: Identity) {
    return this.repository.prescribing(identity);
  }
  scopeFor(actor: string, providerId: string) {
    return this.repository.scopeFor(actor, providerId);
  }
  formularyList(actor: string) {
    return this.repository.formularyList(actor);
  }
  formulary(actor: string, code: string, dto: FormularyDto) {
    return this.repository.formulary(actor, code, dto);
  }
}
