-- ═══════════════════════════════════════════════════════════════════════════════
-- Review System Enhancement Migration
-- Adds review_images table, updates reviews table, adds indexes
-- Run: psql -U postgres -d obsolyx -f review_system_migration.sql
-- ═══════════════════════════════════════════════════════════════════════════════

-- 1. Add order_item_id to reviews (links review to specific purchase)
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS order_item_id INTEGER REFERENCES order_items(order_item_id) ON DELETE SET NULL;

-- 2. Create review_images table
CREATE TABLE IF NOT EXISTS review_images (
    image_id SERIAL PRIMARY KEY,
    review_id INTEGER NOT NULL REFERENCES reviews(review_id) ON DELETE CASCADE,
    image_url VARCHAR(500) NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_review_images_review ON review_images(review_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_verified ON reviews(is_verified_purchase);

-- 4. Unique constraint: one review per user per product
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_reviews_user_product'
  ) THEN
    ALTER TABLE reviews ADD CONSTRAINT uq_reviews_user_product UNIQUE (user_id, product_id);
  END IF;
END $$;

-- 5. Mark existing reviews as verified if the user actually bought the product
UPDATE reviews r
SET is_verified_purchase = TRUE
WHERE EXISTS (
    SELECT 1
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.order_id
    WHERE o.user_id = r.user_id
      AND oi.product_id = r.product_id
      AND o.order_status IN ('delivered', 'shipped', 'processing', 'completed')
);

SELECT 'Review system migration complete' AS status;
