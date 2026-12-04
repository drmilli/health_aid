import { SetMetadata } from "@nestjs/common";
import type { AuthorizationPolicy } from "../../modules/authorization/authorization.types";
export const AUTHORIZATION_POLICY = "authorizationPolicy";
export const Authorize = (policy: AuthorizationPolicy) =>
  SetMetadata(AUTHORIZATION_POLICY, policy);
