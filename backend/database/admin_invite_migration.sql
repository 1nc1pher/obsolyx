-- ═══════════════════════════════════════════════════════════════════════════════
-- Admin Invite System Migration
-- 
-- 1. Adds 'super_admin' role (role_id = 3)
-- 2. Creates admin_invites table for secure, single-use, time-sensitive invite links
-- ═══════════════════════════════════════════════════════════════════════════════

BEGIN;

-- Add super_admin role
INSERT INTO roles (role_name) VALUES ('super_admin') ON CONFLICT (role_name) DO NOTHING;

-- Admin invites table
-- Stores invite tokens sent by super admins to provision new admin accounts.
-- Tokens are hashed (SHA-256) before storage — raw token is only in the email link.
CREATE TABLE IF NOT EXISTS admin_invites (
    invite_id       SERIAL PRIMARY KEY,
    email           VARCHAR(255) NOT NULL,
    invite_token    VARCHAR(255) NOT NULL,                  -- SHA-256 hashed token
    role_id         INTEGER NOT NULL DEFAULT 2 REFERENCES roles(role_id),
    invited_by      INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    status          VARCHAR(20) DEFAULT 'pending',          -- pending | accepted | expired | revoked
    expires_at      TIMESTAMP NOT NULL,
    accepted_at     TIMESTAMP,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_invite_status CHECK (status IN ('pending', 'accepted', 'expired', 'revoked'))
);

-- Index for fast token lookup
CREATE INDEX IF NOT EXISTS idx_admin_invites_token ON admin_invites(invite_token);
CREATE INDEX IF NOT EXISTS idx_admin_invites_email ON admin_invites(email);

-- Add reset_token columns to users if they don't exist (needed for forgot-password)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='reset_token') THEN
    ALTER TABLE users ADD COLUMN reset_token VARCHAR(255);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='reset_token_expires') THEN
    ALTER TABLE users ADD COLUMN reset_token_expires TIMESTAMP;
  END IF;
END$$;

COMMIT;
