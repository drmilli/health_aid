import { ApiProperty } from "@nestjs/swagger";
import { IsDateString, IsInt, IsUUID, Matches, Min } from "class-validator";
export class SlotDto {
  @ApiProperty() @IsUUID() serviceId!: string;
  @ApiProperty({ description: "ISO timestamp with Z or explicit UTC offset" })
  @IsDateString({ strict: true })
  @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  startsAt!: string;
}
export class HoldDto {
  @ApiProperty() @IsUUID() slotId!: string;
  @ApiProperty({ description: "Stable UUID for retrying this hold request" })
  @IsUUID()
  idempotencyKey!: string;
}
export class BookingRevisionDto {
  @ApiProperty() @IsInt() @Min(1) version!: number;
}
export class RescheduleDto extends BookingRevisionDto {
  @ApiProperty() @IsUUID() slotId!: string;
}
