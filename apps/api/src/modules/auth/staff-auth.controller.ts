import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ApiTags } from "@nestjs/swagger";
import { Authorize } from "../../common/decorators/authorize.decorator";
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { ENVIRONMENT, Environment } from "../../config/environment";
import { staffRoles } from "../authorization/permissions";
import { AuthService } from "./auth.service";
import { RequestOtpDto, VerifyOtpDto } from "./dto/auth.dto";
import {
  StaffPasskeyResponseDto,
  StaffRegisterOptionsDto,
  StaffTicketDto,
} from "./dto/staff-auth.dto";
import { StaffAuthService } from "./staff-auth.service";

const COOKIE = "health_aid_staff_refresh";

/** Staff sign-in for the portal: emailed code, then passkey. Separate cookie from patient sessions. */
@ApiTags("auth")
@Controller("auth/staff")
export class StaffAuthController {
  constructor(
    private readonly staff: StaffAuthService,
    private readonly auth: AuthService,
    @Inject(ENVIRONMENT) private readonly env: Environment,
  ) {}

  private browserOrigin(request: Request): void {
    const allowed = (this.env.WEBAUTHN_ORIGINS ?? "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (!request.headers.origin || !allowed.includes(request.headers.origin))
      throw new ForbiddenException();
  }

  private cookie(
    response: Response,
    token: string,
    maxAgeSeconds: number,
  ): void {
    response.cookie(COOKIE, token, {
      httpOnly: true,
      secure: this.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/v1/auth/staff",
      maxAge: maxAgeSeconds * 1000,
    });
  }

  private session(
    response: Response,
    result: {
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
      sessionSeconds: number;
      userId: string;
    },
  ) {
    this.cookie(response, result.refreshToken, result.sessionSeconds);
    return {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      userId: result.userId,
    };
  }

  @Public()
  @Post("email/request-otp")
  @HttpCode(202)
  @Header("Cache-Control", "no-store")
  request(@Body() dto: RequestOtpDto, @Req() request: Request) {
    this.browserOrigin(request);
    return this.staff.requestOtp(dto.email, request.ip ?? "unknown");
  }

  @Public()
  @Post("email/verify-otp")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  verify(@Body() dto: VerifyOtpDto, @Req() request: Request) {
    this.browserOrigin(request);
    return this.staff.verifyOtp(dto.email, dto.code, request.ip ?? "unknown");
  }

  @Public()
  @Post("passkeys/register/options")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  registrationOptions(
    @Body() dto: StaffRegisterOptionsDto,
    @Req() request: Request,
  ) {
    this.browserOrigin(request);
    return this.staff.registrationOptions(
      dto.ticket,
      dto.setupCode,
      request.ip ?? "unknown",
    );
  }

  @Public()
  @Post("passkeys/register/verify")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  async register(
    @Body() dto: StaffPasskeyResponseDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.browserOrigin(request);
    return this.session(
      response,
      await this.staff.register(
        dto.ticket,
        dto.response,
        request.ip ?? "unknown",
      ),
    );
  }

  @Public()
  @Post("passkeys/authenticate/options")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  authenticationOptions(@Body() dto: StaffTicketDto, @Req() request: Request) {
    this.browserOrigin(request);
    return this.staff.authenticationOptions(
      dto.ticket,
      request.ip ?? "unknown",
    );
  }

  @Public()
  @Post("passkeys/authenticate/verify")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  async authenticate(
    @Body() dto: StaffPasskeyResponseDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.browserOrigin(request);
    return this.session(
      response,
      await this.staff.authenticate(
        dto.ticket,
        dto.response,
        request.ip ?? "unknown",
      ),
    );
  }

  @Public()
  @Post("refresh")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.browserOrigin(request);
    const token = request.headers.cookie
      ?.split(";")
      .map((value) => value.trim())
      .find((value) => value.startsWith(`${COOKIE}=`))
      ?.slice(COOKIE.length + 1);
    const result = await this.auth.refresh(
      token ?? "",
      request.ip ?? "unknown",
      "staff",
    );
    // The cookie keeps the session's original 12-hour end; rotation never extends it.
    this.cookie(response, result.refreshToken, 12 * 60 * 60);
    return {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      userId: result.userId,
    };
  }

  @Authorize({ permissions: ["session:logout:self"] })
  @Post("logout")
  @HttpCode(204)
  async logout(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.browserOrigin(request);
    if (!request.identity.roles.some((role) => staffRoles.includes(role)))
      throw new ForbiddenException();
    await this.auth.logout(request.identity.sessionId);
    this.cookie(response, "", 0);
  }

  @Authorize({ permissions: ["access:read:self"] })
  @Get("me")
  @Header("Cache-Control", "no-store")
  me(@Req() request: AuthenticatedRequest) {
    if (!request.identity.roles.some((role) => staffRoles.includes(role)))
      throw new ForbiddenException();
    return {
      userId: request.identity.userId,
      email: request.identity.email,
      roles: request.identity.roles,
    };
  }
}
