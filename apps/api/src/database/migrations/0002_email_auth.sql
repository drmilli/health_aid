ALTER TABLE users ADD COLUMN email_verified_at timestamptz;
CREATE TABLE email_otp_challenges (
  email text PRIMARY KEY,
  challenge_id uuid NOT NULL UNIQUE,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE auth_rate_limits (
  bucket text PRIMARY KEY,
  count integer NOT NULL,
  reset_at timestamptz NOT NULL
);
CREATE INDEX auth_rate_limits_expiry ON auth_rate_limits(reset_at);
CREATE TABLE auth_sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  access_hash text NOT NULL UNIQUE,
  refresh_hash text NOT NULL UNIQUE,
  access_expires_at timestamptz NOT NULL,
  refresh_expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_sessions_user ON auth_sessions(user_id);
CREATE TABLE used_refresh_tokens (
  token_hash text PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES auth_sessions(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE user_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id),
  first_name text NOT NULL,
  last_name text NOT NULL,
  contact_phone text NOT NULL,
  phone_verified_at timestamptz,
  date_of_birth date,
  gender text CHECK (gender IN ('female', 'male', 'other', 'prefer_not_to_say')),
  city text,
  emergency_contact_name text,
  emergency_contact_phone text,
  country_code text NOT NULL DEFAULT 'NG',
  onboarding_completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- contact_phone is unverified contact information, not a unique login identity.
CREATE INDEX email_otp_expiry ON email_otp_challenges(expires_at);
CREATE INDEX auth_sessions_expiry ON auth_sessions(refresh_expires_at);
