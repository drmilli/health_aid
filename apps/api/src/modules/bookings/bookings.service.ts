import type { PoolClient } from "pg";
import { ConflictException, Injectable } from "@nestjs/common";
import { BookingsRepository } from "./bookings.repository";
import { SlotDto, HoldDto } from "./dto/booking.dto";
@Injectable()
export class BookingsService {
  careContext(c: PoolClient, id: string) {
    return this.repository.careContext(c, id);
  }
  publishNotifications() {
    return this.repository.publishNotifications();
  }

  constructor(private readonly repository: BookingsRepository) {}
  paymentOffer(c: PoolClient, actor: string, id: string) {
    return this.repository.paymentOffer(c, actor, id);
  }
  confirmPayment(
    c: PoolClient,
    actor: string,
    id: string,
    amount: number,
    currency: string,
  ) {
    return this.repository.confirmPayment(c, actor, id, amount, currency);
  }
  settlementEligible(c: PoolClient, id: string) {
    return this.repository.settlementEligible(c, id);
  }
  createSlot(actor: string, dto: SlotDto) {
    return this.repository.createSlot(actor, dto);
  }
  disableSlot(actor: string, id: string) {
    return this.repository.disableSlot(actor, id);
  }
  availability(serviceId: string, offset: number) {
    return this.repository.availability(serviceId, offset);
  }
  hold(actor: string, dto: HoldDto) {
    return this.repository.hold(actor, dto);
  }
  read(actor: string, id?: string, offset = 0) {
    return this.repository.read(actor, id, offset);
  }
  async change(
    actor: string,
    id: string,
    version: number,
    action: "confirm" | "cancel" | "reschedule",
    targetId?: string,
  ) {
    const result = await this.repository.change(
      actor,
      id,
      version,
      action,
      targetId,
    );
    if (!result) throw new ConflictException();
    return result;
  }
}
