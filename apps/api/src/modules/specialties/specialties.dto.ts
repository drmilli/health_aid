import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from "class-validator";
export class SpecialtyDto {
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
  @ApiProperty({ type: "string", enum: ["clinical", "wellness"] })
  @IsIn(["clinical", "wellness"])
  category!: string;
  @ApiProperty({
    type: "array",
    items: { type: "string", enum: ["video", "audio", "chat", "in_person"] },
    minItems: 1,
    maxItems: 4,
    uniqueItems: true,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @ArrayUnique()
  @IsIn(["video", "audio", "chat", "in_person"], { each: true })
  formats!: string[];
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  sensitive!: boolean;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 2000 })
  @IsString()
  @Length(5, 2000)
  scopeDescription!: string;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 2000 })
  @IsString()
  @Length(5, 2000)
  referralInstructions!: string;
  @ApiProperty({ type: "string", minLength: 5, maxLength: 2000 })
  @IsString()
  @Length(5, 2000)
  emergencyInstructions!: string;
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  enabled!: boolean;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class SpecialtyCredentialDto {
  @ApiProperty({ type: "string", format: "uuid" })
  @IsUUID()
  providerUserId!: string;
  @ApiProperty({ type: "boolean" })
  @IsBoolean()
  enabled!: boolean;
  @ApiProperty({ type: "string", format: "date-time" })
  @IsDateString()
  expiresAt!: string;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class SpecialtyBindDto {
  @ApiProperty({ type: "string", format: "uuid" })
  @IsUUID()
  serviceId!: string;
  @ApiPropertyOptional({ type: "string", format: "uuid" })
  @IsOptional()
  @IsUUID()
  intakeFormId?: string;
}
