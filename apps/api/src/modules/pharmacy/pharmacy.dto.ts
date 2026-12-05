import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  Equals,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
export class ProductDto {
  @IsString() @Length(1, 60) sku!: string;
  @IsString() @Length(1, 160) name!: string;
  @IsString() @Length(1, 100) strength!: string;
  @IsBoolean() prescriptionRequired!: boolean;
  @IsBoolean() restricted!: boolean;
  @IsBoolean() coldChain!: boolean;
  @IsInt() @Min(1) @Max(100000000) priceMinor!: number;
  @IsInt() @Min(0) @Max(1000000) stock!: number;
  @IsBoolean() active!: boolean;
  @IsOptional() @IsInt() @Min(1) version?: number;
}
export class PharmacyLineDto {
  @IsUUID() productId!: string;
  @IsInt() @Min(1) @Max(100) quantity!: number;
}
export class PharmacyOrderDto {
  @IsUUID() organizationId!: string;
  @IsUUID() requestKey!: string;
  @IsIn(["pickup", "delivery"]) mode!: "pickup" | "delivery";
  @IsOptional() @IsString() @Length(1, 1000) address?: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => PharmacyLineDto)
  items!: PharmacyLineDto[];
  @IsOptional() @IsUUID() prescriptionConsultationId?: string;
  @IsOptional() @IsUUID() prescriptionArtifactId?: string;
}
export class PharmacistScopeDto {
  @IsUUID() userId!: string;
  @IsBoolean() enabled!: boolean;
  @IsString() @Length(3, 200) licenceReference!: string;
  @IsDateString() expiresAt!: string;
}
export class PharmacyReviewDto {
  @IsInt() @Min(1) version!: number;
  @IsIn(["verify", "reject"]) action!: "verify" | "reject";
  @IsString() @Length(3, 200) evidenceReference!: string;
  @Equals(true) allergyCheckCompleted!: true;
  @Equals(true) interactionCheckCompleted!: true;
  @Equals(true) prescriptionValidityChecked!: true;
}
export class PharmacyTransitionDto {
  @IsInt() @Min(1) version!: number;
  @IsIn(["cancel", "ready", "dispatch", "complete"]) action!:
    "cancel" | "ready" | "dispatch" | "complete";
  @IsString() @Length(3, 200) evidenceReference!: string;
}
