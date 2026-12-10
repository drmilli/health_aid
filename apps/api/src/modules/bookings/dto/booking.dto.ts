import { ApiProperty } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsUUID,
  Matches,
  Min,
} from "class-validator";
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
const isoWithOffset = /T.*(?:Z|[+-]\d{2}:\d{2})$/;
export class OpenSlotsDto {
  @ApiProperty() @IsUUID() serviceId!: string;
  @ApiProperty({
    type: [String],
    description: "1-200 start times, ISO with Z or an explicit UTC offset",
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @IsDateString({ strict: true }, { each: true })
  @Matches(isoWithOffset, { each: true })
  startsAt!: string[];
}
export class ScheduleRangeDto {
  @ApiProperty()
  @IsDateString({ strict: true })
  @Matches(isoWithOffset)
  from!: string;
  @ApiProperty()
  @IsDateString({ strict: true })
  @Matches(isoWithOffset)
  to!: string;
}
