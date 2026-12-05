import {
  Equals,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from "class-validator";
export class ReviewDto {
  @IsOptional() @IsUUID() bookingId?: string;
  @IsOptional() @IsUUID() equipmentOrderId?: string;
  @IsInt() @Min(1) @Max(5) rating!: number;
  @IsString() @Length(1, 2000) body!: string;
  @Equals(true) publicConsent!: true;
}
export class ModerateReviewDto {
  @IsInt() @Min(1) version!: number;
  @IsIn(["published", "rejected"]) state!: string;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
export class CompleteServiceDto {
  @IsString() @Length(3, 200) evidenceReference!: string;
}
export class ReviewVersionDto {
  @IsInt() @Min(1) version!: number;
}
