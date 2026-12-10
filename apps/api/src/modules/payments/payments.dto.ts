import {
  IsOptional,
  IsIn,
  IsInt,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from "class-validator";
export class CheckoutDto {
  @IsOptional() @IsUUID() equipmentOrderId?: string;
  @IsOptional() @IsUUID() bookingId?: string;
  @IsOptional() @IsUUID() pharmacyOrderId?: string;
  @IsUUID() idempotencyKey!: string;
  @IsIn(["paystack", "whop"]) provider!: "paystack" | "whop";
}
export class FinancePolicyDto {
  @IsInt() @Min(0) @Max(10000) commissionBps!: number;
  @IsInt() @Min(0) @Max(365) settlementDelayDays!: number;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
export class SettlementDto {
  @IsInt() @Min(1) version!: number;
  @IsIn(["approve", "block", "reconcile"]) action!:
    "approve" | "block" | "reconcile";
  @IsString() @Length(3, 200) evidenceReference!: string;
  @IsString() @Length(3, 150) externalReference!: string;
}
export class RefundReviewDto {
  @IsIn(["approved", "rejected", "completed"]) status!:
    "approved" | "rejected" | "completed";
  @IsString() @Length(3, 200) evidenceReference!: string;
  @IsString() @Length(3, 150) externalReference!: string;
}
export class RefundSendDto {
  @IsInt() @Min(1) version!: number;
}
export class DisputeResolveDto {
  @IsInt() @Min(1) version!: number;
  @IsIn(["won", "lost"]) outcome!: "won" | "lost";
  @IsString() @Length(3, 200) evidenceReference!: string;
}
