import {
  Body,
  Controller,
  Inject,
  Get,
  Header,
  HttpCode,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  RawBodyRequest,
} from "@nestjs/common";
import type { Request } from "express";
import { Authorize } from "../../common/decorators/authorize.decorator";
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { PaymentsRepository } from "./payments.repository";
import { RefundsDisputesRepository } from "./refunds-disputes.repository";
import {
  CheckoutDto,
  FinancePolicyDto,
  SettlementDto,
  RefundReviewDto,
  RefundSendDto,
  DisputeResolveDto,
} from "./payments.dto";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { ENVIRONMENT, type Environment } from "../../config/environment";
@Controller("payments")
export class PaymentsController {
  constructor(
    private readonly service: PaymentsRepository,
    @Inject(ENVIRONMENT) private readonly env: Environment,
  ) {}
  /** Which payment provider the apps should send patients to, and whether it's set up. */
  @Public()
  @Get("provider")
  @Header("Cache-Control", "no-store")
  provider() {
    const whop = this.env.WHOP_NGN_ENABLED === "true";
    return {
      provider: whop ? "whop" : "paystack",
      ready: whop
        ? Boolean(this.env.WHOP_API_KEY && this.env.WHOP_ACCOUNT_ID && this.env.WHOP_WEBHOOK_SECRET)
        : Boolean(this.env.PAYSTACK_SECRET_KEY),
    };
  }
  @Post("checkout")
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  checkout(@Req() r: AuthenticatedRequest, @Body() d: CheckoutDto) {
    return this.service.checkout(r.identity, d);
  }
  @Header("Cache-Control", "no-store")
  @Get(":id")
  @Authorize({ permissions: ["booking:manage:self"] })
  read(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.read(r.identity.userId, id);
  }
  @Post(":id/refunds")
  @Authorize({ permissions: ["booking:manage:self"] })
  refund(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.refund(r.identity.userId, id);
  }
  @Public() @Post("webhooks/:provider") @HttpCode(200) webhook(
    @Param(
      "provider",
      new ParseEnumPipe({ paystack: "paystack", whop: "whop" }),
    )
    provider: "paystack" | "whop",
    @Req() r: RawBodyRequest<Request>,
  ) {
    return this.service.webhook(provider, r.rawBody!, r.headers);
  }
}
@Controller("admin/finance")
@Authorize({ permissions: ["admin:finance:manage"] })
export class FinanceController {
  constructor(
    private readonly service: PaymentsRepository,
    private readonly cases: RefundsDisputesRepository,
  ) {}
  @Post("policies") policy(
    @Req() r: AuthenticatedRequest,
    @Body() d: FinancePolicyDto,
  ) {
    return this.service.policy(r.identity.userId, d);
  }
  @Post("payments/:id/reconcile") reconcile(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.reconcile(r.identity.userId, id);
  }
  @Get("settlements") @Header("Cache-Control", "no-store") settlements(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.settlements(r.identity.userId, q.offset);
  }
  @Post("settlements/:id") settlement(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: SettlementDto,
  ) {
    return this.service.settlement(r.identity.userId, id, d);
  }
  @Get("refunds") @Header("Cache-Control", "no-store") refunds(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.cases.refunds(r.identity.userId, q.offset);
  }
  @Post("refunds/:id/send") @Header("Cache-Control", "no-store") send(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: RefundSendDto,
  ) {
    return this.cases.send(r.identity.userId, id, d.version);
  }
  @Post("refunds/:id/check") @Header("Cache-Control", "no-store") check(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.cases.check(r.identity.userId, id);
  }
  @Get("disputes") @Header("Cache-Control", "no-store") disputes(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.cases.disputes(r.identity.userId, q.offset);
  }
  @Post("disputes/:id/resolve") @Header("Cache-Control", "no-store") resolve(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: DisputeResolveDto,
  ) {
    return this.cases.resolve(r.identity.userId, id, d);
  }
  @Get("flagged") @Header("Cache-Control", "no-store") flagged(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.cases.flagged(r.identity.userId, q.offset);
  }
  @Post("refunds/:id/review") refund(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: RefundReviewDto,
  ) {
    return this.service.reviewRefund(r.identity.userId, id, d);
  }
}

@Controller("organizations/:organizationId/settlements")
@Authorize({
  permissions: ["organization:manage"],
  organizationParam: "organizationId",
})
export class PartnerSettlementsController {
  constructor(private readonly service: PaymentsRepository) {}
  @Get() @Header("Cache-Control", "no-store") list(
    @Req() r: AuthenticatedRequest,
    @Param("organizationId", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.partnerSettlements(r.identity.userId, id, q.offset);
  }
}
