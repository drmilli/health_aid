-- Membership alone grants nothing: an explicit scoped role is required.
CREATE TABLE organization_membership_roles (
  organization_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK(role IN ('facility_admin','provider','vendor')),
  PRIMARY KEY(organization_id,user_id,role),
  FOREIGN KEY(organization_id,user_id) REFERENCES organization_memberships(organization_id,user_id) ON DELETE CASCADE
);
CREATE INDEX organization_memberships_user ON organization_memberships(user_id,status);
-- Written only by a future successful staff MFA flow, never by patient OTP.
ALTER TABLE auth_sessions ADD COLUMN mfa_verified_at timestamptz;
