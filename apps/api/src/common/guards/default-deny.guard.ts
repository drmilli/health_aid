import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import { PUBLIC_ROUTE } from "../decorators/public.decorator";
import { AUTHORIZATION_POLICY } from "../decorators/authorize.decorator";
import { PATIENT_SESSION } from "../../modules/auth/patient-session.decorator";
import { AuthService } from "../../modules/auth/auth.service";
import type { Identity } from "../../modules/auth/auth.types";
import { AuthorizationService } from "../../modules/authorization";
import type { AuthorizationPolicy } from "../../modules/authorization";
import { staffRoles } from "../../modules/authorization/permissions";
export type AuthenticatedRequest = Request & { identity: Identity };
@Injectable()
export class DefaultDenyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
    private readonly authorization: AuthorizationService,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getClass(), context.getHandler()];
    const policies = this.reflector
      .getAll<AuthorizationPolicy[]>(AUTHORIZATION_POLICY, targets)
      .filter(Boolean);
    const patient = this.reflector
      .getAll<boolean[]>(PATIENT_SESSION, targets)
      .some(Boolean);
    const publicRoute = this.reflector
      .getAll<boolean[]>(PUBLIC_ROUTE, targets)
      .some(Boolean);
    if (publicRoute) {
      // A child route cannot accidentally bypass inherited protection by becoming public.
      if (patient || policies.length) throw new ForbiddenException();
      return true;
    }
    if (!patient && !policies.length) throw new UnauthorizedException();
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new UnauthorizedException();
    request.identity = await this.auth.authenticate(header.slice(7));
    if (
      patient &&
      request.identity.roles.some((role) => staffRoles.includes(role))
    )
      throw new ForbiddenException();
    this.authorization.permissions(request.identity);
    const params: Record<string, string | undefined> = {};
    for (const [name, value] of Object.entries(request.params))
      if (typeof value === "string") params[name] = value;
    for (const policy of policies)
      await this.authorization.assertPolicy(request.identity, policy, params);
    return true;
  }
}
