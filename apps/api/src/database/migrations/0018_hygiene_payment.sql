-- Fumigation and hygiene quotes can be paid from the wallet. A cancelled paid request is refunded to the wallet.
ALTER TABLE hygiene_requests ADD COLUMN paid_minor integer CHECK(paid_minor IS NULL OR paid_minor > 0);
ALTER TABLE hygiene_requests ADD COLUMN paid_at timestamptz;
ALTER TABLE hygiene_requests ADD COLUMN refunded_at timestamptz;
ALTER TABLE hygiene_requests ADD CONSTRAINT hygiene_paid_pair CHECK((paid_minor IS NULL) = (paid_at IS NULL));
ALTER TABLE hygiene_requests ADD CONSTRAINT hygiene_refund_after_pay CHECK(refunded_at IS NULL OR paid_at IS NOT NULL);
