import { Transform } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  Equals,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from "class-validator";
import { DirectoryQueryDto } from "./directory.dto";
export class ServiceDto {
  @ApiProperty() @IsUUID() providerId!: string;
  @ApiProperty() @IsUUID() organizationId!: string;
  @ApiProperty() @IsString() @Length(1, 160) name!: string;
  @ApiProperty() @IsString() @Length(1, 2000) description!: string;
  @ApiProperty() @IsString() @Length(0, 2000) preparation!: string;
  @ApiProperty({ enum: ["in_person", "telehealth"] })
  @IsIn(["in_person", "telehealth"])
  mode!: string;
  @ApiProperty({ enum: ["clinical", "wellness"] })
  @IsIn(["clinical", "wellness"])
  category!: string;
  @ApiProperty() @IsInt() @Min(0) @Max(2147483647) priceMinor!: number;
  @ApiProperty({ enum: ["NGN"] }) @Equals("NGN") currency!: string;
  @ApiProperty() @IsInt() @Min(5) @Max(480) durationMinutes!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(30) holdMinutes!: number;
  @ApiProperty()
  @IsInt()
  @Min(0)
  @Max(525600)
  cancellationNoticeMinutes!: number;
  @ApiProperty() @IsInt() @Min(0) @Max(525600) rescheduleNoticeMinutes!: number;
  @ApiProperty() @IsBoolean() active!: boolean;
}
export class UpdateServiceDto extends ServiceDto {
  @ApiProperty() @IsInt() @Min(1) version!: number;
}
export class SearchDto extends DirectoryQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 100) q?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 100)
  city?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 100)
  specialty?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 50)
  language?: string;
  @ApiPropertyOptional({ enum: ["clinical", "wellness"] })
  @IsOptional()
  @IsIn(["clinical", "wellness"])
  category?: string;
  @ApiPropertyOptional({ enum: ["in_person", "telehealth"] })
  @IsOptional()
  @IsIn(["in_person", "telehealth"])
  mode?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(2147483647)
  minPriceMinor?: number;
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(2147483647)
  maxPriceMinor?: number;
  @ApiPropertyOptional({ enum: ["true", "false"] })
  @IsOptional()
  @IsIn(["true", "false"])
  available?: "true" | "false";
  /** "rating" lists the best-rated services first; services without published reviews come last. */
  @ApiPropertyOptional({ enum: ["name", "rating"] })
  @IsOptional()
  @IsIn(["name", "rating"])
  sort?: "name" | "rating";
  @ApiPropertyOptional({ minimum: 1, maximum: 5 })
  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(5)
  minRating?: number;
}
