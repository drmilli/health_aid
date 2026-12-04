import {
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  Min,
} from "class-validator";
export class SafetyProtocolDto {
  @IsString() @Length(2, 100) specialty!: string;
  @IsString() @Length(1, 60) version!: string;
  @IsArray() questions!: unknown[];
  @IsString() @Length(1, 10000) instructions!: string;
  @IsArray() emergencyContacts!: unknown[];
  @IsString() @Length(3, 200) evidenceReference!: string;
}
export class SafetyAssessmentDto {
  @IsUUID() protocolId!: string;
  @IsObject() answers!: Record<string, unknown>;
  @IsIn(["routine", "urgent", "crisis"]) risk!: "routine" | "urgent" | "crisis";
}
export class ResolveSafetyDto {
  @IsInt() @Min(1) version!: number;
  @IsString() @Length(1, 10000) resolution!: string;
}
export class FileUploadDto {
  @IsUUID() idempotencyKey!: string;
  @IsString() @MaxLength(13981016) contentBase64!: string;
}
