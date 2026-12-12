import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Length, Matches, Max, Min } from "class-validator";

export const HYGIENE_SERVICES = ["fumigation", "pest_control", "disinfection", "deep_cleaning", "medical_waste", "water_tank"];
export const HYGIENE_PROPERTIES = ["home", "office", "clinic", "school", "warehouse", "other"];
export const HYGIENE_WINDOWS = ["morning", "afternoon", "evening", "any"];
export const HYGIENE_STATES = ["submitted", "quoted", "scheduled", "completed", "cancelled"];

export class HygieneRequestDto {
  @ApiProperty({ type: "string", format: "uuid" }) @IsUUID() requestKey!: string;
  @ApiProperty({ type: "string", enum: HYGIENE_SERVICES }) @IsIn(HYGIENE_SERVICES) service!: string;
  @ApiProperty({ type: "string", enum: HYGIENE_PROPERTIES }) @IsIn(HYGIENE_PROPERTIES) property!: string;
  @ApiProperty({ type: "integer", minimum: 1, maximum: 500 }) @IsInt() @Min(1) @Max(500) rooms!: number;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 500 }) @IsString() @Length(5, 500) address!: string;
  @ApiProperty({ type: "string", minLength: 2, maxLength: 80 }) @IsString() @Length(2, 80) city!: string;
  @ApiProperty({ type: "string", example: "2027-01-15" }) @Matches(/^\d{4}-\d{2}-\d{2}$/) preferredDate!: string;
  @ApiProperty({ type: "string", enum: HYGIENE_WINDOWS }) @IsIn(HYGIENE_WINDOWS) timeWindow!: string;
  @ApiPropertyOptional({ type: "string", maxLength: 1000 }) @IsOptional() @IsString() @Length(0, 1000) notes?: string;
}

export class HygieneCancelDto {
  @ApiProperty({ type: "integer", minimum: 1 }) @IsInt() @Min(1) version!: number;
}

export class HygieneAdminUpdateDto {
  @ApiProperty({ type: "integer", minimum: 1 }) @IsInt() @Min(1) version!: number;
  @ApiProperty({ type: "string", enum: ["quote", "schedule", "complete", "cancel"] }) @IsIn(["quote", "schedule", "complete", "cancel"]) action!: string;
  @ApiPropertyOptional({ type: "integer", minimum: 100, maximum: 100000000 }) @IsOptional() @IsInt() @Min(100) @Max(100000000) quoteMinor?: number;
  @ApiPropertyOptional({ type: "string", format: "date-time" }) @IsOptional() @IsISO8601({ strict: true }) scheduledFor?: string;
  @ApiPropertyOptional({ type: "string", maxLength: 1000 }) @IsOptional() @IsString() @Length(0, 1000) note?: string;
}

export class HygieneAdminListDto {
  @ApiPropertyOptional({ type: "string", enum: HYGIENE_STATES }) @IsOptional() @IsIn(HYGIENE_STATES) state?: string;
  @ApiPropertyOptional({ type: "integer", minimum: 0, maximum: 10000, default: 0 }) @Transform(({ value }) => Number(value ?? 0)) @IsInt() @Min(0) @Max(10000) offset = 0;
}
