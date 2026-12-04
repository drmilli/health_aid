import { Transform } from "class-transformer";
import {
  Equals,
  IsInt,
  Min,
  ValidateIf,
  IsArray,
  ArrayMaxSize,
  ArrayUnique,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;
export class CompleteProfileDto {
  @ApiProperty() @Transform(trim) @IsString() @Length(1, 80) firstName!: string;
  @ApiProperty() @Transform(trim) @IsString() @Length(1, 80) lastName!: string;
  @ApiProperty({ example: "+2348012345678" })
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/)
  phoneNumber!: string;
  @ApiPropertyOptional({ example: "1990-01-01" })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  dateOfBirth?: string;
  @ApiPropertyOptional({
    enum: ["female", "male", "other", "prefer_not_to_say"],
  })
  @IsOptional()
  @IsIn(["female", "male", "other", "prefer_not_to_say"])
  gender?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  city?: string;
  @ApiProperty({
    description:
      "Version of the approved data-processing consent displayed to the patient",
  })
  @IsString()
  @Length(1, 100)
  consentVersion!: string;
  @ApiProperty({ enum: [true] }) @Equals(true) dataProcessingConsent!: boolean;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  emergencyContactName?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Matches(/^\+[1-9]\d{7,14}$/)
  emergencyContactPhone?: string;
}

/** Undefined leaves a value unchanged; nullable demographics can be cleared. */
export class UpdateProfileDto {
  @ApiProperty({ minimum: 1 }) @IsInt() @Min(1) version!: number;
  @ApiPropertyOptional()
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  firstName?: string;
  @ApiPropertyOptional()
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  lastName?: string;
  @ApiPropertyOptional()
  @ValidateIf((_, value) => value !== undefined)
  @Matches(/^\+[1-9]\d{7,14}$/)
  phoneNumber?: string;
  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  dateOfBirth?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsIn(["female", "male", "other", "prefer_not_to_say"])
  gender?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  city?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  emergencyContactName?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @Matches(/^\+[1-9]\d{7,14}$/)
  emergencyContactPhone?: string | null;
  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsString({ each: true })
  @Length(1, 200, { each: true })
  allergies?: string[];
  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(50)
  @ArrayUnique()
  @IsString({ each: true })
  @Length(1, 200, { each: true })
  chronicConditions?: string[];
}
export class ConsentDto {
  @ApiProperty() @IsString() @Length(1, 100) consentVersion!: string;
  @ApiProperty({ enum: [true] }) @Equals(true) accepted!: boolean;
}
export class PrivacyRequestDto {
  @ApiProperty({ enum: ["export", "deletion"] })
  @IsIn(["export", "deletion"])
  type!: "export" | "deletion";
}
export class HistoryQueryDto {
  @ApiPropertyOptional({ default: 0 })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  offset: number = 0;
}
