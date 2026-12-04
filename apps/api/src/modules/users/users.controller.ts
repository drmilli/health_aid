import { Authorize } from "../../common/decorators/authorize.decorator";
import {
  Body,
  Patch,
  Delete,
  Param,
  ParseUUIDPipe,
  Query,
  Controller,
  Get,
  Header,
  HttpCode,
  Post,
  Req,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { PatientSession } from "../auth/patient-session.decorator";
import {
  CompleteProfileDto,
  UpdateProfileDto,
  ConsentDto,
  PrivacyRequestDto,
  HistoryQueryDto,
} from "./dto/profile.dto";
import { UsersService } from "./users.service";
@ApiTags("users")
@ApiBearerAuth()
@PatientSession()
@Controller("users/me")
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Authorize({ permissions: ["profile:read:self"] })
  @Get()
  @Header("Cache-Control", "no-store")
  async me(@Req() request: AuthenticatedRequest) {
    const profile = await this.users.profile(request.identity.userId);
    return {
      id: request.identity.userId,
      email: request.identity.email,
      onboardingRequired: profile === null,
      profile,
    };
  }
  @Authorize({ permissions: ["profile:onboard:self"] })
  @Post("onboarding")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  async onboard(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CompleteProfileDto,
  ) {
    await this.users.complete(request.identity.userId, dto);
    return { onboardingRequired: false };
  }
  @Authorize({ permissions: ["profile:write:self"] })
  @Patch()
  @Header("Cache-Control", "no-store")
  update(@Req() request: AuthenticatedRequest, @Body() dto: UpdateProfileDto) {
    return this.users.update(request.identity.userId, dto);
  }
  @Authorize({ permissions: ["profile:read:self"] })
  @Get("consents")
  @Header("Cache-Control", "no-store")
  consents(
    @Req() request: AuthenticatedRequest,
    @Query() query: HistoryQueryDto,
  ) {
    return this.users.consents(request.identity.userId, query.offset);
  }
  @Authorize({ permissions: ["profile:write:self"] })
  @Post("consents/data-processing")
  @Header("Cache-Control", "no-store")
  grantConsent(@Req() request: AuthenticatedRequest, @Body() dto: ConsentDto) {
    return this.users.grantConsent(request.identity.userId, dto);
  }
  @Authorize({ permissions: ["profile:write:self"] })
  @Delete("consents/:id")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  revokeConsent(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.users.revokeConsent(request.identity.userId, id);
  }
  @Authorize({ permissions: ["profile:read:self"] })
  @Get("privacy-requests")
  @Header("Cache-Control", "no-store")
  privacyRequests(
    @Req() request: AuthenticatedRequest,
    @Query() query: HistoryQueryDto,
  ) {
    return this.users.privacyRequests(request.identity.userId, query.offset);
  }
  @Authorize({ permissions: ["profile:write:self"] })
  @Post("privacy-requests")
  @Header("Cache-Control", "no-store")
  requestPrivacy(
    @Req() request: AuthenticatedRequest,
    @Body() dto: PrivacyRequestDto,
  ) {
    return this.users.requestPrivacy(request.identity.userId, dto.type);
  }
  @Authorize({ permissions: ["profile:write:self"] })
  @Delete("privacy-requests/:id")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  cancelPrivacy(
    @Req() request: AuthenticatedRequest,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return this.users.cancelPrivacy(request.identity.userId, id);
  }
}
