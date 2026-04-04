import nodemailer from 'nodemailer'

// ---------------------------------------------------------------------------
// Transporter Configuration
// ---------------------------------------------------------------------------
// Supports three modes via env vars:
//   1. SMTP (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS)
//   2. SendGrid (SENDGRID_API_KEY)
//   3. Dev/test — Ethereal auto-generated test account (no env vars needed)
// ---------------------------------------------------------------------------

let transporter = null
let transporterMode = 'unknown'

async function getTransporter() {
  if (transporter) return transporter

  const smtpHost = process.env.SMTP_HOST || process.env.EMAIL_HOST
  const smtpPort = parseInt(process.env.SMTP_PORT || process.env.EMAIL_PORT) || 587
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER
  const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_PASS
  const sendgridApiKey = process.env.SENDGRID_API_KEY

  if (smtpHost && smtpUser && smtpPass) {
    // ── Real SMTP (Gmail, Outlook, Mailtrap, etc.) ──
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    })
    transporterMode = 'smtp'
    console.log(`📧 Email transporter: SMTP (${smtpHost})`)
  } else if (sendgridApiKey) {
    // ── SendGrid ──
    transporter = nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: {
        user: 'apikey',
        pass: sendgridApiKey
      }
    })
    transporterMode = 'sendgrid'
    console.log('📧 Email transporter: SendGrid')
  } else {
    if (process.env.SMTP_HOST || process.env.EMAIL_HOST || process.env.SMTP_USER || process.env.EMAIL_USER) {
      console.warn('📧 Incomplete SMTP configuration detected. Falling back to Ethereal dev mode (no real inbox delivery).')
    }
    // ── Dev / test — Ethereal (https://ethereal.email) ──
    const testAccount = await nodemailer.createTestAccount()
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    })
    transporterMode = 'ethereal'
    console.log('📧 Email transporter: Ethereal (dev mode)')
    console.log(`   Preview URL base: https://ethereal.email/login`)
    console.log(`   User: ${testAccount.user}`)
  }

  return transporter
}

const FROM_ADDRESS = () => {
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER
  return process.env.EMAIL_FROM || (smtpUser ? `Obsolyx <${smtpUser}>` : 'Obsolyx <noreply@obsolyx.com>')
}

// ---------------------------------------------------------------------------
// Generic sender (all templates go through here)
// ---------------------------------------------------------------------------
async function sendEmail({ to, subject, html, text }) {
  try {
    const t = await getTransporter()
    const info = await t.sendMail({
      from: FROM_ADDRESS(),
      to,
      subject,
      html,
      text: text || subject // plain-text fallback
    })

    // In dev mode, log Ethereal preview URL
    const previewUrl = nodemailer.getTestMessageUrl(info)
    if (previewUrl) {
      console.log(`📧 Preview email: ${previewUrl}`)
    }

    if (transporterMode === 'ethereal') {
      console.warn('📧 Email sent via Ethereal dev mode. It will NOT arrive in a real mailbox.')
    }

    console.log(`📧 Email sent to ${to} — messageId: ${info.messageId}`)
    return {
      success: true,
      messageId: info.messageId,
      previewUrl,
      mode: transporterMode,
      realDelivery: transporterMode !== 'ethereal'
    }
  } catch (error) {
    console.error('📧 Email send failed:', error.message)
    // Non-blocking — never crash the request
    return { success: false, error: error.message, mode: transporterMode }
  }
}

// ---------------------------------------------------------------------------
// Shared HTML wrapper
// ---------------------------------------------------------------------------
function emailWrapper(title, bodyHtml) {
  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f4f4f5;padding:24px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
        <!-- Header -->
        <tr><td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:28px 32px;text-align:center;">
          <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:700;letter-spacing:-0.5px;">OBSOLYX</h1>
          <p style="margin:4px 0 0;color:rgba(255,255,255,0.85);font-size:13px;">Premium PC Components</p>
        </td></tr>
        <!-- Title bar -->
        <tr><td style="padding:24px 32px 0;">
          <h2 style="margin:0;color:#1f2937;font-size:20px;font-weight:600;">${title}</h2>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0 0;">
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:16px 32px 32px;">${bodyHtml}</td></tr>
        <!-- Footer -->
        <tr><td style="background:#f9fafb;padding:20px 32px;text-align:center;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:12px;">&copy; ${new Date().getFullYear()} Obsolyx. All rights reserved.</p>
          <p style="margin:4px 0 0;color:#9ca3af;font-size:11px;">This is an automated message — please do not reply.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

// ---------------------------------------------------------------------------
// 1. ORDER CONFIRMATION
// ---------------------------------------------------------------------------
export async function sendOrderConfirmation({ to, order }) {
  const itemsHtml = (order.items || []).map(item => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #f3f4f6;color:#374151;font-size:14px;">${item.name}</td>
      <td style="padding:8px 0;border-bottom:1px solid #f3f4f6;color:#6b7280;font-size:14px;text-align:center;">×${item.quantity}</td>
      <td style="padding:8px 0;border-bottom:1px solid #f3f4f6;color:#374151;font-size:14px;text-align:right;">$${Number(item.total_price || item.unit_price * item.quantity).toFixed(2)}</td>
    </tr>
  `).join('')

  const shippingAddr = order.full_shipping_address || [order.street_address, order.city, order.state, order.postal_code].filter(Boolean).join(', ')

  const body = `
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 16px;">
      Thank you for your order! Here's a summary of your purchase.
    </p>
    <table width="100%" style="background:#f9fafb;border-radius:6px;padding:16px;margin-bottom:20px;" cellpadding="0" cellspacing="0">
      <tr><td style="padding:4px 0;color:#6b7280;font-size:13px;">Order ID</td>
          <td style="padding:4px 0;color:#111827;font-size:13px;font-weight:600;text-align:right;">#${order.order_id}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;font-size:13px;">Date</td>
          <td style="padding:4px 0;color:#111827;font-size:13px;text-align:right;">${new Date(order.created_at || order.order_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</td></tr>
      ${shippingAddr ? `<tr><td style="padding:4px 0;color:#6b7280;font-size:13px;">Ship to</td>
          <td style="padding:4px 0;color:#111827;font-size:13px;text-align:right;">${shippingAddr}</td></tr>` : ''}
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
      <tr style="border-bottom:2px solid #e5e7eb;">
        <th style="text-align:left;padding:8px 0;color:#6b7280;font-size:12px;text-transform:uppercase;">Item</th>
        <th style="text-align:center;padding:8px 0;color:#6b7280;font-size:12px;text-transform:uppercase;">Qty</th>
        <th style="text-align:right;padding:8px 0;color:#6b7280;font-size:12px;text-transform:uppercase;">Price</th>
      </tr>
      ${itemsHtml}
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
      ${order.subtotal ? `<tr><td style="padding:3px 0;color:#6b7280;font-size:14px;">Subtotal</td><td style="text-align:right;color:#374151;font-size:14px;">$${Number(order.subtotal).toFixed(2)}</td></tr>` : ''}
      ${order.shipping_cost ? `<tr><td style="padding:3px 0;color:#6b7280;font-size:14px;">Shipping</td><td style="text-align:right;color:#374151;font-size:14px;">$${Number(order.shipping_cost).toFixed(2)}</td></tr>` : ''}
      ${order.tax_amount ? `<tr><td style="padding:3px 0;color:#6b7280;font-size:14px;">Tax</td><td style="text-align:right;color:#374151;font-size:14px;">$${Number(order.tax_amount).toFixed(2)}</td></tr>` : ''}
      <tr><td style="padding:10px 0 0;color:#111827;font-size:16px;font-weight:700;border-top:2px solid #e5e7eb;">Total</td>
          <td style="padding:10px 0 0;text-align:right;color:#6366f1;font-size:16px;font-weight:700;border-top:2px solid #e5e7eb;">$${Number(order.total_amount).toFixed(2)}</td></tr>
    </table>

    <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:20px 0 0;">
      We'll send you another email once your order ships. If you have any questions, contact our support team.
    </p>
  `

  return sendEmail({
    to,
    subject: `Obsolyx — Order Confirmation #${order.order_id}`,
    html: emailWrapper('Order Confirmed! 🎉', body),
    text: `Order #${order.order_id} confirmed. Total: $${Number(order.total_amount).toFixed(2)}`
  })
}

// ---------------------------------------------------------------------------
// 2. SHIPPING UPDATE
// ---------------------------------------------------------------------------
export async function sendShippingUpdate({ to, order, trackingNumber, carrierName }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'

  const body = `
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 16px;">
      Great news! Your order <strong>#${order.order_id}</strong> has been shipped and is on its way.
    </p>

    <table width="100%" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;padding:16px;margin-bottom:20px;" cellpadding="0" cellspacing="0">
      <tr><td style="padding:4px 0;color:#166534;font-size:13px;">Status</td>
          <td style="padding:4px 0;color:#166534;font-size:13px;font-weight:600;text-align:right;">Shipped ✓</td></tr>
      ${trackingNumber ? `<tr><td style="padding:4px 0;color:#166534;font-size:13px;">Tracking #</td>
          <td style="padding:4px 0;color:#166534;font-size:13px;font-weight:600;text-align:right;">${trackingNumber}</td></tr>` : ''}
      ${carrierName ? `<tr><td style="padding:4px 0;color:#166534;font-size:13px;">Carrier</td>
          <td style="padding:4px 0;color:#166534;font-size:13px;text-align:right;">${carrierName}</td></tr>` : ''}
    </table>

    <p style="text-align:center;margin:24px 0;">
      <a href="${frontendUrl}/orders/${order.order_id}" style="display:inline-block;background:#6366f1;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-size:14px;font-weight:600;">
        View Order Details
      </a>
    </p>

    <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0;">
      Delivery typically takes 3–7 business days. If you have any questions, don't hesitate to reach out.
    </p>
  `

  return sendEmail({
    to,
    subject: `Obsolyx — Your Order #${order.order_id} Has Shipped!`,
    html: emailWrapper('Your Order Has Shipped! 📦', body),
    text: `Order #${order.order_id} has shipped.${trackingNumber ? ` Tracking: ${trackingNumber}` : ''}`
  })
}

// ---------------------------------------------------------------------------
// 3. PASSWORD RESET
// ---------------------------------------------------------------------------
export async function sendPasswordResetEmail({ to, resetToken, firstName }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
  const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`

  const body = `
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 16px;">
      Hi${firstName ? ` ${firstName}` : ''},
    </p>
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 20px;">
      We received a request to reset your password. Click the button below to create a new password.
    </p>

    <p style="text-align:center;margin:28px 0;">
      <a href="${resetLink}" style="display:inline-block;background:#6366f1;color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:6px;font-size:15px;font-weight:600;">
        Reset Password
      </a>
    </p>

    <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 8px;">
      This link will expire in <strong>1 hour</strong>. If you didn't request a password reset, you can safely ignore this email.
    </p>
    <p style="color:#9ca3af;font-size:12px;line-height:1.5;margin:0;word-break:break-all;">
      Or copy this link: ${resetLink}
    </p>
  `

  return sendEmail({
    to,
    subject: 'Obsolyx — Password Reset Request',
    html: emailWrapper('Reset Your Password', body),
    text: `Reset your password: ${resetLink} — This link expires in 1 hour.`
  })
}

// ---------------------------------------------------------------------------
// 4. ORDER STATUS UPDATE (generic — delivered, cancelled, etc.)
// ---------------------------------------------------------------------------
export async function sendOrderStatusUpdate({ to, order, newStatus }) {
  const statusConfig = {
    processing: { emoji: '⚙️', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', label: 'Processing' },
    shipped:    { emoji: '📦', color: '#166534', bg: '#f0fdf4', border: '#bbf7d0', label: 'Shipped' },
    delivered:  { emoji: '✅', color: '#166534', bg: '#f0fdf4', border: '#bbf7d0', label: 'Delivered' },
    cancelled:  { emoji: '❌', color: '#991b1b', bg: '#fef2f2', border: '#fecaca', label: 'Cancelled' },
    returned:   { emoji: '↩️', color: '#92400e', bg: '#fffbeb', border: '#fde68a', label: 'Returned' }
  }
  const cfg = statusConfig[newStatus] || { emoji: '📋', color: '#374151', bg: '#f9fafb', border: '#e5e7eb', label: newStatus }

  const body = `
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 16px;">
      Your order <strong>#${order.order_id}</strong> has been updated.
    </p>

    <table width="100%" style="background:${cfg.bg};border:1px solid ${cfg.border};border-radius:6px;padding:20px;margin-bottom:20px;text-align:center;" cellpadding="0" cellspacing="0">
      <tr><td>
        <p style="margin:0;font-size:32px;">${cfg.emoji}</p>
        <p style="margin:8px 0 0;color:${cfg.color};font-size:18px;font-weight:700;">${cfg.label}</p>
      </td></tr>
    </table>

    <table width="100%" style="background:#f9fafb;border-radius:6px;padding:16px;" cellpadding="0" cellspacing="0">
      <tr><td style="padding:4px 0;color:#6b7280;font-size:13px;">Order ID</td>
          <td style="padding:4px 0;color:#111827;font-size:13px;font-weight:600;text-align:right;">#${order.order_id}</td></tr>
      <tr><td style="padding:4px 0;color:#6b7280;font-size:13px;">Total</td>
          <td style="padding:4px 0;color:#111827;font-size:13px;text-align:right;">$${Number(order.total_amount).toFixed(2)}</td></tr>
    </table>

    <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:20px 0 0;">
      If you have any questions about this update, please contact our support team.
    </p>
  `

  return sendEmail({
    to,
    subject: `Obsolyx — Order #${order.order_id} is now ${cfg.label}`,
    html: emailWrapper(`Order Status: ${cfg.label} ${cfg.emoji}`, body),
    text: `Order #${order.order_id} status updated to ${cfg.label}.`
  })
}

// ---------------------------------------------------------------------------
// 5. ADMIN INVITE
// ---------------------------------------------------------------------------
export async function sendAdminInviteEmail({ to, inviteToken, roleName, inviterName }) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
  const inviteLink = `${frontendUrl}/accept-invite?token=${inviteToken}`

  const body = `
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 16px;">
      You've been invited to join the <strong>Obsolyx</strong> team as
      <span style="display:inline-block;background:#ede9fe;color:#6d28d9;padding:2px 10px;border-radius:4px;font-weight:600;font-size:13px;">${roleName}</span>.
    </p>

    ${inviterName ? `<p style="color:#6b7280;font-size:14px;line-height:1.5;margin:0 0 20px;">Invited by <strong>${inviterName}</strong></p>` : ''}

    <p style="text-align:center;margin:28px 0;">
      <a href="${inviteLink}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#ffffff;text-decoration:none;padding:14px 40px;border-radius:6px;font-size:15px;font-weight:600;">
        Accept Invite &amp; Set Password
      </a>
    </p>

    <table width="100%" style="background:#fefce8;border:1px solid #fde68a;border-radius:6px;padding:14px 16px;margin:20px 0;" cellpadding="0" cellspacing="0">
      <tr><td>
        <p style="margin:0;color:#92400e;font-size:13px;font-weight:600;">⚠️ Important</p>
        <p style="margin:4px 0 0;color:#92400e;font-size:13px;line-height:1.5;">
          This invite link expires in <strong>48 hours</strong> and can only be used once.
          If it expires, ask your admin to send a new invite.
        </p>
      </td></tr>
    </table>

    <p style="color:#9ca3af;font-size:12px;line-height:1.5;margin:0;word-break:break-all;">
      Or copy this link: ${inviteLink}
    </p>
  `

  return sendEmail({
    to,
    subject: `Obsolyx — You're Invited to Join the Team`,
    html: emailWrapper('Team Invitation 🤝', body),
    text: `You've been invited to join Obsolyx as ${roleName}. Accept here: ${inviteLink} — This link expires in 48 hours.`
  })
}

export default {
  sendOrderConfirmation,
  sendShippingUpdate,
  sendPasswordResetEmail,
  sendOrderStatusUpdate,
  sendAdminInviteEmail
}
