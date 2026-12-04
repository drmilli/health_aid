import { Injectable } from "@nestjs/common";
import type { PoolClient } from "pg";
import type { Identity } from "../auth/auth.types";
import { TelehealthRepository, Consultation } from "./telehealth.repository";
import {
  IntakeFormDto,
  JoinConsultationDto,
  MessageDto,
  PresenceDto,
} from "./dto/telehealth.dto";
@Injectable()
export class TelehealthService {
  constructor(private readonly repository: TelehealthRepository) {}
  assertProcessingConsent(c: PoolClient, id: string) {
    return this.repository.assertProcessingConsent(c, id);
  }
  createForm(actor: string, dto: IntakeFormDto) {
    return this.repository.createForm(actor, dto);
  }
  forms(serviceId: string) {
    return this.repository.forms(serviceId);
  }
  join(identity: Identity, dto: JoinConsultationDto) {
    return this.repository.join(identity, dto);
  }
  read(identity: Identity, id: string) {
    return this.repository.read(identity, id);
  }
  queue(identity: Identity, offset: number) {
    return this.repository.queue(identity, offset);
  }
  mine(identity: Identity, offset: number) {
    return this.repository.mine(identity, offset);
  }
  transition(identity: Identity, id: string, version: number, action: string) {
    return this.repository.transition(identity, id, version, action);
  }
  presence(identity: Identity, id: string, dto: PresenceDto) {
    return this.repository.presence(identity, id, dto);
  }
  message(identity: Identity, id: string, dto: MessageDto) {
    return this.repository.message(identity, id, dto);
  }
  messages(identity: Identity, id: string, offset: number) {
    return this.repository.messages(identity, id, offset);
  }
  lease(identity: Identity, id: string, mode: "video" | "audio") {
    return this.repository.lease(identity, id, mode);
  }
  withAccess<T>(
    identity: Identity,
    id: string,
    live: boolean,
    work: (c: PoolClient, row: Consultation) => Promise<T>,
  ) {
    return this.repository.withAccess(identity, id, live, work);
  }
  cleanup() {
    return this.repository.cleanup();
  }
}
