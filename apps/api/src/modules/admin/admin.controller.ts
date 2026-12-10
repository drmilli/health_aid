import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Header,
} from "@nestjs/common";
import { IsBoolean, IsEmail, IsIn, IsString, Length } from "class-validator";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { AdminService } from "./admin.service";
class AccountStateDto {
  @IsIn(["active", "suspended"]) status!: "active" | "suspended";
  @IsString() @Length(3, 200) evidenceReference!: string;
}
class SetupCodeDto {
  @IsBoolean() replace!: boolean;
  @IsString() @Length(3, 200) evidenceReference!: string;
}
class FindUserDto {
  @IsEmail() @Length(3, 320) email!: string;
}
@Controller("admin/operations")
@Authorize({ permissions: ["admin:operations:manage"] })
export class AdminController {
  constructor(private readonly service: AdminService) {}
  @Get("users") @Header("Cache-Control", "no-store") users(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.users(r.identity.userId, q.offset);
  }
  @Post("users/:id/status")
  @Authorize({ permissions: ["admin:users:manage"] })
  status(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: AccountStateDto,
  ) {
    return this.service.status(
      r.identity.userId,
      id,
      d.status,
      d.evidenceReference,
    );
  }
  @Get("audit") @Header("Cache-Control", "no-store") audit(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.auditLog(r.identity.userId, q.offset);
  }
  @Get("users/find") @Header("Cache-Control", "no-store") find(
    @Req() r: AuthenticatedRequest,
    @Query() q: FindUserDto,
  ) {
    return this.service.findUser(r.identity.userId, q.email);
  }
  @Get("staff") @Header("Cache-Control", "no-store") staff(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.staff(r.identity.userId, q.offset);
  }
  @Post("staff/:id/setup-code")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["admin:users:manage"] })
  setupCode(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: SetupCodeDto,
  ) {
    return this.service.setupCode(
      r.identity.userId,
      id,
      d.replace,
      d.evidenceReference,
    );
  }
}
