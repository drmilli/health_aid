import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { BookingsModule } from "../bookings/bookings.module";
import { PaymentsRepository } from "./payments.repository";
import {
  PaymentsController,
  FinanceController,
  PartnerSettlementsController,
} from "./payments.controller";
import {
  PAYMENT_GATEWAY,
  HttpPaymentGateway,
} from "../../integrations/payments/payment.gateway";
@Module({
  imports: [DatabaseModule, BookingsModule],
  controllers: [
    PaymentsController,
    FinanceController,
    PartnerSettlementsController,
  ],
  providers: [
    PaymentsRepository,
    { provide: PAYMENT_GATEWAY, useClass: HttpPaymentGateway },
  ],
  exports: [PaymentsRepository],
})
export class PaymentsModule {}
