-- Which payment provider took each wallet top-up. Existing top-ups were all Paystack.
ALTER TABLE wallet_topups ADD COLUMN provider text NOT NULL DEFAULT 'paystack' CHECK (provider IN ('paystack','whop'));
