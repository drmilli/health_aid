CREATE TABLE notification_preferences (
 user_id uuid PRIMARY KEY REFERENCES users(id), email boolean NOT NULL DEFAULT false, sms boolean NOT NULL DEFAULT false, push boolean NOT NULL DEFAULT false, version integer NOT NULL DEFAULT 1
);
CREATE TABLE push_subscriptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), endpoint text NOT NULL UNIQUE, p256dh text NOT NULL, auth text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), dedupe_key text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz, UNIQUE(user_id,dedupe_key)
);
CREATE TABLE notification_deliveries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), notification_id uuid NOT NULL REFERENCES notifications(id), channel text NOT NULL CHECK(channel IN ('email','sms','push')),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','accepted','failed','skipped')), attempts integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(), accepted_at timestamptz, provider_reference text, UNIQUE(notification_id,channel)
);
CREATE INDEX notification_pending ON notification_deliveries(next_attempt_at) WHERE state='pending';
CREATE TABLE support_tickets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), request_key uuid NOT NULL,
 category text NOT NULL CHECK(category IN ('account','booking','payment','technical','complaint')), subject text NOT NULL,
 state text NOT NULL DEFAULT 'open' CHECK(state IN ('open','in_progress','escalated','resolved','closed')), assigned_to uuid REFERENCES users(id),
 version integer NOT NULL DEFAULT 1, evidence_reference text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,request_key)
);
CREATE TABLE support_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ticket_id uuid NOT NULL REFERENCES support_tickets(id), sender_id uuid NOT NULL REFERENCES users(id),
 request_key uuid NOT NULL, body text NOT NULL CHECK(length(body) BETWEEN 1 AND 4000), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(ticket_id,sender_id,request_key)
);
CREATE TABLE help_articles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, body text NOT NULL, published boolean NOT NULL DEFAULT false, version integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE admin_actions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), actor_id uuid NOT NULL REFERENCES users(id), target_user_id uuid REFERENCES users(id), action text NOT NULL, evidence_reference text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE pharmacist_scopes (
 user_id uuid NOT NULL REFERENCES users(id), organization_id uuid NOT NULL REFERENCES organizations(id), enabled boolean NOT NULL DEFAULT false,
 licence_reference text NOT NULL, expires_at timestamptz NOT NULL, PRIMARY KEY(user_id,organization_id)
);
CREATE TABLE pharmacy_products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), sku text NOT NULL,
 name text NOT NULL, strength text NOT NULL, prescription_required boolean NOT NULL, restricted boolean NOT NULL DEFAULT false, cold_chain boolean NOT NULL DEFAULT false,
 price_minor integer NOT NULL CHECK(price_minor>0), currency text NOT NULL DEFAULT 'NGN' CHECK(currency='NGN'), stock integer NOT NULL CHECK(stock>=0), active boolean NOT NULL DEFAULT false,
 version integer NOT NULL DEFAULT 1, UNIQUE(organization_id,sku)
);
CREATE TABLE pharmacy_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), patient_user_id uuid NOT NULL REFERENCES users(id), organization_id uuid NOT NULL REFERENCES organizations(id),
 request_key uuid NOT NULL, mode text NOT NULL CHECK(mode IN ('pickup','delivery')), address text,
 state text NOT NULL DEFAULT 'submitted' CHECK(state IN ('submitted','verified','rejected','cancelled','ready','dispatched','completed')),
 total_minor integer NOT NULL CHECK(total_minor>0), currency text NOT NULL DEFAULT 'NGN' CHECK(currency='NGN'), version integer NOT NULL DEFAULT 1,
 prescription_consultation_id uuid REFERENCES consultations(id), prescription_artifact_id uuid REFERENCES clinical_artifacts(id),
 reviewed_by uuid REFERENCES users(id), review_reference text, reviewed_at timestamptz,
 payment_reference text UNIQUE, payment_verified_by uuid REFERENCES users(id), paid_at timestamptz, tracking_reference text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(patient_user_id,request_key),
 CHECK(mode='pickup' OR length(address)>0)
);
CREATE TABLE pharmacy_order_items (
 order_id uuid NOT NULL REFERENCES pharmacy_orders(id), product_id uuid NOT NULL REFERENCES pharmacy_products(id), name text NOT NULL, strength text NOT NULL,
 quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 100), price_minor integer NOT NULL CHECK(price_minor>0), prescription_required boolean NOT NULL, PRIMARY KEY(order_id,product_id)
);
CREATE TABLE pharmacy_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES pharmacy_orders(id), state text NOT NULL, actor_id uuid NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE audit_events DROP CONSTRAINT audit_events_resource_type_check;
ALTER TABLE audit_events ADD CONSTRAINT audit_events_resource_type_check CHECK(resource_type IN
 ('user','consent','record','attachment','chat','summary','notification','provider','partner','membership','service','slot','booking','consultation','intake','clinical_artifact','payment','settlement','safety','support','pharmacy','admin'));

CREATE UNIQUE INDEX prescription_single_dispensing ON pharmacy_orders(prescription_artifact_id) WHERE prescription_artifact_id IS NOT NULL AND state NOT IN ('rejected','cancelled');
ALTER TABLE payments ALTER COLUMN booking_id DROP NOT NULL;
ALTER TABLE payments ADD COLUMN pharmacy_order_id uuid UNIQUE REFERENCES pharmacy_orders(id);
ALTER TABLE payments ADD CONSTRAINT payment_target CHECK((booking_id IS NOT NULL)::int+(pharmacy_order_id IS NOT NULL)::int=1);

CREATE TABLE booking_reminders (booking_id uuid NOT NULL REFERENCES bookings(id),version integer NOT NULL,PRIMARY KEY(booking_id,version));
