import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from "@nestjs/common";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { SafeguardsRepository } from "./safeguards.repository";
import {
  SafetyProtocolDto,
  SafetyAssessmentDto,
  ResolveSafetyDto,
} from "./safeguards.dto";
@Controller("clinical/safeguards")
export class SafeguardsController {
  constructor(private readonly service: SafeguardsRepository) {}
  @Post("protocols")
  @Authorize({ permissions: ["admin:verification:manage"] })
  protocol(@Req() r: AuthenticatedRequest, @Body() d: SafetyProtocolDto) {
    return this.service.protocol(r.identity.userId, d);
  }
  @Get("consultations/:id/protocol")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["consultation:access"] })
  protocols(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.protocols(r.identity, id);
  }
  @Post("consultations/:id/assessments")
  @Authorize({ permissions: ["clinical:write:treating"] })
  assess(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body() d: SafetyAssessmentDto,
  ) {
    return this.service.assess(r.identity, id, d);
  }
  @Get("consultations/:id/assessments")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["consultation:access"] })
  list(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.service.list(r.identity, id);
  }
  @Post("consultations/:id/assessments/:assessment/resolve")
  @Authorize({ permissions: ["clinical:write:treating"] })
  resolve(
    @Req() r: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Param("assessment", new ParseUUIDPipe()) assessment: string,
    @Body() d: ResolveSafetyDto,
  ) {
    return this.service.resolve(r.identity, id, assessment, d);
  }
}
