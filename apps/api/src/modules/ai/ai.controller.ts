import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
} from "@nestjs/common";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { AiService } from "./ai.service";
import {
  AiPolicyDto,
  AiConsentDto,
  AiQuestionDto,
  AiGuidanceDto,
  AiEvaluationDto,
} from "./ai.dto";
@Controller("ai")
export class AiController {
  constructor(private readonly service: AiService) {}
  @Get("status")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  status(@Req() r: AuthenticatedRequest) {
    return this.service.status(r.identity.userId);
  }
  @Put("consent") @Authorize({ permissions: ["access:read:self"] }) consent(
    @Req() r: AuthenticatedRequest,
    @Body() d: AiConsentDto,
  ) {
    return this.service.consent(r.identity.userId, d);
  }
  @Post("support")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  support(@Req() r: AuthenticatedRequest, @Body() d: AiQuestionDto) {
    return this.service.supportAnswer(r.identity.userId, d.question);
  }
  @Post("search")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  search(@Req() r: AuthenticatedRequest, @Body() d: AiQuestionDto) {
    return this.service.search(r.identity.userId, d.question);
  }
  @Post("guidance")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  guidance(@Req() r: AuthenticatedRequest, @Body() d: AiGuidanceDto) {
    return this.service.guidance(r.identity.userId, d.question, d.emergency);
  }
  @Post("consultations/:id/summary")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["clinical:write:treating"] })
  summary(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.summary(r.identity, id);
  }
  @Post("admin/policies")
  @Authorize({ permissions: ["admin:operations:manage"] })
  policy(@Req() r: AuthenticatedRequest, @Body() d: AiPolicyDto) {
    return this.service.policy(r.identity.userId, d);
  }
  @Post("admin/evaluate")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["admin:operations:manage"] })
  evaluate(@Req() r: AuthenticatedRequest, @Body() d: AiEvaluationDto) {
    return this.service.evaluate(r.identity.userId, d.fixture);
  }
  @Get("admin/metrics")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["admin:operations:manage"] })
  metrics() {
    return this.service.metrics();
  }
}
