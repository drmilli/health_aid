import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
export class OfferingDto {
  @ApiProperty()
  @IsUUID()
  serviceId!: string;
  @IsIn([
    "laboratory",
    "imaging",
    "vaccination",
    "screening",
    "dental",
    "eye",
    "wellness",
  ])
  @ApiProperty()
  kind!: string;
  @ApiProperty()
  @IsIn(["centre", "home"])
  mode!: string;
  @ApiProperty()
  @IsString()
  @Length(1, 4000)
  instructions!: string;
  @ApiProperty()
  @IsBoolean()
  active!: boolean;
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number;
}
export class DiagnosticOrderDto {
  @ApiProperty()
  @IsUUID()
  bookingId!: string;
  @ApiProperty()
  @IsUUID()
  requestKey!: string;
  @ApiProperty()
  @IsDateString()
  consentExpiresAt!: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(5, 1000)
  address?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 100)
  area?: string;
}
export class ResultValueDto {
  @ApiProperty()
  @IsString()
  @Length(1, 80)
  code!: string;
  @ApiProperty()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  value!: number;
  @ApiProperty()
  @IsString()
  @Length(1, 60)
  unit!: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 200)
  referenceRange?: string;
}
export class ResultDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  version!: number;
  @ApiProperty()
  @IsString()
  @Length(1, 10000)
  report!: string;
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ResultValueDto)
  @ApiProperty({ type: [ResultValueDto] })
  values!: ResultValueDto[];
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsUUID(undefined, { each: true })
  @ApiPropertyOptional()
  fileIds?: string[];
  @ApiProperty()
  @IsBoolean()
  critical!: boolean;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(3, 200)
  escalationReference?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(3, 1000)
  correctionReason?: string;
}
export class CareVersionDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  version!: number;
}
export class CareConsentDto extends CareVersionDto {
  @ApiProperty()
  @IsBoolean()
  active!: boolean;
}
export class PreventiveRecordDto {
  @ApiProperty()
  @IsUUID()
  bookingId!: string;
  @ApiProperty()
  @IsString()
  @Length(1, 4000)
  notes!: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 150)
  vaccine?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 150)
  batch?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  dose?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dueAt?: string;
}

export class DiagnosticFileDto {
  @ApiProperty()
  @IsUUID()
  requestKey!: string;
  @ApiProperty()
  @IsIn(["request", "result"])
  purpose!: string;
  @ApiProperty()
  @IsString()
  @MaxLength(13981016)
  contentBase64!: string;
}
