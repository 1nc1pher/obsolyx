BEGIN;

CREATE TABLE IF NOT EXISTS returns (
  return_id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(order_id) ON DELETE CASCADE,
  return_reason TEXT,
  return_status VARCHAR(50) DEFAULT 'requested',
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS return_items (
  return_item_id SERIAL PRIMARY KEY,
  return_id INTEGER REFERENCES returns(return_id) ON DELETE CASCADE,
  order_item_id INTEGER REFERENCES order_items(order_item_id),
  requested_quantity INTEGER NOT NULL DEFAULT 1,
  reason TEXT,
  condition VARCHAR(50),
  CONSTRAINT return_items_requested_quantity_chk CHECK (requested_quantity >= 1),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
  notification_id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE returns
  ADD COLUMN IF NOT EXISTS requested_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS customer_message TEXT,
  ADD COLUMN IF NOT EXISTS admin_message TEXT,
  ADD COLUMN IF NOT EXISTS admin_action VARCHAR(50) DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS replacement_product_id INTEGER REFERENCES products(product_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS resolved_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP;

UPDATE returns
SET customer_message = COALESCE(NULLIF(TRIM(customer_message), ''), return_reason)
WHERE customer_message IS NULL OR LENGTH(TRIM(customer_message)) = 0;

UPDATE returns
SET admin_action = COALESCE(NULLIF(TRIM(admin_action), ''), 'pending')
WHERE admin_action IS NULL OR LENGTH(TRIM(admin_action)) = 0;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE table_name = 'returns'
      AND constraint_name = 'returns_admin_action_chk'
  ) THEN
    ALTER TABLE returns DROP CONSTRAINT returns_admin_action_chk;
  END IF;
END $$;

ALTER TABLE returns
  ADD CONSTRAINT returns_admin_action_chk
  CHECK (admin_action IN ('pending', 'cancel_delivery', 'replace_product', 'rejected'));

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS related_order_id INTEGER REFERENCES orders(order_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS related_return_id INTEGER REFERENCES returns(return_id) ON DELETE SET NULL;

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

CREATE INDEX IF NOT EXISTS idx_returns_order_status ON returns(order_id, return_status);
CREATE INDEX IF NOT EXISTS idx_returns_requested_by ON returns(requested_by);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);

COMMIT;
