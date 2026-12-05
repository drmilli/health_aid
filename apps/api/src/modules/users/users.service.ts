import type { PoolClient } from "pg";
import { ForbiddenException } from "@nestjs/common";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ENVIRONMENT, Environment } from "../../config/environment";
import {
  CompleteProfileDto,
  UpdateProfileDto,
  ConsentDto,
} from "./dto/profile.dto";
import { UsersRepository } from "./users.repository";
@Injectable()
export class UsersService {
  notificationContact(c: PoolClient, id: string) {
    return this.repository.notificationContact(c, id);
  }

  constructor(
    private readonly repository: UsersRepository,
    @Inject(ENVIRONMENT) private readonly env: Environment,
  ) {}
  async hasCurrentOnboarding(userId: string): Promise<boolean> {
    if (!this.env.DATA_PROCESSING_CONSENT_VERSION) return false;
    return this.repository.hasCurrentOnboarding(
      userId,
      this.env.DATA_PROCESSING_CONSENT_VERSION,
    );
  }
  async profile(userId: string) {
    return this.repository.profile(userId);
  }
  async complete(userId: string, profile: CompleteProfileDto): Promise<void> {
    if (!this.env.DATA_PROCESSING_CONSENT_VERSION)
      throw new ServiceUnavailableException();
    if (
      profile.consentVersion !== this.env.DATA_PROCESSING_CONSENT_VERSION ||
      profile.dataProcessingConsent !== true
    )
      throw new BadRequestException();
    if (
      profile.dateOfBirth &&
      profile.dateOfBirth > new Date().toISOString().slice(0, 10)
    )
      throw new BadRequestException();
    if (!(await this.repository.complete(userId, profile)))
      throw new ConflictException();
  }
  async update(userId: string, dto: UpdateProfileDto) {
    if (
      !Object.entries(dto).some(
        ([key, value]) => key !== "version" && value !== undefined,
      )
    )
      throw new BadRequestException();
    if (
      dto.dateOfBirth &&
      dto.dateOfBirth > new Date().toISOString().slice(0, 10)
    )
      throw new BadRequestException();
    return this.repository.update(
      userId,
      dto,
      this.env.DATA_PROCESSING_CONSENT_VERSION,
    );
  }
  consents(userId: string, offset: number) {
    return this.repository.consents(userId, offset);
  }
  grantConsent(userId: string, dto: ConsentDto) {
    if (!this.env.DATA_PROCESSING_CONSENT_VERSION)
      throw new ServiceUnavailableException();
    if (
      dto.consentVersion !== this.env.DATA_PROCESSING_CONSENT_VERSION ||
      dto.accepted !== true
    )
      throw new BadRequestException();
    return this.repository.grantConsent(userId, dto.consentVersion);
  }
  revokeConsent(userId: string, id: string) {
    return this.repository.revokeConsent(userId, id);
  }
  privacyRequests(userId: string, offset: number) {
    return this.repository.privacyRequests(userId, offset);
  }
  requestPrivacy(userId: string, type: "export" | "deletion") {
    return this.repository.requestPrivacy(userId, type);
  }
  cancelPrivacy(userId: string, id: string) {
    return this.repository.cancelPrivacy(userId, id);
  }
  async assertCurrentConsentInTransaction(client: PoolClient, userId: string) {
    if (
      !this.env.DATA_PROCESSING_CONSENT_VERSION ||
      !(await this.repository.currentConsentInTransaction(
        client,
        userId,
        this.env.DATA_PROCESSING_CONSENT_VERSION,
      ))
    )
      throw new ForbiddenException();
  }
}
