import type { PoolClient } from "pg";
import { ServiceDto, SearchDto } from "./dto/catalogue.dto";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuthService } from "../auth/auth.service";
import { DirectoryRepository, Kind } from "./directory.repository";
import {
  CreateProviderDto,
  PartnerDto,
  UpdateProviderDto,
  UpdatePartnerDto,
  ReviewDto,
} from "./dto/directory.dto";
@Injectable()
export class DirectoryService {
  fulfillmentLocation(c: PoolClient, id: string) {
    return this.repository.fulfillmentLocation(c, id);
  }
  partnerAccess(
    c: PoolClient,
    id: string,
    category: string,
    actor?: string,
    role?: string,
  ) {
    return this.repository.partnerAccess(c, id, category, actor, role);
  }
  pharmacyIds(c: PoolClient) {
    return this.repository.pharmacyIds(c);
  }
  pharmacyAccess(c: PoolClient, id: string, actor?: string, role?: string) {
    return this.repository.pharmacyAccess(c, id, actor, role);
  }

  constructor(
    private readonly repository: DirectoryRepository,
    private readonly auth: AuthService,
  ) {}
  private validLicence(date: string) {
    if (date <= new Date().toISOString().slice(0, 10))
      throw new BadRequestException();
  }
  async createProvider(actor: string, dto: CreateProviderDto) {
    this.validLicence(dto.licenceExpiresOn);
    if (!(await this.auth.hasActiveRole(dto.userId, "provider")))
      throw new NotFoundException();
    return this.repository.createProvider(actor, dto);
  }
  createPartner(actor: string, dto: PartnerDto) {
    return this.repository.createPartner(actor, dto);
  }
  ownProviderId(userId: string) {
    return this.repository.ownProviderId(userId);
  }
  read(actor: string, kind: Kind, id: string) {
    return this.repository.read(actor, kind, id);
  }
  updateProvider(
    actor: string,
    id: string,
    dto: UpdateProviderDto,
    owner?: string,
  ) {
    this.validLicence(dto.licenceExpiresOn);
    return this.repository.updateProvider(actor, id, dto, owner);
  }
  updatePartner(actor: string, id: string, dto: UpdatePartnerDto) {
    return this.repository.updatePartner(actor, id, dto);
  }
  submit(actor: string, kind: Kind, id: string, version: number) {
    return this.repository.submit(actor, kind, id, version);
  }
  review(actor: string, kind: Kind, id: string, dto: ReviewDto) {
    return this.repository.review(actor, kind, id, dto);
  }
  listPublic(kind: Kind, offset: number, id?: string) {
    return this.repository.listPublic(kind, offset, id);
  }
  queue(actor: string, kind: Kind, offset: number) {
    return this.repository.queue(actor, kind, offset);
  }
  saveService(actor: string, dto: ServiceDto, id?: string, version?: number) {
    return this.repository.saveService(actor, dto, id, version);
  }
  serviceDetail(id: string, actor?: string) {
    return this.repository.serviceDetail(id, actor);
  }
  search(q: SearchDto) {
    if (
      q.minPriceMinor !== undefined &&
      q.maxPriceMinor !== undefined &&
      q.minPriceMinor > q.maxPriceMinor
    )
      throw new BadRequestException();
    return this.repository.search(q);
  }
  bookingOffer(client: PoolClient, id: string, endsAt?: Date) {
    return this.repository.bookingOffer(client, id, endsAt);
  }
  serviceQueue(actor: string, offset: number) {
    return this.repository.serviceQueue(actor, offset);
  }
}
