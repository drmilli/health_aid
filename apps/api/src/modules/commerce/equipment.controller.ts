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
import { EquipmentService } from "./equipment.service";
import {
  EquipmentProductDto,
  EquipmentOrderDto,
  EquipmentTransitionDto,
  EquipmentReviewDto,
} from "./equipment.dto";
@Controller("equipment")
export class EquipmentController {
  constructor(private readonly service: EquipmentService) {}
  @Public() @Get("catalogue") catalogue(@Query() q: TelehealthPageDto) {
    return this.service.catalogue(q.offset);
  }
  @Post("admin/products/:id/review")
  @Authorize({ permissions: ["admin:verification:manage"] })
  review(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: EquipmentReviewDto,
  ) {
    return this.service.review(r.identity.userId, id, d);
  }
  @Post("orders")
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  create(@Req() r: AuthenticatedRequest, @Body() d: EquipmentOrderDto) {
    return this.service.create(r.identity.userId, d);
  }
  @Get("orders")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["booking:manage:self"] })
  list(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.list(r.identity.userId, q.offset);
  }
  @Get("orders/:id")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["booking:manage:self"] })
  read(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.read(r.identity.userId, id);
  }
  @Post("orders/:id/transition")
  @Authorize({ permissions: ["booking:manage:self"] })
  transition(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: EquipmentTransitionDto,
  ) {
    return this.service.transition(r.identity.userId, id, d);
  }
}
@Controller("equipment/partners/:organizationId")
@Authorize({
  permissions: ["organization:inventory:manage"],
  organizationParam: "organizationId",
})
export class EquipmentPartnerController {
  constructor(private readonly service: EquipmentService) {}
  @Post("products") product(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Body() d: EquipmentProductDto,
  ) {
    return this.service.product(r.identity.userId, org, d);
  }
  @Put("products/:id") update(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: EquipmentProductDto,
  ) {
    return this.service.product(r.identity.userId, org, d, id);
  }
  @Get("orders") @Header("Cache-Control", "no-store") list(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.list(r.identity.userId, q.offset, org);
  }
  @Get("orders/:id") @Header("Cache-Control", "no-store") read(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.read(r.identity.userId, id, org);
  }
  @Post("orders/:id/transition") transition(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: EquipmentTransitionDto,
  ) {
    return this.service.transition(r.identity.userId, id, d, org);
  }
}
