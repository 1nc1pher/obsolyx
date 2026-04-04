import pool from '../config/database.js'

export const getMyNotifications = async (req, res) => {
  try {
    const userId = req.user.id
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100)

    const [itemsResult, countResult] = await Promise.all([
      pool.query(
        `SELECT notification_id, type, title, message, is_read, created_at
         FROM notifications
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT $2`,
        [userId, limit]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS unread_count
         FROM notifications
         WHERE user_id = $1 AND is_read = false`,
        [userId]
      )
    ])

    res.json({
      notifications: itemsResult.rows,
      unread_count: countResult.rows[0]?.unread_count || 0
    })
  } catch (error) {
    res.status(500).json({ message: 'Error fetching notifications', error: error.message })
  }
}

export const markNotificationRead = async (req, res) => {
  try {
    const userId = req.user.id
    const { notificationId } = req.params

    const result = await pool.query(
      `UPDATE notifications
       SET is_read = true
       WHERE notification_id = $1 AND user_id = $2
       RETURNING notification_id, is_read`,
      [notificationId, userId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Notification not found' })
    }

    res.json({ message: 'Notification marked as read', notification: result.rows[0] })
  } catch (error) {
    res.status(500).json({ message: 'Error updating notification', error: error.message })
  }
}

export const markAllNotificationsRead = async (req, res) => {
  try {
    const userId = req.user.id

    await pool.query(
      `UPDATE notifications
       SET is_read = true
       WHERE user_id = $1 AND is_read = false`,
      [userId]
    )

    res.json({ message: 'All notifications marked as read' })
  } catch (error) {
    res.status(500).json({ message: 'Error updating notifications', error: error.message })
  }
}
