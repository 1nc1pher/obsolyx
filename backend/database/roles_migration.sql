-- Migration Script: Add Roles Table and Update Users Table
-- Purpose: Replace is_admin boolean with role-based system for better scalability
-- Date: February 2, 2026

-- Step 1: Create roles table
CREATE TABLE IF NOT EXISTS roles (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR(50) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Step 2: Insert default roles
INSERT INTO roles (role_name) VALUES ('user'), ('admin') 
ON CONFLICT (role_name) DO NOTHING;

-- Step 3: Add role_id column to users table (temporarily nullable)
ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id INTEGER;

-- Step 4: Migrate existing data
-- Set role_id = 2 (admin) for users where is_admin = TRUE
UPDATE users SET role_id = 2 WHERE is_admin = TRUE;

-- Set role_id = 1 (user) for users where is_admin = FALSE or NULL
UPDATE users SET role_id = 1 WHERE is_admin = FALSE OR is_admin IS NULL;

-- Step 5: Add foreign key constraint
ALTER TABLE users 
ADD CONSTRAINT fk_users_role 
FOREIGN KEY (role_id) 
REFERENCES roles(role_id) 
ON DELETE RESTRICT;

-- Step 6: Make role_id NOT NULL with default value
ALTER TABLE users ALTER COLUMN role_id SET NOT NULL;
ALTER TABLE users ALTER COLUMN role_id SET DEFAULT 1;

-- Step 7: Remove old is_admin column
ALTER TABLE users DROP COLUMN IF EXISTS is_admin;

-- Verification: Check migrated data
SELECT 
    u.user_id, 
    u.email, 
    u.first_name, 
    u.last_name, 
    r.role_name
FROM users u
JOIN roles r ON u.role_id = r.role_id
LIMIT 10;
