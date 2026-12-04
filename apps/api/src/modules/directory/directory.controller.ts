import { ServiceDto, UpdateServiceDto, SearchDto } from "./dto/catalogue.dto";
import { AuthorizationService } from "../authorization";
import { MemberDto } from "./dto/directory.dto";
import {
  Body,
  Delete,
  HttpCode,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Authorize } from "../../common/decorators/authorize.decorator";
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { DirectoryService } from "./directory.service";
import {
  CreateProviderDto,
  PartnerDto,
  UpdateProviderDto,
  UpdatePartnerDto,
  ReviewDto,
  RevisionDto,
  DirectoryQueryDto,
} from "./dto/directory.dto";
@ApiTags("directory")
@ApiBearerAuth()
@Controller("directory")
export class DirectoryController {
  constructor(
    private readonly directory: DirectoryService,
    private readonly authorization: AuthorizationService,
  ) {}
  @Public()
  @Get("providers")
  @Header("Cache-Control", "no-store")
  listproviders(@Query() q: DirectoryQueryDto) {
    return this.directory.listPublic("provider", q.offset);
  }
  @Public()
  @Get("providers/:id")
  @Header("Cache-Control", "no-store")
  publicprovider(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.directory.listPublic("provider", 0, id);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Post("admin/providers")
  @Header("Cache-Control", "no-store")
  createprovider(
    @Req() r: AuthenticatedRequest,
    @Body() dto: CreateProviderDto,
  ) {
    return this.directory.createProvider(r.identity.userId, dto);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Get("admin/providers/:id")
  @Header("Cache-Control", "no-store")
  readprovider(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.directory.read(r.identity.userId, "provider", id);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Put("admin/providers/:id")
  @Header("Cache-Control", "no-store")
  updateprovider(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateProviderDto,
  ) {
    return this.directory.updateProvider(r.identity.userId, id, dto);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Post("admin/providers/:id/submit")
  @Header("Cache-Control", "no-store")
  submitprovider(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: RevisionDto,
  ) {
    return this.directory.submit(
      r.identity.userId,
      "provider",
      id,
      dto.version,
    );
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Post("admin/providers/:id/review")
  @Header("Cache-Control", "no-store")
  reviewprovider(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ReviewDto,
  ) {
    return this.directory.review(r.identity.userId, "provider", id, dto);
  }
  @Public()
  @Get("partners")
  @Header("Cache-Control", "no-store")
  listpartners(@Query() q: DirectoryQueryDto) {
    return this.directory.listPublic("partner", q.offset);
  }
  @Public()
  @Get("partners/:id")
  @Header("Cache-Control", "no-store")
  publicpartner(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.directory.listPublic("partner", 0, id);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Post("admin/partners")
  @Header("Cache-Control", "no-store")
  createpartner(@Req() r: AuthenticatedRequest, @Body() dto: PartnerDto) {
    return this.directory.createPartner(r.identity.userId, dto);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Get("admin/partners/:id")
  @Header("Cache-Control", "no-store")
  readpartner(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.directory.read(r.identity.userId, "partner", id);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Put("admin/partners/:id")
  @Header("Cache-Control", "no-store")
  updatepartner(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePartnerDto,
  ) {
    return this.directory.updatePartner(r.identity.userId, id, dto);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Post("admin/partners/:id/submit")
  @Header("Cache-Control", "no-store")
  submitpartner(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: RevisionDto,
  ) {
    return this.directory.submit(r.identity.userId, "partner", id, dto.version);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Post("admin/partners/:id/review")
  @Header("Cache-Control", "no-store")
  reviewpartner(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ReviewDto,
  ) {
    return this.directory.review(r.identity.userId, "partner", id, dto);
  }
  @Authorize({ permissions: ["provider:manage:self"] })
  @Get("provider/me/profile")
  @Header("Cache-Control", "no-store")
  async own(@Req() r: AuthenticatedRequest) {
    return this.directory.read(
      r.identity.userId,
      "provider",
      await this.directory.ownProviderId(r.identity.userId),
    );
  }
  @Authorize({ permissions: ["provider:manage:self"] })
  @Put("provider/me/profile")
  @Header("Cache-Control", "no-store")
  async updateOwn(
    @Req() r: AuthenticatedRequest,
    @Body() dto: UpdateProviderDto,
  ) {
    return this.directory.updateProvider(
      r.identity.userId,
      await this.directory.ownProviderId(r.identity.userId),
      dto,
      r.identity.userId,
    );
  }
  @Authorize({ permissions: ["provider:manage:self"] })
  @Post("provider/me/submit")
  @Header("Cache-Control", "no-store")
  async submitOwn(@Req() r: AuthenticatedRequest, @Body() dto: RevisionDto) {
    return this.directory.submit(
      r.identity.userId,
      "provider",
      await this.directory.ownProviderId(r.identity.userId),
      dto.version,
    );
  }
  @Authorize({
    permissions: ["organization:manage"],
    organizationParam: "organizationId",
  })
  @Get("organizations/:organizationId/profile")
  @Header("Cache-Control", "no-store")
  partner(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) id: string,
  ) {
    return this.directory.read(r.identity.userId, "partner", id);
  }
  @Authorize({
    permissions: ["organization:manage"],
    organizationParam: "organizationId",
  })
  @Put("organizations/:organizationId/profile")
  @Header("Cache-Control", "no-store")
  updateOrganization(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePartnerDto,
  ) {
    return this.directory.updatePartner(r.identity.userId, id, dto);
  }
  @Authorize({
    permissions: ["organization:manage"],
    organizationParam: "organizationId",
  })
  @Post("organizations/:organizationId/submit")
  @Header("Cache-Control", "no-store")
  submitOrganization(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) id: string,
    @Body() dto: RevisionDto,
  ) {
    return this.directory.submit(r.identity.userId, "partner", id, dto.version);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Get("admin/organizations/:organizationId/members")
  @Header("Cache-Control", "no-store")
  members(
    @Req() r: AuthenticatedRequest,
    @Query() q: DirectoryQueryDto,
    @Param("organizationId", new ParseUUIDPipe()) id: string,
  ) {
    return this.authorization.members(r.identity, id, q.offset);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Put("admin/organizations/:organizationId/members/:userId")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  setMember(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) id: string,
    @Param("userId", new ParseUUIDPipe()) userId: string,
    @Body() dto: MemberDto,
  ) {
    return this.authorization.setMember(r.identity, id, userId, dto.role);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Delete("admin/organizations/:organizationId/members/:userId")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  revokeMember(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) id: string,
    @Param("userId", new ParseUUIDPipe()) userId: string,
  ) {
    return this.authorization.setMember(r.identity, id, userId);
  }

  @Authorize({ permissions: ["admin:verification:manage"] })
  @Get("admin/providers")
  @Header("Cache-Control", "no-store")
  providerQueue(@Req() r: AuthenticatedRequest, @Query() q: DirectoryQueryDto) {
    return this.directory.queue(r.identity.userId, "provider", q.offset);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Get("admin/partners")
  @Header("Cache-Control", "no-store")
  partnerQueue(@Req() r: AuthenticatedRequest, @Query() q: DirectoryQueryDto) {
    return this.directory.queue(r.identity.userId, "partner", q.offset);
  }
  @Public()
  @Get("search")
  @Header("Cache-Control", "no-store")
  search(@Query() q: SearchDto) {
    return this.directory.search(q);
  }
  @Public()
  @Get("services/:id")
  @Header("Cache-Control", "no-store")
  serviceDetail(@Param("id", new ParseUUIDPipe()) id: string) {
    return this.directory.serviceDetail(id);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Get("admin/services/:id")
  @Header("Cache-Control", "no-store")
  privateService(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.directory.serviceDetail(id, r.identity.userId);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Post("admin/services")
  @Header("Cache-Control", "no-store")
  createService(@Req() r: AuthenticatedRequest, @Body() dto: ServiceDto) {
    return this.directory.saveService(r.identity.userId, dto);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Put("admin/services/:id")
  @Header("Cache-Control", "no-store")
  updateService(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateServiceDto,
  ) {
    return this.directory.saveService(r.identity.userId, dto, id, dto.version);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Get("admin/services")
  @Header("Cache-Control", "no-store")
  serviceQueue(@Req() r: AuthenticatedRequest, @Query() q: DirectoryQueryDto) {
    return this.directory.serviceQueue(r.identity.userId, q.offset);
  }
}
