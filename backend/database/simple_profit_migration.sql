-- Simple profit analytics migration
-- Adds a constant product purchase cost and order-item cost snapshot.

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS purchase_cost DECIMAL(10, 2) NOT NULL DEFAULT 0;

ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS unit_cost_at_purchase DECIMAL(10, 2);

-- Conservative bootstrap for existing catalog data.
-- Admins can update purchase_cost per product after migration.
UPDATE products
SET purchase_cost = base_price
WHERE purchase_cost = 0;

-- Backfill existing order items from current product purchase cost where possible.
UPDATE order_items oi
SET unit_cost_at_purchase = p.purchase_cost
FROM products p
WHERE oi.product_id = p.product_id
  AND oi.unit_cost_at_purchase IS NULL;
