CREATE TABLE specialty_intake_forms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), specialty text NOT NULL, version text NOT NULL, fields jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(specialty,version)
);
CREATE TABLE consultations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), patient_user_id uuid NOT NULL REFERENCES users(id), provider_user_id uuid NOT NULL REFERENCES users(id),
 service_id uuid NOT NULL REFERENCES directory_services(id), booking_id uuid UNIQUE REFERENCES bookings(id),
 request_key uuid NOT NULL, state text NOT NULL DEFAULT 'queued' CHECK(state IN ('queued','waiting','active','completed','cancelled')),
 mode text NOT NULL CHECK(mode IN ('video','audio','chat')), version integer NOT NULL DEFAULT 1,
 intake_form_id uuid NOT NULL REFERENCES specialty_intake_forms(id), intake_answers jsonb NOT NULL,
 consent_id uuid NOT NULL REFERENCES consents(id), room_name uuid NOT NULL DEFAULT gen_random_uuid(),
 media_created boolean NOT NULL DEFAULT false, patient_room_identity uuid NOT NULL DEFAULT gen_random_uuid(), provider_room_identity uuid NOT NULL DEFAULT gen_random_uuid(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '12 hours', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(patient_user_id,request_key)
);
CREATE INDEX consultation_queue ON consultations(provider_user_id,state,created_at);
CREATE UNIQUE INDEX clinician_one_live_consultation ON consultations(provider_user_id) WHERE state IN ('waiting','active');
CREATE TABLE consultation_presence (
 consultation_id uuid NOT NULL REFERENCES consultations(id), user_id uuid NOT NULL REFERENCES users(id),
 connection text NOT NULL CHECK(connection IN ('connected','reconnecting','disconnected')), mode text NOT NULL CHECK(mode IN ('video','audio','chat')),
 updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(consultation_id,user_id)
);
CREATE TABLE consultation_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), consultation_id uuid NOT NULL REFERENCES consultations(id), sender_user_id uuid NOT NULL REFERENCES users(id),
 client_message_id uuid NOT NULL, body text NOT NULL CHECK(length(body) BETWEEN 1 AND 4000), created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(consultation_id,sender_user_id,client_message_id)
);
CREATE TABLE clinical_artifacts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), consultation_id uuid NOT NULL REFERENCES consultations(id),
 kind text NOT NULL CHECK(kind IN ('note','summary','care_plan','follow_up','prescription','test_request','referral')),
 content jsonb NOT NULL, status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','reviewed')),
 version integer NOT NULL DEFAULT 1, author_user_id uuid NOT NULL REFERENCES users(id), reviewed_by uuid REFERENCES users(id),
 reviewed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX clinical_artifacts_consultation ON clinical_artifacts(consultation_id,created_at);
CREATE TABLE prescribing_scopes (
 provider_user_id uuid PRIMARY KEY REFERENCES users(id), enabled boolean NOT NULL DEFAULT false, evidence_reference text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE prescribing_formulary (
 code text PRIMARY KEY, name text NOT NULL, strength text NOT NULL, enabled boolean NOT NULL DEFAULT false,
 evidence_reference text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE media_room_closures (
 room_name uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), processed_at timestamptz
);
CREATE FUNCTION queue_revoked_consultation_rooms() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.revoked_at IS NOT NULL THEN
 INSERT INTO media_room_closures(room_name) SELECT room_name FROM consultations WHERE consent_id=NEW.id
 OR (NEW.type='data_processing' AND patient_user_id=NEW.patient_user_id) ON CONFLICT(room_name) DO UPDATE SET processed_at=NULL;
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER consent_media_revocation AFTER UPDATE OF revoked_at ON consents FOR EACH ROW EXECUTE FUNCTION queue_revoked_consultation_rooms();
ALTER TABLE audit_events DROP CONSTRAINT audit_events_resource_type_check;
ALTER TABLE audit_events ADD CONSTRAINT audit_events_resource_type_check CHECK(resource_type IN
 ('user','consent','record','attachment','chat','summary','notification','provider','partner','membership','service','slot','booking','consultation','intake','clinical_artifact'));

CREATE FUNCTION guard_consultation_booking_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (NEW.slot_id<>OLD.slot_id OR (NEW.status<>OLD.status AND NEW.status<>'confirmed')) AND EXISTS(
 SELECT 1 FROM consultations WHERE booking_id=OLD.id AND state IN ('queued','waiting','active')) THEN
 RAISE EXCEPTION 'Active consultation prevents booking changes' USING ERRCODE='23514';
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER consultation_booking_guard BEFORE UPDATE OF slot_id,status ON bookings FOR EACH ROW EXECUTE FUNCTION guard_consultation_booking_change();

CREATE TABLE consultation_clinician_locks (user_id uuid PRIMARY KEY REFERENCES users(id));
