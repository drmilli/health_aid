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
  @IsOptional() @IsUUID() id?: string;
  @IsOptional() @IsInt() @Min(1) version?: number;
  @IsString() @Length(2, 100) name!: string;
  @IsIn(["clinical", "wellness"]) category!: string;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @ArrayUnique()
  @IsIn(["video", "audio", "chat", "in_person"], { each: true })
  formats!: string[];
  @IsBoolean() sensitive!: boolean;
  @IsString() @Length(5, 2000) scopeDescription!: string;
  @IsString() @Length(5, 2000) referralInstructions!: string;
  @IsString() @Length(5, 2000) emergencyInstructions!: string;
  @IsBoolean() enabled!: boolean;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
export class SpecialtyCredentialDto {
  @IsUUID() providerUserId!: string;
  @IsBoolean() enabled!: boolean;
  @IsDateString() expiresAt!: string;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
export class SpecialtyBindDto {
  @IsUUID() serviceId!: string;
  @IsOptional() @IsUUID() intakeFormId?: string;
}
