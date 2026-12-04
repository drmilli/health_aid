import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  Equals,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from "class-validator";
import { Transform } from "class-transformer";
export class IntakeFormDto {
  @ApiProperty() @IsString() @Length(1, 100) specialty!: string;
  @ApiProperty() @IsString() @Length(1, 100) version!: string;
  @ApiProperty({ type: "array", items: { type: "object" } })
  @IsArray()
  fields!: unknown[];
}
export class JoinConsultationDto {
  @ApiProperty() @IsUUID() serviceId!: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() bookingId?: string;
  @ApiProperty() @IsUUID() requestKey!: string;
  @ApiProperty() @IsUUID() intakeFormId!: string;
  @ApiProperty({ type: Object }) @IsObject() answers!: Record<string, unknown>;
  @ApiProperty() @IsString() @Length(1, 100) consentVersion!: string;
  @ApiProperty({ enum: [true] }) @Equals(true) accepted!: boolean;
  @ApiProperty({ enum: ["video", "audio", "chat"] })
  @IsIn(["video", "audio", "chat"])
  mode!: "video" | "audio" | "chat";
}
export class ConsultationRevisionDto {
  @ApiProperty() @IsInt() @Min(1) version!: number;
}
export class ConsultationTransitionDto extends ConsultationRevisionDto {
  @ApiProperty({ enum: ["claim", "start", "complete", "cancel"] })
  @IsIn(["claim", "start", "complete", "cancel"])
  action!: "claim" | "start" | "complete" | "cancel";
}
export class PresenceDto {
  @ApiProperty({ enum: ["connected", "reconnecting", "disconnected"] })
  @IsIn(["connected", "reconnecting", "disconnected"])
  connection!: string;
  @ApiProperty({ enum: ["video", "audio", "chat"] })
  @IsIn(["video", "audio", "chat"])
  mode!: "video" | "audio" | "chat";
}
export class MessageDto {
  @ApiProperty() @IsUUID() clientMessageId!: string;
  @ApiProperty() @IsString() @Length(1, 4000) body!: string;
}
export class ClinicalDraftDto {
  @ApiProperty({
    enum: [
      "note",
      "summary",
      "care_plan",
      "follow_up",
      "prescription",
      "test_request",
      "referral",
    ],
  })
  @IsIn([
    "note",
    "summary",
    "care_plan",
    "follow_up",
    "prescription",
    "test_request",
    "referral",
  ])
  kind!: string;
  @ApiProperty({ type: Object }) @IsObject() content!: Record<string, unknown>;
}
export class ClinicalUpdateDto extends ClinicalDraftDto {
  @ApiProperty() @IsInt() @Min(1) version!: number;
}
export class ReviewClinicalDto extends ConsultationRevisionDto {
  @ApiProperty({ enum: [true] }) @Equals(true) reviewed!: boolean;
}
export class ScopeDto {
  @ApiProperty() @IsBoolean() enabled!: boolean;
  @ApiProperty() @IsString() @Length(1, 200) evidenceReference!: string;
}
export class FormularyDto extends ScopeDto {
  @ApiProperty({
    description:
      "Restricted/controlled medicines cannot be enabled in this phase",
  })
  @IsBoolean()
  restricted!: boolean;
  @ApiProperty() @IsString() @Length(1, 100) name!: string;
  @ApiProperty() @IsString() @Length(1, 100) strength!: string;
}
export class TelehealthPageDto {
  @ApiPropertyOptional({ default: 0 })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(1000000)
  offset = 0;
}

export class RoomTokenDto {
  @ApiProperty({ enum: ["video", "audio"] }) @IsIn(["video", "audio"]) mode!:
    "video" | "audio";
}
