-- Migration: Add delivery role and order delivery workflow fields
-- Safe to run multiple times.

BEGIN;

-- Fix roles sequence in case it is behind existing rows.
SELECT setval(
	pg_get_serial_sequence('roles', 'role_id'),
	COALESCE((SELECT MAX(role_id) FROM roles), 1),
	true
);

-- Ensure required roles exist.
INSERT INTO roles (role_name) VALUES ('buyer') ON CONFLICT (role_name) DO NOTHING;
INSERT INTO roles (role_name) VALUES ('admin') ON CONFLICT (role_name) DO NOTHING;
INSERT INTO roles (role_name) VALUES ('super_admin') ON CONFLICT (role_name) DO NOTHING;
INSERT INTO roles (role_name) VALUES ('delivery_man') ON CONFLICT (role_name) DO NOTHING;

-- Keep backward compatibility for older databases that still use role_name = 'user'.
-- If both roles exist, remap users to buyer and remove legacy user role.
DO $$
DECLARE
	v_user_role_id INTEGER;
	v_buyer_role_id INTEGER;
BEGIN
	SELECT role_id INTO v_user_role_id FROM roles WHERE role_name = 'user' LIMIT 1;
	SELECT role_id INTO v_buyer_role_id FROM roles WHERE role_name = 'buyer' LIMIT 1;

	IF v_user_role_id IS NOT NULL AND v_buyer_role_id IS NOT NULL THEN
		UPDATE users SET role_id = v_buyer_role_id WHERE role_id = v_user_role_id;
		DELETE FROM roles WHERE role_id = v_user_role_id;
	ELSIF v_user_role_id IS NOT NULL AND v_buyer_role_id IS NULL THEN
		UPDATE roles SET role_name = 'buyer' WHERE role_id = v_user_role_id;
	END IF;
END $$;

-- Add delivery workflow fields to orders.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_person_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee DECIMAL(10, 2) DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_commission DECIMAL(10, 2) DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_tracking_id VARCHAR(40);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_picked_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_confirmed_at TIMESTAMP;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_payment_status VARCHAR(50) DEFAULT 'pending';

-- Backfill new values for existing rows.
UPDATE orders
SET order_tracking_id = CONCAT(
	'OBS-',
	TO_CHAR(COALESCE(created_at, CURRENT_TIMESTAMP), 'YYYYMMDD'),
	'-',
	LPAD(order_id::TEXT, 8, '0')
)
WHERE order_tracking_id IS NULL OR TRIM(order_tracking_id) = '';

UPDATE orders
SET delivery_fee = GREATEST(COALESCE(shipping_cost, 0), 10)
WHERE delivery_fee IS NULL OR delivery_fee <= 0;

UPDATE orders
SET delivery_commission = ROUND(COALESCE(subtotal, 0) * 0.05, 2)
WHERE delivery_commission IS NULL OR delivery_commission <= 0;

-- Guarantee generated tracking IDs for new rows.
CREATE OR REPLACE FUNCTION set_order_tracking_id()
RETURNS TRIGGER AS $$
BEGIN
	IF NEW.order_id IS NULL THEN
		NEW.order_id := nextval(pg_get_serial_sequence('orders', 'order_id'));
	END IF;

	IF NEW.order_tracking_id IS NULL OR LENGTH(TRIM(NEW.order_tracking_id)) = 0 THEN
		NEW.order_tracking_id := CONCAT(
			'OBS-',
			TO_CHAR(COALESCE(NEW.created_at, CURRENT_TIMESTAMP), 'YYYYMMDD'),
			'-',
			LPAD(COALESCE(NEW.order_id, 0)::TEXT, 8, '0')
		);
	END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_set_order_tracking_id ON orders;
CREATE TRIGGER trg_set_order_tracking_id
BEFORE INSERT ON orders
FOR EACH ROW
EXECUTE FUNCTION set_order_tracking_id();

ALTER TABLE orders ALTER COLUMN order_tracking_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_delivery_person ON orders(delivery_person_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tracking_id ON orders(order_tracking_id);

COMMIT;
