ALTER TABLE user_profiles
  ADD COLUMN version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  ADD COLUMN allergies text[] NOT NULL DEFAULT '{}',
  ADD COLUMN chronic_conditions text[] NOT NULL DEFAULT '{}';

CREATE TABLE privacy_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  type text NOT NULL CHECK (type IN ('export','deletion')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','cancelled','completed','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX privacy_requests_pending ON privacy_requests(user_id,type) WHERE status='pending';
CREATE INDEX privacy_requests_owner ON privacy_requests(user_id,created_at DESC);
