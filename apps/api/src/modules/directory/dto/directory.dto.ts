import { Transform } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  Equals,
  IsArray,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;
export class RevisionDto {
  @ApiProperty({ minimum: 1 }) @IsInt() @Min(1) version!: number;
}
export class ProviderDto {
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(1, 160)
  displayName!: string;
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(1, 2000)
  biography!: string;
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  specialty!: string;
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsString({ each: true })
  @Length(1, 50, { each: true })
  languages!: string[];
  @ApiProperty({ enum: ["employed", "independent"] })
  @IsIn(["employed", "independent"])
  employmentType!: string;
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  licenceNumber!: string;
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(1, 150)
  licensingBody!: string;
  @ApiProperty({ enum: ["NG"] }) @Equals("NG") jurisdiction!: string;
  @ApiProperty({ example: "2027-12-31" })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  licenceExpiresOn!: string;
}
export class CreateProviderDto extends ProviderDto {
  @ApiProperty() @IsUUID() userId!: string;
}
export class UpdateProviderDto extends ProviderDto {
  @ApiProperty({ minimum: 1 }) @IsInt() @Min(1) version!: number;
}
export class PartnerDto {
  @ApiProperty() @Transform(trim) @IsString() @Length(1, 160) name!: string;
  @ApiProperty({
    enum: [
      "hospital",
      "clinic",
      "laboratory",
      "imaging",
      "pharmacy",
      "equipment_vendor",
      "logistics",
    ],
  })
  @IsIn([
    "hospital",
    "clinic",
    "laboratory",
    "imaging",
    "pharmacy",
    "equipment_vendor",
    "logistics",
  ])
  category!: string;
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(1, 2000)
  description!: string;
  @ApiProperty() @Transform(trim) @IsString() @Length(1, 250) address!: string;
  @ApiProperty() @Transform(trim) @IsString() @Length(1, 100) city!: string;
  @ApiProperty() @Transform(trim) @IsString() @Length(1, 100) state!: string;
  @ApiProperty({ enum: ["NG"] }) @Equals("NG") countryCode!: string;
  @ApiProperty() @IsEmail() @Length(3, 254) contactEmail!: string;
  @ApiProperty() @Matches(/^\+[1-9]\d{7,14}$/) contactPhone!: string;
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  registrationNumber!: string;
}
export class UpdatePartnerDto extends PartnerDto {
  @ApiProperty({ minimum: 1 }) @IsInt() @Min(1) version!: number;
}
export class ReviewDto extends RevisionDto {
  @ApiProperty({ enum: ["verified", "rejected", "suspended"] })
  @IsIn(["verified", "rejected", "suspended"])
  decision!: "verified" | "rejected" | "suspended";
  @ApiProperty({
    description:
      "Internal reference to the independently checked verification/review case; never a public document URL.",
  })
  @Transform(trim)
  @IsString()
  @Length(1, 200)
  evidenceReference!: string;
  @ApiProperty({ enum: [true] }) @Equals(true) evidenceChecked!: boolean;
  @ApiPropertyOptional({
    description:
      "Required for approval; ISO timestamp, bounded by provider licence expiry.",
  })
  @IsOptional()
  @IsDateString({ strict: true })
  verificationExpiresAt?: string;
}
export class DirectoryQueryDto {
  @ApiPropertyOptional({ default: 0 })
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(1000000)
  offset = 0;
}
export class MemberDto {
  @ApiProperty({ enum: ["facility_admin", "provider", "vendor"] })
  @IsIn(["facility_admin", "provider", "vendor"])
  role!: "facility_admin" | "provider" | "vendor";
}
