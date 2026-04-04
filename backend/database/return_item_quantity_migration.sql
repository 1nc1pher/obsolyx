BEGIN;

ALTER TABLE return_items
  ADD COLUMN IF NOT EXISTS requested_quantity INTEGER NOT NULL DEFAULT 1;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_name = 'return_items'
      AND constraint_name = 'return_items_requested_quantity_chk'
  ) THEN
    ALTER TABLE return_items
      ADD CONSTRAINT return_items_requested_quantity_chk CHECK (requested_quantity >= 1);
  END IF;
END $$;

COMMIT;
