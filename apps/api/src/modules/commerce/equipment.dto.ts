import {
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from "class-validator";
export class EquipmentProductDto {
  @IsString() @Length(1, 60) sku!: string;
  @IsString() @Length(1, 160) name!: string;
  @IsObject() specifications!: Record<string, unknown>;
  @IsString() @Length(3, 200) certificationReference!: string;
  @IsInt() @Min(0) @Max(120) warrantyMonths!: number;
  @IsString() @Length(5, 4000) usageGuide!: string;
  @IsString() @Length(5, 4000) returnsPolicy!: string;
  @IsInt() @Min(1) @Max(100000000) priceMinor!: number;
  @IsInt() @Min(0) @Max(100000000) rentalDailyMinor!: number;
  @IsInt() @Min(0) @Max(100000000) depositMinor!: number;
  @IsInt() @Min(0) @Max(1000000) stock!: number;
  @IsBoolean() installationAvailable!: boolean;
  @IsBoolean() active!: boolean;
  @IsOptional() @IsInt() @Min(1) version?: number;
}
export class EquipmentOrderDto {
  @IsUUID() productId!: string;
  @IsUUID() requestKey!: string;
  @IsInt() @Min(1) @Max(1000) quantity!: number;
  @IsIn(["purchase", "rental"]) mode!: string;
  @IsOptional() @IsInt() @Min(1) @Max(365) rentalDays?: number;
  @IsString() @Length(5, 1000) address!: string;
  @IsBoolean() installationRequested!: boolean;
}
export class EquipmentTransitionDto {
  @IsInt() @Min(1) version!: number;
  @IsIn([
    "cancel",
    "dispatch",
    "deliver",
    "install",
    "request_return",
    "receive_return",
  ])
  action!: string;
  @IsString() @Length(3, 200) evidenceReference!: string;
}

export class EquipmentReviewDto {
  @IsInt() @Min(1) version!: number;
  @IsBoolean() approved!: boolean;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
