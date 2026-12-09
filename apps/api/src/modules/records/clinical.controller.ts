import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { ClinicalService } from "./clinical.service";
import {
  ClinicalDraftDto,
  ClinicalUpdateDto,
  ReviewClinicalDto,
  ScopeDto,
  FormularyDto,
  TelehealthPageDto,
} from "../telehealth/dto/telehealth.dto";
@ApiTags("clinical")
@ApiBearerAuth()
@Controller("clinical")
export class ClinicalController {
  constructor(private readonly service: ClinicalService) {}
  @Authorize({ permissions: ["consultation:access"] })
  @Get("consultations/:id/artifacts")
  @Header("Cache-Control", "no-store")
  list(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.list(r.identity, id, q.offset);
  }
  @Authorize({ permissions: ["clinical:write:treating"] })
  @Get("prescribing/me")
  @Header("Cache-Control", "no-store")
  prescribing(@Req() r: AuthenticatedRequest) {
    return this.service.prescribing(r.identity);
  }
  @Authorize({ permissions: ["clinical:write:treating"] })
  @Post("consultations/:id/artifacts")
  @Header("Cache-Control", "no-store")
  draft(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ClinicalDraftDto,
  ) {
    return this.service.draft(r.identity, id, dto);
  }
  @Authorize({ permissions: ["clinical:write:treating"] })
  @Put("consultations/:id/artifacts/:artifactId")
  @Header("Cache-Control", "no-store")
  update(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("artifactId", new ParseUUIDPipe()) artifactId: string,
    @Body() dto: ClinicalUpdateDto,
  ) {
    return this.service.draft(r.identity, id, dto, artifactId, dto.version);
  }
  @Authorize({ permissions: ["clinical:write:treating"] })
  @Post("consultations/:id/artifacts/:artifactId/review")
  @Header("Cache-Control", "no-store")
  review(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("artifactId", new ParseUUIDPipe()) artifactId: string,
    @Body() dto: ReviewClinicalDto,
  ) {
    return this.service.review(r.identity, id, artifactId, dto.version);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Get("prescribing-scopes/:providerId")
  @Header("Cache-Control", "no-store")
  scopeFor(
    @Req() r: AuthenticatedRequest,
    @Param("providerId", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.scopeFor(r.identity.userId, id);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Get("formulary")
  @Header("Cache-Control", "no-store")
  formularyList(@Req() r: AuthenticatedRequest) {
    return this.service.formularyList(r.identity.userId);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Put("prescribing-scopes/:providerId")
  @Header("Cache-Control", "no-store")
  scope(
    @Req() r: AuthenticatedRequest,
    @Param("providerId", new ParseUUIDPipe()) id: string,
    @Body() dto: ScopeDto,
  ) {
    return this.service.scope(r.identity.userId, id, dto);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Put("formulary/:code")
  @Header("Cache-Control", "no-store")
  formulary(
    @Req() r: AuthenticatedRequest,
    @Param("code") code: string,
    @Body() dto: FormularyDto,
  ) {
    return this.service.formulary(r.identity.userId, code, dto);
  }
}
