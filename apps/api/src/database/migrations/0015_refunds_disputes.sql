-- Refunds sent through the payment provider, and card disputes (chargebacks) raised by patients' banks.

-- 'processing': sent to the provider and waiting for it to finish. 'failed': the provider refused it.
ALTER TABLE refund_requests DROP CONSTRAINT refund_requests_status_check;
ALTER TABLE refund_requests ADD CONSTRAINT refund_requests_status_check
  CHECK (status IN ('requested','approved','rejected','processing','completed','failed'));
ALTER TABLE refund_requests
  ADD COLUMN amount_minor integer CHECK (amount_minor > 0),
  ADD COLUMN provider_refund_id text,
  ADD COLUMN completed_by uuid REFERENCES users(id),
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN version integer NOT NULL DEFAULT 1;
CREATE UNIQUE INDEX refund_requests_provider_refund ON refund_requests(provider_refund_id) WHERE provider_refund_id IS NOT NULL;

-- Extra webhook details kept for staff (e.g. a dispute's deadline). Never card or personal data.
ALTER TABLE payment_events ADD COLUMN detail jsonb;

CREATE TABLE payment_disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES payments(id),
  provider text NOT NULL CHECK (provider IN ('paystack','whop')),
  provider_dispute_id text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','won','lost')),
  category text,
  due_at timestamptz,
  resolution_reference text,
  resolved_by uuid REFERENCES users(id),
  resolved_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_dispute_id)
);
CREATE INDEX payment_disputes_open ON payment_disputes(status, due_at);
