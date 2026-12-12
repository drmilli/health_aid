import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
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
export const EQUIPMENT_CATEGORIES = [
  "mobility",
  "monitoring",
  "respiratory",
  "beds_furniture",
  "consumables",
  "hygiene_supplies",
  "mother_baby",
  "other",
];
export class EquipmentProductDto {
  @ApiProperty({ type: "string", minLength: 1, maxLength: 60 })
  @IsString()
  @Length(1, 60)
  sku!: string;
  @ApiProperty({ type: "string", minLength: 1, maxLength: 160 })
  @IsString()
  @Length(1, 160)
  name!: string;
  @ApiProperty({ type: "object", additionalProperties: true })
  @IsObject()
  specifications!: Record<string, unknown>;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  certificationReference!: string;
  @ApiProperty({ type: "integer", minimum: 0, maximum: 120 })
  @IsInt()
  @Min(0)
  @Max(120)
  warrantyMonths!: number;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 4000 })
  @IsString()
  @Length(5, 4000)
  usageGuide!: string;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 4000 })
  @IsString()
  @Length(5, 4000)
  returnsPolicy!: string;
  @ApiProperty({ type: "integer", minimum: 1, maximum: 100000000 })
  @IsInt()
  @Min(1)
  @Max(100000000)
  priceMinor!: number;
  @ApiProperty({ type: "integer", minimum: 0, maximum: 100000000 })
  @IsInt()
  @Min(0)
  @Max(100000000)
  rentalDailyMinor!: number;
  @ApiProperty({ type: "integer", minimum: 0, maximum: 100000000 })
  @IsInt()
  @Min(0)
  @Max(100000000)
  depositMinor!: number;
  @ApiProperty({ type: "integer", minimum: 0, maximum: 1000000 })
  @IsInt()
  @Min(0)
  @Max(1000000)
  stock!: number;
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  installationAvailable!: boolean;
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  active!: boolean;
  @ApiPropertyOptional({ type: "integer", minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number;
  @ApiPropertyOptional({ type: "string", enum: EQUIPMENT_CATEGORIES })
  @IsOptional()
  @IsIn(EQUIPMENT_CATEGORIES)
  category?: string;
}
export class EquipmentOrderDto {
  @ApiProperty({ type: "string", format: "uuid" })
  @IsUUID()
  productId!: string;
  @ApiProperty({ type: "string", format: "uuid" })
  @IsUUID()
  requestKey!: string;
  @ApiProperty({ type: "integer", minimum: 1, maximum: 1000 })
  @IsInt()
  @Min(1)
  @Max(1000)
  quantity!: number;
  @ApiProperty({ type: "string", enum: ["purchase", "rental"] })
  @IsIn(["purchase", "rental"])
  mode!: string;
  @ApiPropertyOptional({ type: "integer", minimum: 1, maximum: 365 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  rentalDays?: number;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 1000 })
  @IsString()
  @Length(5, 1000)
  address!: string;
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  installationRequested!: boolean;
}
export class EquipmentTransitionDto {
  @ApiProperty({ type: "integer", minimum: 1 })
  @IsInt()
  @Min(1)
  version!: number;
  @ApiProperty({
    type: "string",
    enum: [
      "cancel",
      "dispatch",
      "deliver",
      "install",
      "request_return",
      "receive_return",
    ],
  })
  @IsIn([
    "cancel",
    "dispatch",
    "deliver",
    "install",
    "request_return",
    "receive_return",
  ])
  action!: string;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}

export class EquipmentReviewDto {
  @ApiProperty({ type: "integer", minimum: 1 })
  @IsInt()
  @Min(1)
  version!: number;
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  approved!: boolean;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
