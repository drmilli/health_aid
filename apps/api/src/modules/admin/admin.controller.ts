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
import { IsIn, IsString, Length } from "class-validator";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { AdminService } from "./admin.service";
class AccountStateDto {
  @IsIn(["active", "suspended"]) status!: "active" | "suspended";
  @IsString() @Length(3, 200) evidenceReference!: string;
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
}
