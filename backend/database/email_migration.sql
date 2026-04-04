-- Migration: Add password reset token columns to users table
-- Run: psql -U postgres -d obsolyx -f database/email_migration.sql

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255),
  ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMP;

-- Index for fast token lookup during password reset
CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users (reset_token)
  WHERE reset_token IS NOT NULL;
