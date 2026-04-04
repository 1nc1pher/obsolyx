-- Migration: return delivery assignments support
-- Safe to run multiple times.

BEGIN;

ALTER TABLE returns
  ADD COLUMN IF NOT EXISTS delivery_person_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL;

ALTER TABLE returns
  ADD COLUMN IF NOT EXISTS delivery_assigned_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_returns_delivery_person
  ON returns(delivery_person_id);

CREATE INDEX IF NOT EXISTS idx_returns_status_delivery
  ON returns(return_status, delivery_person_id);

COMMIT;
