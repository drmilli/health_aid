import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { Authorize } from "../../common/decorators/authorize.decorator";
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { ReviewsService } from "./reviews.service";
import {
  ReviewDto,
  ModerateReviewDto,
  CompleteServiceDto,
  ReviewVersionDto,
} from "./reviews.dto";
@Controller("reviews")
export class ReviewsController {
  constructor(private readonly service: ReviewsService) {}
  @Public() @Get("services/:id") services(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.published("service", id, q.offset);
  }
  @Public() @Get("products/:id") products(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.published("product", id, q.offset);
  }
  @Post()
  @Authorize({ permissions: ["booking:manage:self"], requireOnboarding: true })
  create(@Req() r: AuthenticatedRequest, @Body() d: ReviewDto) {
    return this.service.create(r.identity.userId, d);
  }
  @Get("mine")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["booking:manage:self"] })
  mine(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.mine(r.identity.userId, q.offset);
  }
  @Post(":id/withdraw")
  @Authorize({ permissions: ["booking:manage:self"] })
  withdraw(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: ReviewVersionDto,
  ) {
    return this.service.withdraw(r.identity.userId, id, d.version);
  }
  @Post("bookings/:id/complete")
  @Authorize({ permissions: ["clinical:write:treating"] })
  complete(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: CompleteServiceDto,
  ) {
    return this.service.complete(r.identity.userId, id, d.evidenceReference);
  }
  @Get("admin/queue")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["admin:operations:manage"] })
  queue(@Req() r: AuthenticatedRequest, @Query() q: TelehealthPageDto) {
    return this.service.queue(r.identity.userId, q.offset);
  }
  @Post("admin/:id/moderate")
  @Authorize({ permissions: ["admin:operations:manage"] })
  moderate(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: ModerateReviewDto,
  ) {
    return this.service.moderate(r.identity.userId, id, d);
  }
}
