import { RoomTokenDto } from "./dto/telehealth.dto";
import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthService } from "./telehealth.service";
import {
  IntakeFormDto,
  JoinConsultationDto,
  ConsultationTransitionDto,
  PresenceDto,
  MessageDto,
  TelehealthPageDto,
} from "./dto/telehealth.dto";
@ApiTags("telehealth")
@ApiBearerAuth()
@Controller("telehealth")
export class TelehealthController {
  constructor(private readonly service: TelehealthService) {}
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Post("intake-forms")
  @Header("Cache-Control", "no-store")
  createForm(@Req() r: AuthenticatedRequest, @Body() dto: IntakeFormDto) {
    return this.service.createForm(r.identity.userId, dto);
  }
  @Authorize({ permissions: ["consultation:access"] })
  @Get("intake-forms/:serviceId")
  @Header("Cache-Control", "no-store")
  forms(@Param("serviceId", new ParseUUIDPipe()) id: string) {
    return this.service.forms(id);
  }
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  @Post("consultations")
  @Header("Cache-Control", "no-store")
  join(@Req() r: AuthenticatedRequest, @Body() dto: JoinConsultationDto) {
    return this.service.join(r.identity, dto);
  }
  @Authorize({ permissions: ["booking:manage:self"] })
  @Get("me")
  @Header("Cache-Control", "no-store")
  mine(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.mine(r.identity, q.offset);
  }
  @Authorize({ permissions: ["provider:manage:self"] })
  @Get("queue")
  @Header("Cache-Control", "no-store")
  queue(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.queue(r.identity, q.offset);
  }
  @Authorize({ permissions: ["consultation:access"] })
  @Get("consultations/:id")
  @Header("Cache-Control", "no-store")
  read(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.read(r.identity, id);
  }
  @Authorize({ permissions: ["consultation:access"] })
  @Post("consultations/:id/transition")
  @Header("Cache-Control", "no-store")
  transition(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: ConsultationTransitionDto,
  ) {
    return this.service.transition(r.identity, id, dto.version, dto.action);
  }
  @Authorize({ permissions: ["consultation:access"] })
  @Post("consultations/:id/presence")
  @Header("Cache-Control", "no-store")
  presence(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: PresenceDto,
  ) {
    return this.service.presence(r.identity, id, dto);
  }
  @Authorize({ permissions: ["consultation:access"] })
  @Post("consultations/:id/messages")
  @Header("Cache-Control", "no-store")
  message(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: MessageDto,
  ) {
    return this.service.message(r.identity, id, dto);
  }
  @Authorize({ permissions: ["consultation:access"] })
  @Get("consultations/:id/messages")
  @Header("Cache-Control", "no-store")
  messages(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.messages(r.identity, id, q.offset);
  }
  @Authorize({ permissions: ["consultation:access"] })
  @Post("consultations/:id/room-token")
  @Header("Cache-Control", "no-store")
  lease(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: RoomTokenDto,
  ) {
    return this.service.lease(r.identity, id, dto.mode);
  }
}
