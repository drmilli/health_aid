-- Email updates are on unless the patient turns them off. Messages stay generic ("Health Aid update").
ALTER TABLE notification_preferences ALTER COLUMN email SET DEFAULT true;
-- Rows still at version 1 were created with the old defaults and never saved by their owner.
UPDATE notification_preferences SET email=true, version=version+1 WHERE version=1 AND NOT email;
