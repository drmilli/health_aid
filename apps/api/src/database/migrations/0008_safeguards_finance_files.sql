CREATE TABLE financial_policies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), commission_bps integer NOT NULL CHECK(commission_bps BETWEEN 0 AND 10000),
 settlement_delay_days integer NOT NULL CHECK(settlement_delay_days BETWEEN 0 AND 365), evidence_reference text NOT NULL,
 created_by uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE payments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), patient_user_id uuid NOT NULL REFERENCES users(id), booking_id uuid NOT NULL UNIQUE REFERENCES bookings(id),
 provider text NOT NULL CHECK(provider IN ('paystack','whop')), idempotency_key uuid NOT NULL, amount_minor integer NOT NULL CHECK(amount_minor>0), currency text NOT NULL CHECK(currency='NGN'),
 policy_id uuid NOT NULL REFERENCES financial_policies(id), organization_id uuid NOT NULL REFERENCES organizations(id),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','paid','paid_unallocated','review_required')),
 checkout_url text, provider_payment_id text, paid_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(patient_user_id,idempotency_key), UNIQUE(provider,provider_payment_id)
);
CREATE TABLE payment_events (
 provider text NOT NULL, event_id text NOT NULL, payment_reference text NOT NULL, event_type text NOT NULL,
 received_at timestamptz NOT NULL DEFAULT now(), processed_at timestamptz, PRIMARY KEY(provider,event_id)
);
CREATE TABLE settlements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), payment_id uuid NOT NULL UNIQUE REFERENCES payments(id), organization_id uuid NOT NULL REFERENCES organizations(id),
 gross_minor integer NOT NULL CHECK(gross_minor>0), commission_minor integer NOT NULL CHECK(commission_minor>=0), net_minor integer NOT NULL CHECK(net_minor>=0),
 currency text NOT NULL CHECK(currency='NGN'), available_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'held' CHECK(status IN ('held','approved','paid','blocked')),
 version integer NOT NULL DEFAULT 1, approved_by uuid REFERENCES users(id), reconciled_by uuid REFERENCES users(id),
 evidence_reference text, external_reference text UNIQUE, paid_at timestamptz,
 CHECK(gross_minor=commission_minor+net_minor)
);
CREATE TABLE refund_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), payment_id uuid NOT NULL UNIQUE REFERENCES payments(id),
 requested_by uuid NOT NULL REFERENCES users(id), status text NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','approved','rejected','completed')),
 evidence_reference text, reviewed_by uuid REFERENCES users(id), external_reference text UNIQUE, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE safety_protocols (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), specialty text NOT NULL, version text NOT NULL, questions jsonb NOT NULL,
 instructions text NOT NULL, emergency_contacts jsonb NOT NULL, evidence_reference text NOT NULL,
 approved_by uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(specialty,version)
);
CREATE TABLE safety_assessments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), consultation_id uuid NOT NULL REFERENCES consultations(id), protocol_id uuid NOT NULL REFERENCES safety_protocols(id),
 answers jsonb NOT NULL, risk text NOT NULL CHECK(risk IN ('routine','urgent','crisis')), clinician_id uuid NOT NULL REFERENCES users(id),
 state text NOT NULL CHECK(state IN ('reviewed','escalated','resolved')), resolution text, version integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now(), resolved_at timestamptz
);
CREATE TABLE record_files (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), consultation_id uuid NOT NULL REFERENCES consultations(id), uploaded_by uuid NOT NULL REFERENCES users(id),
 idempotency_key uuid NOT NULL, sha256 text NOT NULL, bytes integer NOT NULL CHECK(bytes BETWEEN 1 AND 10485760),
 content_type text NOT NULL CHECK(content_type IN ('application/pdf','image/jpeg','image/png')),
 public_id text NOT NULL UNIQUE, status text NOT NULL DEFAULT 'quarantined' CHECK(status IN ('uploading','quarantined','clean','rejected','deleted')),
 scan_reference text, created_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz,
 UNIQUE(uploaded_by,idempotency_key)
);
CREATE TABLE file_deletions (public_id text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), processed_at timestamptz);
ALTER TABLE audit_events DROP CONSTRAINT audit_events_resource_type_check;
ALTER TABLE audit_events ADD CONSTRAINT audit_events_resource_type_check CHECK(resource_type IN
 ('user','consent','record','attachment','chat','summary','notification','provider','partner','membership','service','slot','booking','consultation','intake','clinical_artifact','payment','settlement','safety'));

CREATE FUNCTION guard_unresolved_escalation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.state='completed' AND EXISTS(SELECT 1 FROM safety_assessments WHERE consultation_id=NEW.id AND state='escalated') THEN
 RAISE EXCEPTION 'Unresolved clinical escalation' USING ERRCODE='23514';
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER safety_completion_guard BEFORE UPDATE OF state ON consultations FOR EACH ROW EXECUTE FUNCTION guard_unresolved_escalation();
