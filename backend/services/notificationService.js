import pool from '../config/database.js'

export const createNotification = async ({ userId, type, title, message }) => {
  if (!userId || !type || !title) return
  await pool.query(
    `INSERT INTO notifications (user_id, type, title, message)
     VALUES ($1, $2, $3, $4)`,
    [userId, type, title, message || null]
  )
}

export const notifyAdmins = async ({ type, title, message }) => {
  await pool.query(
    `INSERT INTO notifications (user_id, type, title, message)
     SELECT u.user_id, $1, $2, $3
     FROM users u
     JOIN roles r ON u.role_id = r.role_id
     WHERE r.role_name IN ('admin', 'super_admin')`,
    [type, title, message || null]
  )
}
