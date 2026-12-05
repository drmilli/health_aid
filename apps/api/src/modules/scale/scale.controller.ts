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
import { Authorize } from "../../common/decorators/authorize.decorator";
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { ScaleService } from "./scale.service";
import {
  FamilyInviteDto,
  ScaleVersionDto,
  BusinessDto,
  BusinessReviewDto,
  PlanDto,
  MembershipDto,
} from "./scale.dto";
@Controller("scale")
export class ScaleController {
  constructor(private readonly service: ScaleService) {}
  @Post("family")
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  invite(@Req() r: AuthenticatedRequest, @Body() d: FamilyInviteDto) {
    return this.service.invite(r.identity.userId, d);
  }
  @Get("family")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  family(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.family(r.identity.userId, q.offset);
  }
  @Post("family/:id/accept")
  @Authorize({ permissions: ["access:read:self"] })
  accept(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: ScaleVersionDto,
  ) {
    return this.service.familyAction(r.identity.userId, id, d.version, true);
  }
  @Post("family/:id/revoke")
  @Authorize({ permissions: ["access:read:self"] })
  revoke(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: ScaleVersionDto,
  ) {
    return this.service.familyAction(r.identity.userId, id, d.version, false);
  }
  @Get("family/:id/appointments")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  appointments(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.appointments(r.identity.userId, id, q.offset);
  }
  @Post("businesses")
  @Authorize({ permissions: ["access:read:self"] })
  business(@Req() r: AuthenticatedRequest, @Body() d: BusinessDto) {
    return this.service.business(r.identity.userId, d);
  }
  @Get("businesses")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  businesses(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.businesses(r.identity.userId, q.offset);
  }
  @Get("businesses/:id/statement")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  statement(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.statement(r.identity.userId, id, q.offset);
  }
  @Public() @Get("plans") plans(@Query() q: TelehealthPageDto) {
    return this.service.plans(q.offset);
  }
  @Get("memberships")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  memberships(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.memberships(r.identity.userId, q.offset);
  }
  @Post("memberships/:id/cancel")
  @Authorize({ permissions: ["access:read:self"] })
  cancel(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.cancel(r.identity.userId, id);
  }
  @Get("admin/businesses")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["admin:verification:manage"] })
  queue(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.businesses(r.identity.userId, q.offset, true);
  }
  @Post("admin/businesses/:id/review")
  @Authorize({ permissions: ["admin:verification:manage"] })
  review(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: BusinessReviewDto,
  ) {
    return this.service.businessReview(r.identity.userId, id, d);
  }
  @Put("admin/plans")
  @Authorize({ permissions: ["admin:finance:manage"] })
  plan(@Req() r: AuthenticatedRequest, @Body() d: PlanDto) {
    return this.service.plan(r.identity.userId, d);
  }
  @Post("admin/memberships")
  @Authorize({ permissions: ["admin:finance:manage"] })
  grant(@Req() r: AuthenticatedRequest, @Body() d: MembershipDto) {
    return this.service.grant(r.identity.userId, d);
  }
  @Get("admin/analytics")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["admin:operations:manage"] })
  analytics(@Req() r: AuthenticatedRequest) {
    return this.service.analytics(r.identity.userId);
  }
}
