import { Injectable } from "@nestjs/common";
import type { PoolClient } from "pg";
import { PaymentsRepository } from "./payments.repository";
@Injectable()
export class PaymentsService {
  constructor(private readonly repository: PaymentsRepository) {}
  walletPurchase(
    c: PoolClient,
    actor: string,
    key: string,
    booking?: string,
    pharmacy?: string,
    equipment?: string,
  ) {
    return this.repository.walletPurchase(
      c,
      actor,
      key,
      booking,
      pharmacy,
      equipment,
    );
  }
  walletRefund(c: PoolClient, actor: string, id: string) {
    return this.repository.walletRefund(c, actor, id);
  }
}
