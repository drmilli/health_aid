import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { OpenSlotsDto, ScheduleRangeDto } from "./dto/booking.dto";
import { ProviderScheduleRepository } from "./provider-schedule.repository";

/** The signed-in clinician's own schedule. Needs a staff session with a passkey. */
@ApiTags("bookings")
@ApiBearerAuth()
@Controller("bookings/provider")
@Authorize({ permissions: ["provider:manage:self"] })
export class ProviderScheduleController {
  constructor(private readonly schedule: ProviderScheduleRepository) {}
  @Get("schedule")
  @Header("Cache-Control", "no-store")
  read(@Req() r: AuthenticatedRequest, @Query() q: ScheduleRangeDto) {
    return this.schedule.schedule(r.identity, q.from, q.to);
  }
  @Post("slots")
  @Header("Cache-Control", "no-store")
  open(@Req() r: AuthenticatedRequest, @Body() d: OpenSlotsDto) {
    return this.schedule.open(r.identity, d.serviceId, d.startsAt);
  }
  @Post("slots/close")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  close(@Req() r: AuthenticatedRequest, @Body() d: ScheduleRangeDto) {
    return this.schedule.close(r.identity, d.from, d.to);
  }
  @Delete("slots/:id")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  remove(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.schedule.remove(r.identity, id);
  }
}
