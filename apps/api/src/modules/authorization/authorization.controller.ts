import { Controller, Get, Header, Req } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { AuthorizationService } from "./authorization.service";
@ApiTags("authorization")
@ApiBearerAuth()
@Controller("authorization")
export class AuthorizationController {
  constructor(private readonly authorization: AuthorizationService) {}
  @Get("me")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["access:read:self"] })
  me(@Req() request: AuthenticatedRequest) {
    return {
      userId: request.identity.userId,
      roles: request.identity.roles,
      permissions: this.authorization.permissions(request.identity),
    };
  }
  @Get("me/care-access")
  @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["clinical:read:own"], requireOnboarding: true })
  careAccess() {
    return { allowed: true };
  }
  @Get("organizations/:organizationId/access")
  @Header("Cache-Control", "no-store")
  @Authorize({
    permissions: ["organization:read"],
    organizationParam: "organizationId",
  })
  organization(@Req() request: AuthenticatedRequest) {
    return { organizationId: request.params.organizationId, allowed: true };
  }
}
