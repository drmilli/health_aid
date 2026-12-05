import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from "class-validator";
export class WalletPolicyDto {
  @ApiProperty()
  @IsBoolean()
  enabled!: boolean;
  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(2000000000)
  maxBalanceMinor!: number;
  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(2000000000)
  maxTransactionMinor!: number;
  @ApiProperty()
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class TopupDto {
  @ApiProperty()
  @IsUUID()
  requestKey!: string;
  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(2000000000)
  amountMinor!: number;
}
export class WalletSpendDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() equipmentOrderId?: string;
  @ApiProperty()
  @IsUUID()
  requestKey!: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  bookingId?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  pharmacyOrderId?: string;
}
export class PromotionDto extends TopupDto {
  @ApiProperty()
  @IsUUID()
  userId!: string;
  @ApiProperty()
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
export class FreezeDto {
  @ApiProperty()
  @IsBoolean()
  frozen!: boolean;
  @ApiProperty()
  @IsString()
  @Length(3, 200)
  evidenceReference!: string;
}
