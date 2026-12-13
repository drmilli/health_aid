import { Body, Controller, Get, Header, Param, ParseUUIDPipe, Post, Query, Req } from "@nestjs/common";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { HygieneAdminListDto, HygieneAdminUpdateDto, HygieneCancelDto, HygieneRequestDto } from "./hygiene.dto";
import { HygieneService } from "./hygiene.service";

/** Fumigation and hygiene service requests: patients ask, staff quote and schedule. */
@Controller("hygiene")
export class HygieneController {
  constructor(private readonly service: HygieneService) {}

  @Post("requests")
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  create(@Req() r: AuthenticatedRequest, @Body() d: HygieneRequestDto) {
    return this.service.create(r.identity.userId, d);
  }

  @Get("requests")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["booking:manage:self"] })
  list(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.list(r.identity.userId, q.offset);
  }

  @Post("requests/:id/cancel")
  @Authorize({ permissions: ["booking:manage:self"] })
  cancel(@Req() r: AuthenticatedRequest, @Param("id", new ParseUUIDPipe()) id: string, @Body() d: HygieneCancelDto) {
    return this.service.cancel(r.identity.userId, id, d.version);
  }

  @Post("requests/:id/pay")
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  pay(@Req() r: AuthenticatedRequest, @Param("id", new ParseUUIDPipe()) id: string, @Body() d: HygieneCancelDto) {
    return this.service.pay(r.identity.userId, id, d.version);
  }

  @Get("admin/requests")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["admin:operations:manage"] })
  adminList(@Req() r: AuthenticatedRequest, @Query() q: HygieneAdminListDto) {
    return this.service.adminList(r.identity.userId, q.state, q.offset);
  }

  @Post("admin/requests/:id")
  @Authorize({ permissions: ["admin:operations:manage"] })
  adminUpdate(@Req() r: AuthenticatedRequest, @Param("id", new ParseUUIDPipe()) id: string, @Body() d: HygieneAdminUpdateDto) {
    return this.service.adminUpdate(r.identity.userId, id, d);
  }
}
