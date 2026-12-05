import {
  Body,
  Controller,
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
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { TelehealthPageDto } from "../telehealth/dto/telehealth.dto";
import { SupportService } from "./support.service";
import {
  TicketDto,
  SupportMessageDto,
  TicketActionDto,
  ArticleDto,
} from "./support.dto";
@Controller("support")
@Authorize({ permissions: ["access:read:self"] })
export class SupportController {
  constructor(private readonly service: SupportService) {}
  @Get("tickets") @Header("Cache-Control", "no-store") list(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.list(r.identity, q.offset, false);
  }
  @Get("tickets/:id/messages") @Header("Cache-Control", "no-store") messages(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.messages(r.identity, id, q.offset, false);
  }
  @Post("tickets/:id/messages") message(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: SupportMessageDto,
  ) {
    return this.service.message(r.identity, id, d, false);
  }
  @Post("tickets/:id/actions") action(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: TicketActionDto,
  ) {
    return this.service.action(r.identity, id, d, false);
  }
  @Post("tickets") create(
    @Req() r: AuthenticatedRequest,
    @Body() d: TicketDto,
  ) {
    return this.service.create(r.identity, d);
  }
}
@Controller("admin/support")
@Authorize({ permissions: ["admin:operations:manage"] })
export class SupportAdminController {
  constructor(private readonly service: SupportService) {}
  @Get("tickets") @Header("Cache-Control", "no-store") list(
    @Req() r: AuthenticatedRequest,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.list(r.identity, q.offset, true);
  }
  @Get("tickets/:id/messages") @Header("Cache-Control", "no-store") messages(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Query() q: TelehealthPageDto,
  ) {
    return this.service.messages(r.identity, id, q.offset, true);
  }
  @Post("tickets/:id/messages") message(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: SupportMessageDto,
  ) {
    return this.service.message(r.identity, id, d, true);
  }
  @Post("tickets/:id/actions") action(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: TicketActionDto,
  ) {
    return this.service.action(r.identity, id, d, true);
  }
  @Post("articles") article(
    @Req() r: AuthenticatedRequest,
    @Body() d: ArticleDto,
  ) {
    return this.service.article(r.identity.userId, d);
  }
  @Put("articles/:id") updateArticle(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: ArticleDto,
  ) {
    return this.service.article(r.identity.userId, d, id);
  }
}
@Controller("help")
export class HelpController {
  constructor(private readonly service: SupportService) {}
  @Public() @Get() articles(@Query() q: TelehealthPageDto) {
    return this.service.articles(q.offset);
  }
}
