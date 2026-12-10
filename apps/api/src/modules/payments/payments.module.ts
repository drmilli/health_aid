import { EquipmentModule } from "../commerce/equipment.module";
import { PaymentsService } from "./payments.service";
import { PharmacyModule } from "../pharmacy/pharmacy.module";
import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../database/database.module";
import { BookingsModule } from "../bookings/bookings.module";
import { PaymentsRepository } from "./payments.repository";
import { RefundsDisputesRepository } from "./refunds-disputes.repository";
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
  imports: [DatabaseModule, BookingsModule, PharmacyModule, EquipmentModule],
  controllers: [
    PaymentsController,
    FinanceController,
    PartnerSettlementsController,
  ],
  providers: [
    PaymentsRepository,
    RefundsDisputesRepository,
    PaymentsService,
    { provide: PAYMENT_GATEWAY, useClass: HttpPaymentGateway },
  ],
  exports: [PaymentsRepository, PaymentsService, PAYMENT_GATEWAY],
})
export class PaymentsModule {}
