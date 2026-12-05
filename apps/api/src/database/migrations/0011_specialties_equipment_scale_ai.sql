CREATE TABLE specialty_configs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE, category text NOT NULL CHECK(category IN ('clinical','wellness')),
 formats text[] NOT NULL, sensitive boolean NOT NULL DEFAULT true, scope_description text NOT NULL, referral_instructions text NOT NULL,
 emergency_instructions text NOT NULL, enabled boolean NOT NULL DEFAULT false, evidence_reference text NOT NULL, version integer NOT NULL DEFAULT 1
);
CREATE TABLE specialty_credentials (
 specialty_id uuid NOT NULL REFERENCES specialty_configs(id), provider_user_id uuid NOT NULL REFERENCES users(id), enabled boolean NOT NULL DEFAULT false,
 expires_at timestamptz NOT NULL, evidence_reference text NOT NULL, PRIMARY KEY(specialty_id,provider_user_id)
);
CREATE TABLE specialty_services (service_id uuid PRIMARY KEY REFERENCES directory_services(id),specialty_id uuid NOT NULL REFERENCES specialty_configs(id),intake_form_id uuid REFERENCES specialty_intake_forms(id));
CREATE OR REPLACE VIEW bookable_services AS SELECT s.*,p.display_name AS provider_name,p.specialty,p.languages,o.name AS partner_name,pp.city,pp.state,
 sc.formats AS allowed_modes,ss.intake_form_id AS specialty_intake_form_id,(SELECT expires_at FROM specialty_credentials cr WHERE cr.specialty_id=sc.id AND cr.provider_user_id=p.user_id) AS specialty_expiry
 FROM directory_services s JOIN provider_profiles p ON p.id=s.provider_id JOIN partner_profiles pp ON pp.organization_id=s.organization_id JOIN organizations o ON o.id=s.organization_id
 JOIN users u ON u.id=p.user_id LEFT JOIN specialty_services ss ON ss.service_id=s.id LEFT JOIN specialty_configs sc ON sc.id=ss.specialty_id
 WHERE s.active AND p.status='verified' AND p.verification_expires_at>now() AND p.licence_expires_on>CURRENT_DATE
 AND pp.status='verified' AND pp.verification_expires_at>now() AND u.status='active'
 AND EXISTS(SELECT 1 FROM user_roles ur WHERE ur.user_id=u.id AND ur.role='provider')
 AND EXISTS(SELECT 1 FROM organization_memberships m JOIN organization_membership_roles mr ON mr.organization_id=m.organization_id AND mr.user_id=m.user_id WHERE m.organization_id=s.organization_id AND m.user_id=p.user_id AND m.status='active' AND mr.role='provider')
 AND (ss.service_id IS NULL OR (sc.enabled AND sc.name=p.specialty AND sc.category=s.category AND EXISTS(SELECT 1 FROM specialty_credentials cr WHERE cr.specialty_id=sc.id AND cr.provider_user_id=p.user_id AND cr.enabled AND cr.expires_at>now())));
CREATE TABLE equipment_products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id),sku text NOT NULL,name text NOT NULL,
 specifications jsonb NOT NULL, certification_reference text NOT NULL, warranty_months integer NOT NULL CHECK(warranty_months BETWEEN 0 AND 120),usage_guide text NOT NULL,returns_policy text NOT NULL,
 price_minor integer NOT NULL CHECK(price_minor>0),rental_daily_minor integer NOT NULL CHECK(rental_daily_minor>=0),deposit_minor integer NOT NULL CHECK(deposit_minor>=0),stock integer NOT NULL CHECK(stock>=0),
 compliance_approved boolean NOT NULL DEFAULT false,compliance_reviewer uuid REFERENCES users(id),compliance_reference text,installation_available boolean NOT NULL,active boolean NOT NULL DEFAULT false,version integer NOT NULL DEFAULT 1,UNIQUE(organization_id,sku)
);
CREATE TABLE equipment_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),patient_user_id uuid NOT NULL REFERENCES users(id),organization_id uuid NOT NULL REFERENCES organizations(id),request_key uuid NOT NULL,
 product_id uuid NOT NULL REFERENCES equipment_products(id),quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 1000),mode text NOT NULL CHECK(mode IN ('purchase','rental')),
 rental_days integer CHECK(rental_days BETWEEN 1 AND 365),address text NOT NULL,installation_requested boolean NOT NULL,total_minor integer NOT NULL CHECK(total_minor>0),deposit_minor integer NOT NULL DEFAULT 0,
 snapshot jsonb NOT NULL,state text NOT NULL DEFAULT 'submitted' CHECK(state IN ('submitted','cancelled','paid','dispatched','delivered','installed','return_requested','returned')),
 version integer NOT NULL DEFAULT 1,paid_at timestamptz,delivered_at timestamptz,rental_due_at timestamptz,reminded_at timestamptz,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(patient_user_id,request_key)
);
CREATE TABLE equipment_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),order_id uuid NOT NULL REFERENCES equipment_orders(id),actor_id uuid NOT NULL REFERENCES users(id),state text NOT NULL,evidence_reference text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE payments ADD COLUMN equipment_order_id uuid UNIQUE REFERENCES equipment_orders(id);
ALTER TABLE payments DROP CONSTRAINT payment_target;
ALTER TABLE payments ADD CONSTRAINT payment_target CHECK(num_nonnulls(booking_id,pharmacy_order_id,equipment_order_id)=1);
CREATE TABLE service_completions (booking_id uuid PRIMARY KEY REFERENCES bookings(id),provider_user_id uuid NOT NULL REFERENCES users(id),evidence_reference text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE verified_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),patient_user_id uuid NOT NULL REFERENCES users(id),booking_id uuid UNIQUE REFERENCES bookings(id),equipment_order_id uuid UNIQUE REFERENCES equipment_orders(id),
 service_id uuid REFERENCES directory_services(id),product_id uuid REFERENCES equipment_products(id),rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5),body text NOT NULL,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','published','rejected','withdrawn')),version integer NOT NULL DEFAULT 1,moderator_id uuid REFERENCES users(id),evidence_reference text,created_at timestamptz NOT NULL DEFAULT now(),CHECK(num_nonnulls(booking_id,equipment_order_id)=1)
);
CREATE TABLE family_links (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),patient_user_id uuid NOT NULL REFERENCES users(id),caregiver_user_id uuid NOT NULL REFERENCES users(id),label text NOT NULL,
 state text NOT NULL DEFAULT 'invited' CHECK(state IN ('invited','accepted','revoked')),expires_at timestamptz NOT NULL,version integer NOT NULL DEFAULT 1,
 CHECK(patient_user_id<>caregiver_user_id),UNIQUE(patient_user_id,caregiver_user_id)
);
CREATE TABLE business_accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),owner_user_id uuid NOT NULL REFERENCES users(id),legal_name text NOT NULL,registration_reference text NOT NULL,billing_address text NOT NULL,
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','verified','suspended')),version integer NOT NULL DEFAULT 1,evidence_reference text,UNIQUE(owner_user_id)
);
CREATE TABLE subscription_plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL,description text NOT NULL,duration_days integer NOT NULL CHECK(duration_days BETWEEN 1 AND 366),active boolean NOT NULL DEFAULT false,version integer NOT NULL DEFAULT 1
);
CREATE TABLE memberships (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES users(id),plan_id uuid NOT NULL REFERENCES subscription_plans(id),request_key uuid NOT NULL UNIQUE,
 starts_at timestamptz NOT NULL DEFAULT now(),ends_at timestamptz NOT NULL,cancelled_at timestamptz,evidence_reference text NOT NULL,granted_by uuid NOT NULL REFERENCES users(id)
);
CREATE TABLE ai_policies (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),enabled boolean NOT NULL DEFAULT false,model text NOT NULL,consent_version text NOT NULL,emergency_instructions text NOT NULL,evidence_reference text NOT NULL,created_by uuid NOT NULL REFERENCES users(id),created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE ai_consents (user_id uuid PRIMARY KEY REFERENCES users(id),version text NOT NULL,active boolean NOT NULL DEFAULT false,updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE ai_rate_limits (user_id uuid PRIMARY KEY REFERENCES users(id),window_at timestamptz NOT NULL DEFAULT now(),requests integer NOT NULL DEFAULT 0);
ALTER TABLE audit_events DROP CONSTRAINT audit_events_resource_type_check;
ALTER TABLE audit_events ADD CONSTRAINT audit_events_resource_type_check CHECK(resource_type IN ('user','consent','record','attachment','chat','summary','notification','provider','partner','membership','service','slot','booking','consultation','intake','clinical_artifact','payment','settlement','safety','support','pharmacy','admin','diagnostic','preventive','wallet','logistics','specialty','equipment','review','business','ai'));
