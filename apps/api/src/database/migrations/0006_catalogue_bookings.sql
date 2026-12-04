CREATE TABLE directory_services (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), provider_id uuid NOT NULL REFERENCES provider_profiles(id),
 organization_id uuid NOT NULL REFERENCES partner_profiles(organization_id),
 name text NOT NULL, description text NOT NULL, preparation text NOT NULL,
 mode text NOT NULL CHECK(mode IN ('in_person','telehealth')), category text NOT NULL CHECK(category IN ('clinical','wellness')),
 price_minor integer NOT NULL CHECK(price_minor>=0), currency text NOT NULL DEFAULT 'NGN' CHECK(currency='NGN'),
 duration_minutes integer NOT NULL CHECK(duration_minutes BETWEEN 5 AND 480),
 hold_minutes integer NOT NULL CHECK(hold_minutes BETWEEN 1 AND 30),
 cancellation_notice_minutes integer NOT NULL CHECK(cancellation_notice_minutes>=0),
 reschedule_notice_minutes integer NOT NULL CHECK(reschedule_notice_minutes>=0),
 active boolean NOT NULL DEFAULT false, version integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE VIEW bookable_services AS SELECT s.*,p.display_name AS provider_name,p.specialty,p.languages,o.name AS partner_name,pp.city,pp.state
 FROM directory_services s JOIN provider_profiles p ON p.id=s.provider_id
 JOIN partner_profiles pp ON pp.organization_id=s.organization_id JOIN organizations o ON o.id=s.organization_id
 JOIN users u ON u.id=p.user_id
 WHERE s.active AND p.status='verified' AND p.verification_expires_at>now() AND p.licence_expires_on>CURRENT_DATE
 AND pp.status='verified' AND pp.verification_expires_at>now() AND u.status='active'
 AND EXISTS(SELECT 1 FROM user_roles ur WHERE ur.user_id=u.id AND ur.role='provider')
 AND EXISTS(SELECT 1 FROM organization_memberships m JOIN organization_membership_roles mr ON mr.organization_id=m.organization_id AND mr.user_id=m.user_id
 WHERE m.organization_id=s.organization_id AND m.user_id=p.user_id AND m.status='active' AND mr.role='provider');
CREATE TABLE appointment_slots (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), service_id uuid NOT NULL REFERENCES directory_services(id),
 provider_id uuid NOT NULL REFERENCES provider_profiles(id), starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL,
 enabled boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), CHECK(ends_at>starts_at),
 UNIQUE(provider_id,starts_at)
);
CREATE INDEX slots_service_time ON appointment_slots(service_id,starts_at);
CREATE TABLE bookings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), patient_user_id uuid NOT NULL REFERENCES users(id),
 slot_id uuid NOT NULL REFERENCES appointment_slots(id), idempotency_key uuid NOT NULL,
 status text NOT NULL CHECK(status IN ('held','confirmed','cancelled','expired')),
 hold_expires_at timestamptz NOT NULL, price_minor integer NOT NULL CHECK(price_minor>=0), currency text NOT NULL CHECK(currency='NGN'),
 cancellation_notice_minutes integer NOT NULL, reschedule_notice_minutes integer NOT NULL,
 version integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(patient_user_id,idempotency_key)
);
CREATE UNIQUE INDEX booking_slot_occupied ON bookings(slot_id) WHERE status IN ('held','confirmed');
CREATE INDEX bookings_patient ON bookings(patient_user_id,created_at DESC);
CREATE TABLE booking_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), booking_id uuid NOT NULL REFERENCES bookings(id),
 type text NOT NULL CHECK(type IN ('confirmed','cancelled','rescheduled')),
 created_at timestamptz NOT NULL DEFAULT now(), processed_at timestamptz
);
ALTER TABLE audit_events DROP CONSTRAINT audit_events_resource_type_check;
ALTER TABLE audit_events ADD CONSTRAINT audit_events_resource_type_check CHECK(resource_type IN
 ('user','consent','record','attachment','chat','summary','notification','provider','partner','membership','service','slot','booking'));
