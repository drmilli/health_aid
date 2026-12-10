-- Staff sign-in: emailed code, then a passkey (WebAuthn). Sessions created this way carry MFA evidence.
ALTER TABLE auth_sessions ADD COLUMN kind text NOT NULL DEFAULT 'patient' CHECK (kind IN ('patient','staff'));

CREATE TABLE staff_passkeys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  credential_id text NOT NULL UNIQUE,
  public_key bytea NOT NULL,
  counter bigint NOT NULL DEFAULT 0 CHECK (counter >= 0),
  transports text[] NOT NULL DEFAULT '{}',
  device_type text NOT NULL CHECK (device_type IN ('singleDevice','multiDevice')),
  backed_up boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
CREATE INDEX staff_passkeys_user ON staff_passkeys(user_id) WHERE revoked_at IS NULL;

-- One-time code an operator issues so a staff member can register a passkey. Only its HMAC is kept.
CREATE TABLE staff_setup_codes (
  user_id uuid PRIMARY KEY REFERENCES users(id),
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Proof that the emailed code was entered; good for one passkey step within 10 minutes. Only its hash is kept.
CREATE TABLE staff_sign_in_tickets (
  ticket_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id),
  purpose text CHECK (purpose IN ('register','authenticate')),
  challenge text,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX staff_sign_in_tickets_expiry ON staff_sign_in_tickets(expires_at);
