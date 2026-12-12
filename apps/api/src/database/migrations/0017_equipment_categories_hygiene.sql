-- Equipment products get a category so patients can browse the equipment hub by need.
ALTER TABLE equipment_products ADD COLUMN category text NOT NULL DEFAULT 'other'
 CHECK(category IN ('mobility','monitoring','respiratory','beds_furniture','consumables','hygiene_supplies','mother_baby','other'));

-- Fumigation and hygiene services: the patient describes the job, staff reply with a quote and a date.
CREATE TABLE hygiene_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 patient_user_id uuid NOT NULL REFERENCES users(id),
 request_key uuid NOT NULL,
 service text NOT NULL CHECK(service IN ('fumigation','pest_control','disinfection','deep_cleaning','medical_waste','water_tank')),
 property text NOT NULL CHECK(property IN ('home','office','clinic','school','warehouse','other')),
 rooms integer NOT NULL CHECK(rooms BETWEEN 1 AND 500),
 address text NOT NULL CHECK(char_length(address) BETWEEN 5 AND 500),
 city text NOT NULL CHECK(char_length(city) BETWEEN 2 AND 80),
 preferred_date date NOT NULL,
 time_window text NOT NULL CHECK(time_window IN ('morning','afternoon','evening','any')),
 notes text CHECK(notes IS NULL OR char_length(notes) <= 1000),
 state text NOT NULL DEFAULT 'submitted' CHECK(state IN ('submitted','quoted','scheduled','completed','cancelled')),
 quote_minor integer CHECK(quote_minor IS NULL OR quote_minor > 0),
 scheduled_for timestamptz,
 staff_note text CHECK(staff_note IS NULL OR char_length(staff_note) <= 1000),
 version integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(patient_user_id, request_key)
);
CREATE INDEX hygiene_requests_patient ON hygiene_requests(patient_user_id, created_at DESC);
CREATE INDEX hygiene_requests_state ON hygiene_requests(state, created_at);

ALTER TABLE audit_events DROP CONSTRAINT audit_events_resource_type_check;
ALTER TABLE audit_events ADD CONSTRAINT audit_events_resource_type_check CHECK(resource_type IN ('user','consent','record','attachment','chat','summary','notification','provider','partner','membership','service','slot','booking','consultation','intake','clinical_artifact','payment','settlement','safety','support','pharmacy','admin','diagnostic','preventive','wallet','logistics','specialty','equipment','review','business','ai','hygiene'));
