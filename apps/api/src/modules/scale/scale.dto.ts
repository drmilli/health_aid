import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
} from "class-validator";
export class FamilyInviteDto {
  @ApiPropertyOptional({ type: "string", format: "uuid" })
  @IsOptional()
  @IsUUID()
  caregiverUserId?: string;
  /** Simpler for patients: the email the family member signs in with. One of the two is required. */
  @ApiPropertyOptional({ type: "string", format: "email" })
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  caregiverEmail?: string;
  @ApiProperty({ type: "string", minLength: 1, maxLength: 100 })
  @IsString()
  @Length(1, 100)
  label!: string;
  @ApiProperty({ type: "string", format: "date-time" })
  @IsDateString()
  expiresAt!: string;
}
export class ScaleVersionDto {
  @ApiProperty({ type: "integer", minimum: 1 })
  @IsInt()
  @Min(1)
  version!: number;
}
export class BusinessDto {
  @ApiProperty({ type: "string", minLength: 2, maxLength: 200 })
  @IsString()
  @Length(2, 200)
  legalName!: string;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  registrationReference!: string;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 1000 })
  @IsString()
  @Length(5, 1000)
  billingAddress!: string;
}
export class BusinessReviewDto extends ScaleVersionDto {
  @ApiProperty({ type: "string", enum: ["verified", "suspended"] })
  @IsIn(["verified", "suspended"])
  state!: string;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class PlanDto {
  @ApiPropertyOptional({ type: "string", format: "uuid" })
  @IsOptional()
  @IsUUID()
  id?: string;
  @ApiPropertyOptional({ type: "integer", minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number;
  @ApiProperty({ type: "string", minLength: 2, maxLength: 100 })
  @IsString()
  @Length(2, 100)
  name!: string;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 2000 })
  @IsString()
  @Length(5, 2000)
  description!: string;
  @ApiProperty({ type: "integer", minimum: 1, maximum: 366 })
  @IsInt()
  @Min(1)
  @Max(366)
  durationDays!: number;
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  active!: boolean;
}
export class MembershipDto {
  @ApiProperty({ type: "string", format: "uuid" })
  @IsUUID()
  userId!: string;
  @ApiProperty({ type: "string", format: "uuid" })
  @IsUUID()
  planId!: string;
  @ApiProperty({ type: "string", format: "uuid" })
  @IsUUID()
  requestKey!: string;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
