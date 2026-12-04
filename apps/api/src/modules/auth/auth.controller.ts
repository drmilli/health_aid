import { Authorize } from "../../common/decorators/authorize.decorator";
import {
  Body,
  Controller,
  ForbiddenException,
  Header,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ApiTags } from "@nestjs/swagger";
import { ENVIRONMENT, Environment } from "../../config/environment";
import { Public } from "../../common/decorators/public.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { AuthService } from "./auth.service";
import { RequestOtpDto, VerifyOtpDto } from "./dto/auth.dto";
import { PatientSession } from "./patient-session.decorator";
@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(ENVIRONMENT) private readonly env: Environment,
  ) {}
  private browserOrigin(request: Request): void {
    // Required for every endpoint which sets or uses the refresh cookie (login CSRF too).
    if (
      !request.headers.origin ||
      !this.env.CORS_ORIGINS.split(",")
        .map((value) => value.trim())
        .includes(request.headers.origin)
    )
      throw new ForbiddenException();
  }
  private cookie(response: Response, token: string, clear = false): void {
    response.cookie("health_aid_refresh", token, {
      httpOnly: true,
      secure: this.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/v1/auth",
      maxAge: clear ? 0 : 7 * 24 * 60 * 60 * 1000,
    });
  }
  @Public()
  @Post("email/request-otp")
  @HttpCode(202)
  @Header("Cache-Control", "no-store")
  async request(@Body() dto: RequestOtpDto, @Req() request: Request) {
    this.browserOrigin(request);
    return this.auth.requestOtp(dto.email, request.ip ?? "unknown");
  }
  @Public()
  @Post("email/verify-otp")
  @HttpCode(200)
  @Header("Cache-Control", "no-store")
  async verify(
    @Body() dto: VerifyOtpDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.browserOrigin(request);
    const result = await this.auth.verify(
      dto.email,
      dto.code,
      request.ip ?? "unknown",
    );
    this.cookie(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      userId: result.userId,
      next: "GET /v1/users/me",
    };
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
    const cookie = request.headers.cookie
      ?.split(";")
      .map((value) => value.trim())
      .find((value) => value.startsWith("health_aid_refresh="));
    const result = await this.auth.refresh(
      cookie?.slice("health_aid_refresh=".length) ?? "",
      request.ip ?? "unknown",
    );
    this.cookie(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      userId: result.userId,
    };
  }
  @Authorize({ permissions: ["session:logout:self"] })
  @PatientSession()
  @Post("logout")
  @HttpCode(204)
  async logout(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.browserOrigin(request);
    await this.auth.logout(request.identity.sessionId);
    this.cookie(response, "", true);
  }
}
