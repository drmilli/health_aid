import type { Role } from "../authorization/authorization.types";
export interface Identity {
  userId: string;
  sessionId: string;
  email: string;
  roles: Role[];
  mfaVerified: boolean;
}
export interface SessionTokens {
  sessionId: string;
  accessHash: string;
  refreshHash: string;
}
