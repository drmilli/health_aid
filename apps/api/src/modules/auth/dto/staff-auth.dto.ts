import { ApiProperty } from "@nestjs/swagger";
import { IsObject, IsString, Matches } from "class-validator";

const ticket = /^[A-Za-z0-9_-]{43}$/;

export class StaffTicketDto {
  @ApiProperty({
    description:
      "From verify-otp; good for one passkey step within 10 minutes.",
  })
  @IsString()
  @Matches(ticket)
  ticket!: string;
}

export class StaffRegisterOptionsDto extends StaffTicketDto {
  @ApiProperty({
    example: "ABCD-EFGH-JKLM",
    description: "One-time setup code issued by an operator.",
  })
  @IsString()
  @Matches(/^[A-Za-z0-9-]{12,20}$/)
  setupCode!: string;
}

export class StaffPasskeyResponseDto extends StaffTicketDto {
  @ApiProperty({ description: "The browser's WebAuthn response (JSON form)." })
  @IsObject()
  response!: Record<string, unknown>;
}
