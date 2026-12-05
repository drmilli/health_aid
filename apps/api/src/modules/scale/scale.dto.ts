import {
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
} from "class-validator";
export class FamilyInviteDto {
  @IsUUID() caregiverUserId!: string;
  @IsString() @Length(1, 100) label!: string;
  @IsDateString() expiresAt!: string;
}
export class ScaleVersionDto {
  @IsInt() @Min(1) version!: number;
}
export class BusinessDto {
  @IsString() @Length(2, 200) legalName!: string;
  @IsString() @Length(3, 200) registrationReference!: string;
  @IsString() @Length(5, 1000) billingAddress!: string;
}
export class BusinessReviewDto extends ScaleVersionDto {
  @IsIn(["verified", "suspended"]) state!: string;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
export class PlanDto {
  @IsOptional() @IsUUID() id?: string;
  @IsOptional() @IsInt() @Min(1) version?: number;
  @IsString() @Length(2, 100) name!: string;
  @IsString() @Length(5, 2000) description!: string;
  @IsInt() @Min(1) @Max(366) durationDays!: number;
  @IsBoolean() active!: boolean;
}
export class MembershipDto {
  @IsUUID() userId!: string;
  @IsUUID() planId!: string;
  @IsUUID() requestKey!: string;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
