import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  Req,
} from "@nestjs/common";
import { Authorize } from "../../common/decorators/authorize.decorator";
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { SpecialtiesService, specialtyTemplates } from "./specialties.service";
import {
  SpecialtyDto,
  SpecialtyCredentialDto,
  SpecialtyBindDto,
} from "./specialties.dto";
@Controller("specialties")
export class SpecialtiesController {
  constructor(private readonly service: SpecialtiesService) {}
  @Public() @Get() list(@Query() q: TelehealthPageDto) {
    return this.service.list(q.offset);
  }
  @Get("admin/templates")
  @Authorize({ permissions: ["admin:verification:manage"] })
  templates() {
    return { items: specialtyTemplates };
  }
  @Put("admin") @Authorize({ permissions: ["admin:verification:manage"] }) save(
    @Req() r: AuthenticatedRequest,
    @Body() d: SpecialtyDto,
  ) {
    return this.service.save(r.identity.userId, d);
  }
  @Put("admin/:id/credentials")
  @Authorize({ permissions: ["admin:verification:manage"] })
  credential(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: SpecialtyCredentialDto,
  ) {
    return this.service.credential(r.identity.userId, id, d);
  }
  @Put("admin/:id/services")
  @Authorize({ permissions: ["admin:verification:manage"] })
  bind(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: SpecialtyBindDto,
  ) {
    return this.service.bind(r.identity.userId, id, d);
  }
}
