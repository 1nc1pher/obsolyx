import pool from '../config/database.js'
import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { sendAdminInviteEmail } from '../services/emailService.js'

const TEAM_ROLE_KEYS = ['admin', 'super_admin', 'delivery_man']

const resolveRoleIdByName = async (roleName) => {
  const normalized = String(roleName || '').trim().toLowerCase()
  if (!TEAM_ROLE_KEYS.includes(normalized)) {
    return null
  }

  const existing = await pool.query(
    'SELECT role_id FROM roles WHERE role_name = $1 LIMIT 1',
    [normalized]
  )
  if (existing.rows.length > 0) {
    return Number(existing.rows[0].role_id)
  }

  const created = await pool.query(
    'INSERT INTO roles (role_name) VALUES ($1) ON CONFLICT (role_name) DO NOTHING RETURNING role_id',
    [normalized]
  )
  if (created.rows.length > 0) {
    return Number(created.rows[0].role_id)
  }

  const fallback = await pool.query(
    'SELECT role_id FROM roles WHERE role_name = $1 LIMIT 1',
    [normalized]
  )
  return fallback.rows.length > 0 ? Number(fallback.rows[0].role_id) : null
}

const roleDisplayName = (roleName) => {
  const key = String(roleName || '').trim().toLowerCase()
  if (key === 'super_admin') return 'Super Admin'
  if (key === 'delivery_man') return 'Delivery Man'
  return 'Admin'
}

const resolveBuyerRoleId = async () => {
  const existing = await pool.query(
    `SELECT role_id
     FROM roles
     WHERE role_name IN ('buyer', 'user')
     ORDER BY CASE role_name WHEN 'buyer' THEN 1 ELSE 2 END
     LIMIT 1`
  )
  if (existing.rows.length > 0) {
    return Number(existing.rows[0].role_id)
  }

  const created = await pool.query(
    `INSERT INTO roles (role_name)
     VALUES ('buyer')
     ON CONFLICT (role_name) DO NOTHING
     RETURNING role_id`
  )
  if (created.rows.length > 0) {
    return Number(created.rows[0].role_id)
  }

  const fallback = await pool.query("SELECT role_id FROM roles WHERE role_name = 'buyer' LIMIT 1")
  return fallback.rows.length > 0 ? Number(fallback.rows[0].role_id) : null
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST /api/admin/invite — Send an admin invite (Super Admin only)
//
// Body: { email, role: 'admin' | 'super_admin' | 'delivery_man' }
//
// Generates a single-use, time-limited invite token, stores the hash in DB,
// and emails the raw token link to the invitee.
// ═══════════════════════════════════════════════════════════════════════════════
export const sendInvite = async (req, res) => {
  try {
    const { email, role, role_id } = req.body
    const invitedBy = req.user.id

    if (!email) {
      return res.status(400).json({ message: 'Email is required' })
    }

    // Resolve role via role_name first to avoid hardcoded role_id assumptions.
    let resolvedRoleNameKey = String(role || '').trim().toLowerCase()

    if (!TEAM_ROLE_KEYS.includes(resolvedRoleNameKey) && role_id) {
      const roleLookup = await pool.query(
        'SELECT role_name FROM roles WHERE role_id = $1 LIMIT 1',
        [Number(role_id)]
      )
      resolvedRoleNameKey = String(roleLookup.rows[0]?.role_name || '').trim().toLowerCase()
    }

    if (!TEAM_ROLE_KEYS.includes(resolvedRoleNameKey)) {
      resolvedRoleNameKey = 'admin'
    }

    const resolvedRoleId = await resolveRoleIdByName(resolvedRoleNameKey)
    if (!resolvedRoleId) {
      return res.status(400).json({ message: 'Invalid role. Use admin, super_admin, or delivery_man.' })
    }
    const resolvedRoleName = roleDisplayName(resolvedRoleNameKey)

    // Check if user with this email already exists with same team role
    const existingUser = await pool.query(
      `SELECT u.user_id, u.role_id, u.email, r.role_name
       FROM users u
       LEFT JOIN roles r ON u.role_id = r.role_id
       WHERE u.email = $1`,
      [email.trim().toLowerCase()]
    )
    if (
      existingUser.rows.length > 0 &&
      String(existingUser.rows[0].role_name || '').toLowerCase() === resolvedRoleNameKey
    ) {
      return res.status(409).json({ message: 'This email already has this role.' })
    }

    // Check for an existing pending invite for this email
    const existingInvite = await pool.query(
      `SELECT invite_id FROM admin_invites
       WHERE email = $1 AND status = 'pending' AND expires_at > NOW()`,
      [email.trim().toLowerCase()]
    )
    if (existingInvite.rows.length > 0) {
      // Revoke old pending invite
      await pool.query(
        `UPDATE admin_invites SET status = 'revoked' WHERE invite_id = $1`,
        [existingInvite.rows[0].invite_id]
      )
    }

    // Generate cryptographically secure invite token
    const rawToken = crypto.randomBytes(32).toString('hex')
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex')
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000) // 48 hours

    // Store hashed token
    await pool.query(
      `INSERT INTO admin_invites (email, invite_token, role_id, invited_by, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [email.trim().toLowerCase(), hashedToken, resolvedRoleId, invitedBy, expiresAt]
    )

    // Send invite email with raw token
    // Look up inviter name from DB (JWT only has id/email/role_id)
    const inviterResult = await pool.query(
      `SELECT first_name, last_name FROM users WHERE user_id = $1`,
      [invitedBy]
    )
    const inviter = inviterResult.rows[0]
    const inviterName = inviter
      ? `${inviter.first_name || ''} ${inviter.last_name || ''}`.trim()
      : req.user.email || 'Super Admin'

    const emailResult = await sendAdminInviteEmail({
      to: email.trim(),
      inviteToken: rawToken,
      roleName: resolvedRoleName,
      inviterName
    })

    res.status(201).json({
      message: `Invite sent to ${email}`,
      expires_at: expiresAt,
      emailSent: emailResult.success,
      previewUrl: emailResult.previewUrl || null,
      emailMode: emailResult.mode || 'unknown',
      realDelivery: Boolean(emailResult.realDelivery)
    })
  } catch (error) {
    console.error('Send invite error:', error)
    res.status(500).json({ message: 'Error sending invite', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/admin/invite/validate?token=... — Validate an invite token (public)
//
// Returns the email and role if the token is valid and not expired.
// ═══════════════════════════════════════════════════════════════════════════════
export const validateInvite = async (req, res) => {
  try {
    const { token } = req.query

    if (!token) {
      return res.status(400).json({ message: 'Token is required' })
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex')

    const result = await pool.query(
      `SELECT ai.invite_id, ai.email, ai.role_id, ai.expires_at, r.role_name
       FROM admin_invites ai
       JOIN roles r ON ai.role_id = r.role_id
       WHERE ai.invite_token = $1 AND ai.status = 'pending' AND ai.expires_at > NOW()`,
      [hashedToken]
    )

    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired invite link' })
    }

    const invite = result.rows[0]
    res.json({
      invite: {
        email: invite.email,
        role_name: invite.role_name,
        expires_at: invite.expires_at
      }
    })
  } catch (error) {
    console.error('Validate invite error:', error)
    res.status(500).json({ message: 'Error validating invite', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST /api/admin/invite/accept — Accept an invite and create/upgrade account
//
// Body: { token, first_name, last_name, password }
//
// If a user with the invite email already exists (as a customer), their role
// is upgraded. Otherwise a new user is created with the invited role.
// ═══════════════════════════════════════════════════════════════════════════════
export const acceptInvite = async (req, res) => {
  try {
    const { token, first_name, last_name, password } = req.body

    if (!token || !first_name || !last_name || !password) {
      return res.status(400).json({ message: 'All fields are required' })
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' })
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex')

    // Find valid pending invite
    const inviteResult = await pool.query(
      `SELECT ai.invite_id, ai.email, ai.role_id, r.role_name
       FROM admin_invites ai
       JOIN roles r ON ai.role_id = r.role_id
       WHERE invite_token = $1 AND status = 'pending' AND expires_at > NOW()`,
      [hashedToken]
    )

    if (inviteResult.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired invite link' })
    }

    const invite = inviteResult.rows[0]

    // Hash password
    const salt = await bcrypt.genSalt(12)
    const hashedPassword = await bcrypt.hash(password, salt)

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      let user

      // Check if user already exists
      const existingUser = await client.query(
        `SELECT user_id, email, role_id FROM users WHERE email = $1`,
        [invite.email]
      )

      if (existingUser.rows.length > 0) {
        // Upgrade existing user's role and update password
        const upgraded = await client.query(
          `UPDATE users SET role_id = $1, password_hash = $2, first_name = COALESCE(NULLIF($3, ''), first_name),
                           last_name = COALESCE(NULLIF($4, ''), last_name), updated_at = CURRENT_TIMESTAMP
           WHERE email = $5
           RETURNING user_id, first_name, last_name, email, role_id`,
          [invite.role_id, hashedPassword, first_name.trim(), last_name.trim(), invite.email]
        )
        user = upgraded.rows[0]
      } else {
        // Create new user with the invited role
        const created = await client.query(
          `INSERT INTO users (first_name, last_name, email, password_hash, role_id, is_verified)
           VALUES ($1, $2, $3, $4, $5, true)
           RETURNING user_id, first_name, last_name, email, role_id`,
          [first_name.trim(), last_name.trim(), invite.email, hashedPassword, invite.role_id]
        )
        user = created.rows[0]
      }

      // Mark invite as accepted
      await client.query(
        `UPDATE admin_invites SET status = 'accepted', accepted_at = NOW() WHERE invite_id = $1`,
        [invite.invite_id]
      )

      await client.query('COMMIT')

      // Generate JWT
      const jwtToken = jwt.sign(
        { id: user.user_id, email: user.email, role_id: user.role_id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      )

      const roleName = String(invite.role_name || '').toLowerCase()
      res.json({
        message: 'Account activated successfully',
        token: jwtToken,
        user: {
          id: user.user_id,
          first_name: user.first_name,
          last_name: user.last_name,
          name: `${user.first_name} ${user.last_name}`,
          email: user.email,
          role_id: user.role_id,
          is_admin: roleName === 'admin' || roleName === 'super_admin',
          is_delivery_man: roleName === 'delivery_man',
          is_super_admin: roleName === 'super_admin'
        }
      })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Accept invite error:', error)
    res.status(500).json({ message: 'Error accepting invite', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/admin/invites — List all invites (Super Admin only)
// ═══════════════════════════════════════════════════════════════════════════════
export const listInvites = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT ai.invite_id, ai.email, ai.status, ai.role_id, r.role_name,
             ai.expires_at, ai.accepted_at, ai.created_at,
             u.first_name || ' ' || u.last_name AS invited_by_name
      FROM admin_invites ai
      LEFT JOIN users u ON ai.invited_by = u.user_id
      JOIN roles r ON ai.role_id = r.role_id
      ORDER BY ai.created_at DESC
    `)

    res.json({ invites: result.rows })
  } catch (error) {
    console.error('List invites error:', error)
    res.status(500).json({ message: 'Error fetching invites', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/admin/team — List all admin/super_admin/delivery_man users (Super Admin only)
// ═══════════════════════════════════════════════════════════════════════════════
export const listAdminUsers = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.user_id, u.first_name, u.last_name, u.email, u.role_id,
             r.role_name, u.created_at, u.is_verified
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      WHERE r.role_name IN ('admin', 'super_admin', 'delivery_man')
      ORDER BY
        CASE r.role_name
          WHEN 'super_admin' THEN 1
          WHEN 'admin' THEN 2
          WHEN 'delivery_man' THEN 3
          ELSE 4
        END,
        u.created_at ASC
    `)

    res.json({ admins: result.rows })
  } catch (error) {
    console.error('List admin users error:', error)
    res.status(500).json({ message: 'Error fetching admin users', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// DELETE /api/admin/invite/:id — Revoke a pending invite (Super Admin only)
// ═══════════════════════════════════════════════════════════════════════════════
export const revokeInvite = async (req, res) => {
  try {
    const { id } = req.params

    const result = await pool.query(
      `UPDATE admin_invites SET status = 'revoked' WHERE invite_id = $1 AND status = 'pending' RETURNING invite_id, email`,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Invite not found or already processed' })
    }

    res.json({ message: `Invite to ${result.rows[0].email} revoked` })
  } catch (error) {
    console.error('Revoke invite error:', error)
    res.status(500).json({ message: 'Error revoking invite', error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// PUT /api/admin/team/:userId/role — Change a user's admin role (Super Admin only)
// ═══════════════════════════════════════════════════════════════════════════════
export const changeUserRole = async (req, res) => {
  try {
    const { userId } = req.params
    const { role, role_id } = req.body
    const currentUserId = req.user.id

    // Can't demote yourself
    if (parseInt(userId) === currentUserId) {
      return res.status(400).json({ message: 'You cannot change your own role' })
    }

    let targetRoleName = String(role || '').trim().toLowerCase()
    if (!TEAM_ROLE_KEYS.includes(targetRoleName) && ['buyer', 'user'].includes(targetRoleName)) {
      targetRoleName = 'buyer'
    }

    if (!targetRoleName && role_id) {
      const roleLookup = await pool.query('SELECT role_name FROM roles WHERE role_id = $1 LIMIT 1', [Number(role_id)])
      targetRoleName = String(roleLookup.rows[0]?.role_name || '').trim().toLowerCase()
    }

    if (!['buyer', ...TEAM_ROLE_KEYS].includes(targetRoleName)) {
      return res.status(400).json({ message: 'Invalid role' })
    }

    const roleId = targetRoleName === 'buyer'
      ? await resolveBuyerRoleId()
      : await resolveRoleIdByName(targetRoleName)

    if (!roleId) {
      return res.status(400).json({ message: 'Invalid role configuration' })
    }

    const result = await pool.query(
      `UPDATE users SET role_id = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2
       RETURNING user_id, first_name, last_name, email, role_id`,
      [roleId, userId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' })
    }

    res.json({ message: 'Role updated', user: result.rows[0] })
  } catch (error) {
    console.error('Change role error:', error)
    res.status(500).json({ message: 'Error changing role', error: error.message })
  }
}
