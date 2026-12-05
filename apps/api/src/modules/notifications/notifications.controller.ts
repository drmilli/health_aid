import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
} from "@nestjs/common";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { NotificationsService } from "./notifications.service";
import {
  NotificationPreferencesDto,
  PushSubscriptionDto,
} from "./notifications.dto";
@Controller("notifications")
@Authorize({ permissions: ["access:read:self"] })
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}
  @Get() @Header("Cache-Control", "no-store") inbox(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.inbox(r.identity.userId, q.offset);
  }
  @Post(":id/read") read(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.read(r.identity.userId, id);
  }
  @Get("preferences") @Header("Cache-Control", "no-store") preferences(
    @Req() r: AuthenticatedRequest,
  ) {
    return this.service.preferences(r.identity.userId);
  }
  @Put("preferences") save(
    @Req() r: AuthenticatedRequest,
    @Body() d: NotificationPreferencesDto,
  ) {
    return this.service.preferences(r.identity.userId, d);
  }
  @Post("push-subscriptions") subscribe(
    @Req() r: AuthenticatedRequest,
    @Body() d: PushSubscriptionDto,
  ) {
    return this.service.subscribe(r.identity.userId, d);
  }
  @Delete("push-subscriptions/:id") unsubscribe(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.unsubscribe(r.identity.userId, id);
  }
  @Post("admin/failures/:id/retry")
  @Authorize({ permissions: ["admin:operations:manage"] })
  retry(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.retry(r.identity.userId, id);
  }
  @Get("admin/failures")
  @Authorize({ permissions: ["admin:operations:manage"] })
  failures(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.failures(r.identity.userId, q.offset);
  }
}
