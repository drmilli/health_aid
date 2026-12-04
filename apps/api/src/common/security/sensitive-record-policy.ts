/** Inputs must come from authenticated identity and server-side repositories. */
export interface SensitiveAccessContext {
  actorId: string;
  patientUserId: string;
  authenticated: boolean;
  verifiedProvider: boolean;
  activeTreatingRelationship: boolean;
  consent: { granted: boolean; revoked: boolean; expiresAt: number } | null;
}

export const protectedSurfaces = [
  'records', 'attachments', 'exports', 'chat', 'summaries', 'notifications',
] as const;
export type ProtectedSurface = (typeof protectedSurfaces)[number];

/** Applies to sensitive content only. Ordinary records need their own policy. */
export function canAccessSensitiveContent(
  context: SensitiveAccessContext,
  surface: ProtectedSurface,
  now: number,
): boolean {
  if (!protectedSurfaces.includes(surface) || !Number.isFinite(now)) return false;
  if (context.authenticated !== true || !context.actorId || !context.patientUserId) return false;
  if (context.actorId === context.patientUserId) return true;
  const consent = context.consent;
  return context.verifiedProvider === true &&
    context.activeTreatingRelationship === true &&
    consent !== null && consent.granted === true && consent.revoked === false &&
    Number.isFinite(consent.expiresAt) && consent.expiresAt > now;
}

/** Delivery notifications never include sensitive clinical content, even to owners. */
export function sensitiveNotification(): Readonly<{ title: string; body: string }> {
  return Object.freeze({
    title: 'Health Aid update',
    body: 'Sign in to view your update.',
  });
}
