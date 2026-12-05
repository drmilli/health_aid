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
export class OperatorDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  id?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  version?: number;
  @ApiProperty()
  @IsString()
  @Length(1, 150)
  name!: string;
  @ApiProperty()
  @IsIn(["internal", "partner"])
  kind!: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  organizationId?: string;
  @ApiProperty()
  @IsUUID()
  ownerUserId!: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsString({ each: true })
  @Length(1, 100, { each: true })
  @ApiProperty()
  areas!: string[];
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(2)
  @ArrayUnique()
  @IsIn(["delivery", "collection"], { each: true })
  @ApiProperty()
  services!: string[];
  @ApiProperty()
  @IsBoolean()
  enabled!: boolean;
  @ApiProperty()
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class LogisticsStaffDto {
  @ApiProperty()
  @IsUUID()
  userId!: string;
  @ApiProperty()
  @IsBoolean()
  clinical!: boolean;
  @ApiProperty()
  @IsBoolean()
  enabled!: boolean;
  @ApiProperty()
  @IsDateString()
  expiresAt!: string;
  @ApiProperty()
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class LogisticsRequestDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  pharmacyOrderId?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  diagnosticOrderId?: string;
  @ApiProperty()
  @IsString()
  @Length(1, 100)
  area!: string;
}
export class AssignDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  version!: number;
  @ApiProperty()
  @IsUUID()
  operatorId!: string;
  @ApiProperty()
  @IsUUID()
  userId!: string;
  @ApiProperty()
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class LogisticsTransitionDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  version!: number;
  @ApiProperty()
  @IsIn(["accept", "collect", "complete", "fail", "cancel"])
  action!: string;
  @ApiProperty()
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
