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
import { PharmacyService } from "./pharmacy.service";
import {
  ProductDto,
  PharmacyOrderDto,
  PharmacistScopeDto,
  PharmacyReviewDto,
  PharmacyTransitionDto,
} from "./pharmacy.dto";
@Controller("pharmacy")
export class PharmacyController {
  constructor(private readonly service: PharmacyService) {}
  @Public() @Get("catalogue") catalogue(@Query() q: TelehealthPageDto) {
    return this.service.catalogue(q.offset);
  }
  @Post("orders")
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  create(@Req() r: AuthenticatedRequest, @Body() d: PharmacyOrderDto) {
    return this.service.create(r.identity, d);
  }
  @Get("orders")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["booking:manage:self"] })
  list(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.list(r.identity, q.offset);
  }
  @Get("orders/:id")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["booking:manage:self"] })
  read(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.read(r.identity, id);
  }
  @Post("orders/:id/transition")
  @Authorize({ permissions: ["booking:manage:self"] })
  transition(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: PharmacyTransitionDto,
  ) {
    return this.service.transition(r.identity, id, d);
  }
  @Post("admin/:organizationId/pharmacists")
  @Authorize({ permissions: ["admin:verification:manage"] })
  scope(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Body() d: PharmacistScopeDto,
  ) {
    return this.service.scope(r.identity.userId, org, d);
  }
}
@Controller("pharmacy/partners/:organizationId")
export class PharmacyPartnerController {
  constructor(private readonly service: PharmacyService) {}
  @Post("products")
  @Authorize({
    permissions: ["organization:manage"],
    organizationParam: "organizationId",
  })
  product(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Body() d: ProductDto,
  ) {
    return this.service.product(r.identity.userId, org, d);
  }
  @Put("products/:id")
  @Authorize({
    permissions: ["organization:manage"],
    organizationParam: "organizationId",
  })
  update(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: ProductDto,
  ) {
    return this.service.product(r.identity.userId, org, d, id);
  }
  @Get("orders")
  @Header("Cache-Control", "no-store")
  @Authorize({
    permissions: ["organization:read"],
    organizationParam: "organizationId",
  })
  list(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.list(r.identity, q.offset, org);
  }
  @Get("orders/:id")
  @Header("Cache-Control", "no-store")
  @Authorize({
    permissions: ["organization:read"],
    organizationParam: "organizationId",
  })
  read(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.read(r.identity, id, org);
  }
  @Post("orders/:id/review")
  @Authorize({
    permissions: ["organization:read"],
    organizationParam: "organizationId",
  })
  review(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: PharmacyReviewDto,
  ) {
    return this.service.review(r.identity, org, id, d);
  }
  @Post("orders/:id/transition")
  @Authorize({
    permissions: ["organization:read"],
    organizationParam: "organizationId",
  })
  transition(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) org: string,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: PharmacyTransitionDto,
  ) {
    return this.service.transition(r.identity, id, d, org);
  }
}
