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
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { DirectoryQueryDto } from "../directory/dto/directory.dto";
import { BookingsService } from "./bookings.service";
import {
  SlotDto,
  HoldDto,
  BookingRevisionDto,
  RescheduleDto,
} from "./dto/booking.dto";
@ApiTags("bookings")
@ApiBearerAuth()
@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Post("admin/slots")
  @Header("Cache-Control", "no-store")
  createSlot(@Req() r: AuthenticatedRequest, @Body() dto: SlotDto) {
    return this.bookings.createSlot(r.identity.userId, dto);
  }
  @Authorize({ permissions: ["admin:verification:manage"] })
  @Delete("admin/slots/:id")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  disableSlot(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.bookings.disableSlot(r.identity.userId, id);
  }
  @Public()
  @Get("availability/:serviceId")
  @Header("Cache-Control", "no-store")
  availability(
    @Param("serviceId", new ParseUUIDPipe()) id: string,
    @Query() q: DirectoryQueryDto,
  ) {
    return this.bookings.availability(id, q.offset);
  }
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  @Post("holds")
  @Header("Cache-Control", "no-store")
  hold(@Req() r: AuthenticatedRequest, @Body() dto: HoldDto) {
    return this.bookings.hold(r.identity.userId, dto);
  }
  @Authorize({ permissions: ["booking:manage:self"] })
  @Get("me")
  @Header("Cache-Control", "no-store")
  list(@Req() r: AuthenticatedRequest, @Query() q: DirectoryQueryDto) {
    return this.bookings.read(r.identity.userId, undefined, q.offset);
  }
  @Authorize({ permissions: ["booking:manage:self"] })
  @Get("me/:id")
  @Header("Cache-Control", "no-store")
  read(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.bookings.read(r.identity.userId, id);
  }
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  @Post("me/:id/confirm")
  @Header("Cache-Control", "no-store")
  confirm(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: BookingRevisionDto,
  ) {
    return this.bookings.change(r.identity.userId, id, dto.version, "confirm");
  }
  @Authorize({ permissions: ["booking:manage:self"] })
  @Post("me/:id/cancel")
  @Header("Cache-Control", "no-store")
  cancel(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: BookingRevisionDto,
  ) {
    return this.bookings.change(r.identity.userId, id, dto.version, "cancel");
  }
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  @Post("me/:id/reschedule")
  @Header("Cache-Control", "no-store")
  reschedule(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() dto: RescheduleDto,
  ) {
    return this.bookings.change(
      r.identity.userId,
      id,
      dto.version,
      "reschedule",
      dto.slotId,
    );
  }
}
