CREATE TABLE provider_profiles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE REFERENCES users(id),
 display_name text NOT NULL, biography text NOT NULL, specialty text NOT NULL,
 languages text[] NOT NULL, employment_type text NOT NULL CHECK(employment_type IN ('employed','independent')),
 licence_number text NOT NULL, licensing_body text NOT NULL, jurisdiction text NOT NULL CHECK(jurisdiction='NG'),
 licence_expires_on date NOT NULL,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','verified','rejected','suspended')),
 version integer NOT NULL DEFAULT 1 CHECK(version>0), verification_expires_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE partner_profiles (
 organization_id uuid PRIMARY KEY REFERENCES organizations(id),
 category text NOT NULL CHECK(category IN ('hospital','clinic','laboratory','imaging','pharmacy','equipment_vendor','logistics')),
 description text NOT NULL, address text NOT NULL, city text NOT NULL, state text NOT NULL,
 country_code text NOT NULL CHECK(country_code='NG'), contact_email text NOT NULL, contact_phone text NOT NULL,
 registration_number text NOT NULL,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','verified','rejected','suspended')),
 version integer NOT NULL DEFAULT 1 CHECK(version>0), verification_expires_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE directory_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 provider_id uuid REFERENCES provider_profiles(id), organization_id uuid REFERENCES partner_profiles(organization_id),
 reviewer_user_id uuid NOT NULL REFERENCES users(id), decision text NOT NULL CHECK(decision IN ('verified','rejected','suspended')),
 reviewed_version integer NOT NULL, evidence_reference text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((provider_id IS NULL) <> (organization_id IS NULL))
);
CREATE INDEX directory_reviews_provider ON directory_reviews(provider_id,created_at);
CREATE INDEX directory_reviews_partner ON directory_reviews(organization_id,created_at);
CREATE INDEX provider_directory_status ON provider_profiles(status,specialty);
CREATE INDEX partner_directory_status ON partner_profiles(status,city,category);
ALTER TABLE audit_events DROP CONSTRAINT audit_events_resource_type_check;
ALTER TABLE audit_events ADD CONSTRAINT audit_events_resource_type_check CHECK(resource_type IN
 ('user','consent','record','attachment','chat','summary','notification','provider','partner','membership'));
