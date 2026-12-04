import { Transform } from "class-transformer";
import { IsEmail, IsString, Matches, MaxLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
export class RequestOtpDto {
  @ApiProperty({ example: "patient@example.com" })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;
}
export class VerifyOtpDto extends RequestOtpDto {
  @ApiProperty({ example: "123456", pattern: "^\\d{6}$" })
  @IsString()
  @Matches(/^\d{6}$/)
  code!: string;
}
