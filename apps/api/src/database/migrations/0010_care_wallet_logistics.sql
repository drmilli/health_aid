CREATE TABLE care_offerings (
 service_id uuid PRIMARY KEY REFERENCES directory_services(id), kind text NOT NULL CHECK(kind IN ('laboratory','imaging','vaccination','screening','dental','eye','wellness')),
 mode text NOT NULL CHECK(mode IN ('centre','home')), instructions text NOT NULL, active boolean NOT NULL DEFAULT false, version integer NOT NULL DEFAULT 1
);
CREATE TABLE diagnostic_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), booking_id uuid NOT NULL UNIQUE REFERENCES bookings(id), patient_user_id uuid NOT NULL REFERENCES users(id),
 provider_user_id uuid NOT NULL REFERENCES users(id), organization_id uuid NOT NULL REFERENCES organizations(id), service_id uuid NOT NULL REFERENCES care_offerings(service_id),
 request_key uuid NOT NULL, mode text NOT NULL CHECK(mode IN ('centre','home')), address text, area text,
 consent_active boolean NOT NULL DEFAULT true, consent_expires_at timestamptz NOT NULL, state text NOT NULL DEFAULT 'booked' CHECK(state IN ('booked','received','released','cancelled')),
 version integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(patient_user_id,request_key),
 CHECK(mode='centre' OR (address IS NOT NULL AND area IS NOT NULL))
);
CREATE TABLE diagnostic_results (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES diagnostic_orders(id), revision integer NOT NULL,
 content jsonb NOT NULL, critical boolean NOT NULL, escalation_reference text, correction_reason text,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','released','superseded')), created_by uuid NOT NULL REFERENCES users(id),
 released_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(order_id,revision)
);
CREATE UNIQUE INDEX diagnostic_one_draft ON diagnostic_results(order_id) WHERE status='draft';
CREATE UNIQUE INDEX diagnostic_one_release ON diagnostic_results(order_id) WHERE status='released';
CREATE TABLE preventive_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), booking_id uuid NOT NULL UNIQUE REFERENCES bookings(id), patient_user_id uuid NOT NULL REFERENCES users(id),
 provider_user_id uuid NOT NULL REFERENCES users(id), kind text NOT NULL, details jsonb NOT NULL, due_at timestamptz, reminded_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE wallet_policies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), enabled boolean NOT NULL DEFAULT false, max_balance_minor integer NOT NULL CHECK(max_balance_minor BETWEEN 1 AND 2000000000),
 max_transaction_minor integer NOT NULL CHECK(max_transaction_minor BETWEEN 1 AND max_balance_minor), evidence_reference text NOT NULL,
 created_by uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE wallet_accounts (user_id uuid PRIMARY KEY REFERENCES users(id), frozen boolean NOT NULL DEFAULT false);
CREATE TABLE wallet_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES wallet_accounts(user_id), amount_minor integer NOT NULL CHECK(amount_minor<>0),
 kind text NOT NULL CHECK(kind IN ('topup','purchase','refund','promotion')), reference uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(kind,reference)
);
CREATE INDEX wallet_history ON wallet_entries(user_id,created_at,id);
CREATE FUNCTION immutable_wallet_entry() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Wallet entries are immutable' USING ERRCODE='23514'; END $$;
CREATE TRIGGER wallet_immutable BEFORE UPDATE OR DELETE ON wallet_entries FOR EACH ROW EXECUTE FUNCTION immutable_wallet_entry();
CREATE TABLE wallet_topups (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), request_key uuid NOT NULL, amount_minor integer NOT NULL CHECK(amount_minor>0),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','credited','review_required')), checkout_url text, external_reference text UNIQUE, next_check_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,request_key)
);
CREATE TABLE wallet_promotions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), request_key uuid NOT NULL UNIQUE, amount_minor integer NOT NULL CHECK(amount_minor>0),
 proposed_by uuid NOT NULL REFERENCES users(id), approved_by uuid REFERENCES users(id), evidence_reference text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE payments DROP CONSTRAINT payments_provider_check;
ALTER TABLE payments ADD CONSTRAINT payments_provider_check CHECK(provider IN ('paystack','whop','wallet'));
CREATE TABLE logistics_operators (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid REFERENCES organizations(id), name text NOT NULL, kind text NOT NULL CHECK(kind IN ('internal','partner')),
 owner_user_id uuid NOT NULL REFERENCES users(id), areas text[] NOT NULL, services text[] NOT NULL, enabled boolean NOT NULL DEFAULT false,
 evidence_reference text NOT NULL, version integer NOT NULL DEFAULT 1, CHECK((kind='internal')=(organization_id IS NULL))
);
CREATE TABLE logistics_staff (
 operator_id uuid NOT NULL REFERENCES logistics_operators(id), user_id uuid NOT NULL REFERENCES users(id), clinical boolean NOT NULL DEFAULT false,
 enabled boolean NOT NULL DEFAULT false, expires_at timestamptz NOT NULL, evidence_reference text NOT NULL, PRIMARY KEY(operator_id,user_id)
);
CREATE TABLE logistics_tasks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), patient_user_id uuid NOT NULL REFERENCES users(id), pharmacy_order_id uuid UNIQUE REFERENCES pharmacy_orders(id), diagnostic_order_id uuid UNIQUE REFERENCES diagnostic_orders(id),
 kind text NOT NULL CHECK(kind IN ('delivery','collection')), address text NOT NULL, facility_address text NOT NULL, scheduled_at timestamptz, area text NOT NULL,
 state text NOT NULL DEFAULT 'requested' CHECK(state IN ('requested','assigned','accepted','in_transit','completed','failed','cancelled')),
 operator_id uuid REFERENCES logistics_operators(id), assignee_user_id uuid REFERENCES users(id), version integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now(), CHECK((pharmacy_order_id IS NULL)<>(diagnostic_order_id IS NULL))
);
CREATE TABLE logistics_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_id uuid NOT NULL REFERENCES logistics_tasks(id), actor_user_id uuid NOT NULL REFERENCES users(id),
 state text NOT NULL, evidence_reference text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE audit_events DROP CONSTRAINT audit_events_resource_type_check;
ALTER TABLE audit_events ADD CONSTRAINT audit_events_resource_type_check CHECK(resource_type IN
 ('user','consent','record','attachment','chat','summary','notification','provider','partner','membership','service','slot','booking','consultation','intake','clinical_artifact','payment','settlement','safety','support','pharmacy','admin','diagnostic','preventive','wallet','logistics'));

CREATE TABLE diagnostic_files (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES diagnostic_orders(id), uploaded_by uuid NOT NULL REFERENCES users(id),
 request_key uuid NOT NULL, purpose text NOT NULL CHECK(purpose IN ('request','result')), sha256 text NOT NULL, bytes integer NOT NULL CHECK(bytes BETWEEN 1 AND 10485760),
 content_type text NOT NULL CHECK(content_type IN ('application/pdf','image/jpeg','image/png')), public_id text NOT NULL UNIQUE,
 status text NOT NULL DEFAULT 'uploading' CHECK(status IN ('uploading','clean','rejected','deleted')), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(uploaded_by,request_key)
);
CREATE TABLE diagnostic_result_files (result_id uuid NOT NULL REFERENCES diagnostic_results(id),file_id uuid NOT NULL REFERENCES diagnostic_files(id),PRIMARY KEY(result_id,file_id));
CREATE FUNCTION guard_diagnostic_reschedule() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NEW.slot_id<>OLD.slot_id AND EXISTS(SELECT 1 FROM diagnostic_orders WHERE booking_id=OLD.id) THEN
 RAISE EXCEPTION 'Diagnostic order requires a new booking' USING ERRCODE='23514'; END IF; RETURN NEW;
END $$;
CREATE TRIGGER diagnostic_booking_guard BEFORE UPDATE OF slot_id ON bookings FOR EACH ROW EXECUTE FUNCTION guard_diagnostic_reschedule();
