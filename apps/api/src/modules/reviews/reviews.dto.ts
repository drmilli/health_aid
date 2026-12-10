import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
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
  @ApiPropertyOptional({ type: "string", format: "uuid" })
  @IsOptional()
  @IsUUID()
  bookingId?: string;
  @ApiPropertyOptional({ type: "string", format: "uuid" })
  @IsOptional()
  @IsUUID()
  equipmentOrderId?: string;
  @ApiProperty({ type: "integer", minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;
  @ApiProperty({ type: "string", minLength: 1, maxLength: 2000 })
  @IsString()
  @Length(1, 2000)
  body!: string;
  @ApiProperty({ type: "boolean", enum: [true] })
  @Equals(true)
  publicConsent!: true;
}
export class ModerateReviewDto {
  @ApiProperty({ type: "integer", minimum: 1 })
  @IsInt()
  @Min(1)
  version!: number;
  @ApiProperty({ type: "string", enum: ["published", "rejected"] })
  @IsIn(["published", "rejected"])
  state!: string;
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class CompleteServiceDto {
  @ApiProperty({ type: "string", minLength: 3, maxLength: 200 })
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class ReviewVersionDto {
  @ApiProperty({ type: "integer", minimum: 1 })
  @IsInt()
  @Min(1)
  version!: number;
}
