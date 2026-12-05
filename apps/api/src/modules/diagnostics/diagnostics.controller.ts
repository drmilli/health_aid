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
  StreamableFile,
} from "@nestjs/common";
import { Authorize } from "../../common/decorators/authorize.decorator";
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { DiagnosticsService } from "./diagnostics.service";
import {
  OfferingDto,
  DiagnosticOrderDto,
  ResultDto,
  CareVersionDto,
  CareConsentDto,
  PreventiveRecordDto,
  DiagnosticFileDto,
} from "./care.dto";
@Controller("diagnostics")
export class DiagnosticsController {
  constructor(private readonly service: DiagnosticsService) {}
  @Public() @Get("catalogue") catalogue(@Query() q: TelehealthPageDto) {
    return this.service.catalogue(false, q.offset);
  }
  @Put("admin/offerings")
  @Authorize({ permissions: ["admin:operations:manage"] })
  offering(@Req() r: AuthenticatedRequest, @Body() d: OfferingDto) {
    return this.service.offering(r.identity.userId, d);
  }
  @Post("orders")
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  create(@Req() r: AuthenticatedRequest, @Body() d: DiagnosticOrderDto) {
    return this.service.create(r.identity, d);
  }
  @Get("orders")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["booking:manage:self"] })
  list(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.list(r.identity, q.offset);
  }
  @Get("trends")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["booking:manage:self"] })
  trends(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.trends(r.identity, q.offset);
  }
  @Get("assigned")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["clinical:read:treating"] })
  assigned(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.assigned(r.identity, q.offset);
  }
  @Get("orders/:id")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["consultation:access"] })
  read(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.read(r.identity, id);
  }
  @Put("orders/:id/consent")
  @Authorize({ permissions: ["booking:manage:self"] })
  consent(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: CareConsentDto,
  ) {
    return this.service.consent(r.identity, id, d);
  }
  @Post("orders/:id/files")
  @Authorize({ permissions: ["consultation:access"] })
  upload(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: DiagnosticFileDto,
  ) {
    return this.service.upload(r.identity, id, d);
  }
  @Get("orders/:id/files/:fileId")
  @Header("Cache-Control", "no-store")
  @Header("X-Content-Type-Options", "nosniff")
  @Authorize({ permissions: ["consultation:access"] })
  async download(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("fileId", new ParseUUIDPipe()) fileId: string,
  ) {
    const f = await this.service.download(r.identity, id, fileId);
    return new StreamableFile(f.content, {
      type: f.type,
      disposition: 'attachment; filename="diagnostic-record"',
    });
  }
  @Post("orders/:id/receive")
  @Authorize({ permissions: ["clinical:write:treating"] })
  receive(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: CareVersionDto,
  ) {
    return this.service.receive(r.identity, id, d.version);
  }
  @Post("orders/:id/results")
  @Authorize({ permissions: ["clinical:write:treating"] })
  draft(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: ResultDto,
  ) {
    return this.service.draft(r.identity, id, d);
  }
  @Post("orders/:id/results/:resultId/release")
  @Authorize({ permissions: ["clinical:write:treating"] })
  release(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("resultId", new ParseUUIDPipe()) resultId: string,
    @Body() d: CareVersionDto,
  ) {
    return this.service.release(r.identity, id, resultId, d.version);
  }
}
@Controller("preventive")
export class PreventiveController {
  constructor(private readonly service: DiagnosticsService) {}
  @Public() @Get("catalogue") catalogue(@Query() q: TelehealthPageDto) {
    return this.service.catalogue(true, q.offset);
  }
  @Public() @Get("wellness") wellness(@Query() q: TelehealthPageDto) {
    return this.service.catalogue(true, q.offset, true);
  }
  @Post("records")
  @Authorize({ permissions: ["clinical:write:treating"] })
  record(@Req() r: AuthenticatedRequest, @Body() d: PreventiveRecordDto) {
    return this.service.preventiveRecord(r.identity, d);
  }
  @Get("records")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["booking:manage:self"] })
  records(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.preventiveRecords(r.identity, q.offset);
  }
}
