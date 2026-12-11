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
import { WalletService } from "./wallet.service";
import {
  WalletPolicyDto,
  TopupDto,
  WalletSpendDto,
  PromotionDto,
  FreezeDto,
} from "./wallet.dto";
@Controller("wallet")
@Authorize({ permissions: ["booking:manage:self"] })
export class WalletController {
  constructor(private readonly service: WalletService) {}
  @Get() @Header("Cache-Control", "no-store") read(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.read(r.identity.userId, q.offset);
  }
  @Post("topups") topup(@Req() r: AuthenticatedRequest, @Body() d: TopupDto) {
    return this.service.topup(r.identity, d);
  }
  @Get("topups/:id") @Header("Cache-Control", "no-store") topupRead(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.topupRead(r.identity.userId, id);
  }
  @Post("topups/:id/reconcile") reconcile(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.reconcile(r.identity.userId, id);
  }
  @Post("purchases") spend(
    @Req() r: AuthenticatedRequest,
    @Body() d: WalletSpendDto,
  ) {
    return this.service.spend(r.identity, d);
  }
  @Post("refunds/:paymentId") refund(
    @Req() r: AuthenticatedRequest,
    @Param("paymentId", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.refund(r.identity.userId, id);
  }
}
@Controller("admin/wallet")
@Authorize({ permissions: ["admin:finance:manage"] })
export class WalletAdminController {
  constructor(private readonly service: WalletService) {}
  @Get("review") @Header("Cache-Control", "no-store") review(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.reviewQueue(r.identity.userId, q.offset);
  }
  @Get("policies/current") @Header("Cache-Control", "no-store") current(
    @Req() r: AuthenticatedRequest,
  ) {
    return this.service.currentPolicy(r.identity.userId);
  }
  @Post("policies") policy(
    @Req() r: AuthenticatedRequest,
    @Body() d: WalletPolicyDto,
  ) {
    return this.service.policy(r.identity.userId, d);
  }
  @Post("promotions") promote(
    @Req() r: AuthenticatedRequest,
    @Body() d: PromotionDto,
  ) {
    return this.service.promote(r.identity.userId, d);
  }
  @Post("promotions/:id/approve") approve(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.approve(r.identity.userId, id);
  }
  @Put("accounts/:id/freeze") freeze(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: FreezeDto,
  ) {
    return this.service.freeze(r.identity.userId, id, d);
  }
}
