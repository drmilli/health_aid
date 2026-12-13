import { Controller, Get, Header, Param, ParseUUIDPipe, Query, Req } from "@nestjs/common";
import { IsIn, IsOptional } from "class-validator";
import { Authorize } from "../../common/decorators/authorize.decorator";
import type { AuthenticatedRequest } from "../../common/guards/default-deny.guard";
import { WorkspaceService } from "./workspace.service";

export class ArtifactKindDto {
  @IsIn(["prescription", "referral"]) kind!: "prescription" | "referral";
}
export class OrderKindDto {
  @IsOptional() @IsIn(["pharmacy", "equipment", "tests"]) kind?: "pharmacy" | "equipment" | "tests";
}

/** Clinician lists: only their own patients, notes, money and reviews. */
@Controller("workspace/provider")
export class ProviderWorkspaceController {
  constructor(private readonly service: WorkspaceService) {}

  @Get("patients") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["clinical:read:treating"] })
  patients(@Req() r: AuthenticatedRequest) {
    return this.service.patients(r.identity.userId);
  }

  @Get("artifacts") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["clinical:write:treating"] })
  artifacts(@Req() r: AuthenticatedRequest, @Query() q: ArtifactKindDto) {
    return this.service.artifacts(r.identity.userId, q.kind);
  }

  @Get("earnings") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["provider:manage:self"] })
  earnings(@Req() r: AuthenticatedRequest) {
    return this.service.earnings(r.identity.userId);
  }

  @Get("reviews") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["provider:manage:self"] })
  reviews(@Req() r: AuthenticatedRequest) {
    return this.service.reviews(r.identity.userId);
  }

  @Get("services") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["provider:manage:self"] })
  services(@Req() r: AuthenticatedRequest) {
    return this.service.services(r.identity.userId);
  }
}

/** Partner lists, scoped to an organisation the caller is an active member of. */
@Controller("workspace/partner")
export class PartnerWorkspaceController {
  constructor(private readonly service: WorkspaceService) {}

  @Get("organizations") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["organization:read"] })
  organizations(@Req() r: AuthenticatedRequest) {
    return this.service.organizations(r.identity.userId);
  }

  @Get(":organizationId/summary") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["organization:read"], organizationParam: "organizationId" })
  summary(@Req() r: AuthenticatedRequest, @Param("organizationId", new ParseUUIDPipe()) org: string) {
    return this.service.partnerSummary(r.identity.userId, org);
  }

  @Get(":organizationId/inventory") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["organization:read"], organizationParam: "organizationId" })
  inventory(@Req() r: AuthenticatedRequest, @Param("organizationId", new ParseUUIDPipe()) org: string) {
    return this.service.inventory(r.identity.userId, org);
  }

  @Get(":organizationId/bookings") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["organization:read"], organizationParam: "organizationId" })
  bookings(@Req() r: AuthenticatedRequest, @Param("organizationId", new ParseUUIDPipe()) org: string) {
    return this.service.partnerBookings(r.identity.userId, org);
  }
}

/** Admin overviews across all partners. */
@Controller("workspace/admin")
export class AdminWorkspaceController {
  constructor(private readonly service: WorkspaceService) {}

  @Get("policies") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["admin:finance:manage"] })
  policies(@Req() r: AuthenticatedRequest) {
    return this.service.policies(r.identity.userId);
  }

  @Get("orders") @Header("Cache-Control", "no-store")
  @Authorize({ permissions: ["admin:operations:manage"] })
  orders(@Req() r: AuthenticatedRequest, @Query() q: OrderKindDto) {
    return this.service.orders(r.identity.userId, q.kind);
  }
}
