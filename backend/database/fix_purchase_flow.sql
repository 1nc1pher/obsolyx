-- Migration script to fix purchase and payment flow
-- Run this script to update the database schema

-- 1. Add payment_method column to payments table
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50) DEFAULT 'cash_on_delivery';

-- 2. Rename status to payment_status in payments table (if it exists)
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' AND column_name = 'status'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'payments' AND column_name = 'payment_status'
    ) THEN
        ALTER TABLE payments RENAME COLUMN status TO payment_status;
    END IF;
END $$;

-- 3. Ensure payment_status column exists in payments table
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'pending';

-- Show current payments table structure
SELECT column_name, data_type, column_default, is_nullable
FROM information_schema.columns
WHERE table_name = 'payments'
ORDER BY ordinal_position;
