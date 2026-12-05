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
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { LogisticsService } from "./logistics.service";
import {
  OperatorDto,
  LogisticsStaffDto,
  LogisticsRequestDto,
  AssignDto,
  LogisticsTransitionDto,
} from "./logistics.dto";
@Controller("logistics")
export class LogisticsController {
  constructor(private readonly service: LogisticsService) {}
  @Post("requests")
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  request(@Req() r: AuthenticatedRequest, @Body() d: LogisticsRequestDto) {
    return this.service.request(r.identity, d);
  }
  @Get("tasks")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  list(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.list(r.identity, q.offset);
  }
  @Get("tasks/:id")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  read(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.read(r.identity, id);
  }
  @Post("tasks/:id/transition")
  @Authorize({ permissions: ["access:read:self"] })
  transition(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: LogisticsTransitionDto,
  ) {
    return this.service.transition(r.identity, id, d);
  }
}
@Controller("admin/logistics")
@Authorize({ permissions: ["admin:operations:manage"] })
export class LogisticsAdminController {
  constructor(private readonly service: LogisticsService) {}
  @Get("operators") @Header("Cache-Control", "no-store") operators(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.operators(r.identity.userId, q.offset);
  }
  @Put("operators") operator(
    @Req() r: AuthenticatedRequest,
    @Body() d: OperatorDto,
  ) {
    return this.service.operator(r.identity.userId, d);
  }
  @Put("operators/:id/staff") staff(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: LogisticsStaffDto,
  ) {
    return this.service.staff(r.identity.userId, id, d);
  }
  @Get("tasks") @Header("Cache-Control", "no-store") list(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.list(r.identity, q.offset, true);
  }
  @Post("tasks/:id/assign") assign(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: AssignDto,
  ) {
    return this.service.assign(r.identity.userId, id, d);
  }
}
