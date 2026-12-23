const path = require('path');
const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
require('dotenv').config({ path: path.resolve(__dirname, '..', envFile) });

const con = require('../models/db');
const { sendEmail } = require('./emailService');

const TELEGRAM_CONTACT_USERNAME = (process.env.TELEGRAM_CONTACT_USERNAME || 'All_isfake').replace(/^@/, '');

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const formatLocalDate = (dateVal) => {
  if (!dateVal) return 'N/A';
  if (dateVal instanceof Date) {
    return dateVal.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  const str = String(dateVal).trim();
  const ymdMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymdMatch) {
    const localDate = new Date(Number(ymdMatch[1]), Number(ymdMatch[2]) - 1, Number(ymdMatch[3]));
    return localDate.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  return str;
};

const formatLocalTime = (timeVal) => {
  if (!timeVal) return 'N/A';
  const str = String(timeVal).trim();
  // Already formatted with AM/PM
  if (/\b(am|pm)\b/i.test(str)) return str;
  const match = str.match(/^(\d{1,2}):(\d{2})(?::\d{2})?/);
  if (!match) return str;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(mins)) return str;
  const d = new Date();
  d.setHours(hours, mins, 0, 0);
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const buildBookingTelegramHtml = (booking, { isUpdate = false } = {}) => {
  const price = booking.discount_price || booking.price || 'N/A';
  const localDate = formatLocalDate(booking.appointment_date || booking.booking_date);
  const localTime = formatLocalTime(booking.appointment_time || booking.time_slot);
  const lines = [
    isUpdate ? '🔄 <b>Booking Updated</b>' : '📅 <b>New Customer Booking</b>',
    '',
    `🔖 <b>Reference:</b> <code>${escapeHtml(booking.reference_number || 'N/A')}</code>`,
    `✂️ <b>Service:</b> ${escapeHtml(booking.service_name || `Service #${booking.service_id}`)}`,
    booking.category_name ? `🏷️ <b>Category:</b> ${escapeHtml(booking.category_name)}` : null,
    `💰 <b>Price:</b> ${escapeHtml(price)} ETB`,
    `📆 <b>Date:</b> ${escapeHtml(localDate)}`,
    `⏰ <b>Time:</b> ${escapeHtml(localTime)}`,
    `👤 <b>Specialist:</b> ${escapeHtml(booking.barber_name || 'Any Available Specialist')}`,
    `🙋 <b>Customer:</b> ${escapeHtml(booking.customer_name || 'N/A')}`,
    `📞 <b>Phone:</b> ${escapeHtml(booking.customer_phone || 'N/A')}`,
    `📧 <b>Email:</b> ${escapeHtml(booking.customer_email || 'N/A')}`,
    `📌 <b>Status:</b> ${escapeHtml(booking.booking_status || booking.status || 'pending')}`,
  ].filter(Boolean);

  if (booking.booking_note || booking.notes) {
    lines.push(`📝 <b>Notes:</b> ${escapeHtml(booking.booking_note || booking.notes)}`);
  }
  return lines.join('\n');
};

const buildBookingSummaryText = (booking, { isUpdate = false } = {}) => {
  const price = booking.discount_price || booking.price || 'N/A';
  const localDate = formatLocalDate(booking.appointment_date || booking.booking_date);
  const localTime = formatLocalTime(booking.appointment_time || booking.time_slot);
  const lines = [
    isUpdate ? '🔄 Booking Updated' : '📅 New Customer Booking',
    `Ref: ${booking.reference_number || 'N/A'}`,
    `Service: ${booking.service_name || `Service #${booking.service_id}`}`,
    `Price: ${price} ETB`,
    `Date: ${localDate}`,
    `Time: ${localTime}`,
    `Barber: ${booking.barber_name || 'Any Available Specialist'}`,
    `Customer: ${booking.customer_name || 'N/A'}`,
    `Phone: ${booking.customer_phone || 'N/A'}`,
    `Email: ${booking.customer_email || 'N/A'}`,
  ];
  if (booking.booking_note || booking.notes) {
    lines.push(`Notes: ${booking.booking_note || booking.notes}`);
  }
  return lines.join('\n');
};

const buildTelegramShareUrl = (booking, options = {}) => {
  const text = buildBookingSummaryText(booking, options);
  return `https://t.me/${TELEGRAM_CONTACT_USERNAME}?text=${encodeURIComponent(text)}`;
};

const getTelegramDbConfig = async () => {
  try {
    const [rows] = await con.promise().query(
      'SELECT chat_id, channel_id, contact_username, is_enabled FROM telegram_settings WHERE id = 1 LIMIT 1'
    );
    return rows[0] || null;
  } catch {
    return null;
  }
};

const sendTelegramBotNotification = async (booking, options = {}) => {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const dbCfg = await getTelegramDbConfig();
  if (dbCfg && dbCfg.is_enabled === 0) {
    return { skipped: true, reason: 'Telegram notifications disabled in Admin settings' };
  }

  const rawTargets = [
    ...(String(dbCfg?.chat_id || process.env.TELEGRAM_CHAT_ID || '').split(',')),
    ...(String(dbCfg?.channel_id || process.env.TELEGRAM_CHANNEL_ID || '').split(',')),
  ]
    .map((s) => s.trim())
    .filter((s) => s && !s.includes('your_numeric_chat_id_here'));

  const targets = Array.from(new Set(rawTargets));

  if (!botToken || botToken.includes('your_bot_token_here') || targets.length === 0) {
    return { skipped: true, reason: 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID/TELEGRAM_CHANNEL_ID not configured' };
  }

  const text = buildBookingTelegramHtml(booking, options);
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;

  const results = await Promise.all(
    targets.map(async (chatId) => {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
        }),
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`Telegram API ${resp.status} for ${chatId}: ${errText}`);
      }
      return resp.json();
    })
  );

  return { success: true, sentTo: targets, count: results.length };
};

const sendTelegramHtmlMessage = async (htmlText, extraChatIds = []) => {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const dbCfg = await getTelegramDbConfig();
  if (dbCfg && dbCfg.is_enabled === 0) {
    return { skipped: true, reason: 'Telegram notifications disabled in Admin settings' };
  }

  const rawTargets = [
    ...(String(dbCfg?.chat_id || process.env.TELEGRAM_CHAT_ID || '').split(',')),
    ...(String(dbCfg?.channel_id || process.env.TELEGRAM_CHANNEL_ID || '').split(',')),
    ...(Array.isArray(extraChatIds) ? extraChatIds : [extraChatIds]),
  ]
    .map((s) => String(s || '').trim())
    .filter((s) => s && !s.includes('your_numeric_chat_id_here'));

  const targets = Array.from(new Set(rawTargets));
  if (!botToken || botToken.includes('your_bot_token_here') || targets.length === 0) {
    return { skipped: true, reason: 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured' };
  }

  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  const results = await Promise.all(
    targets.map(async (chatId) => {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlText,
          parse_mode: 'HTML',
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`Telegram API ${resp.status} for ${chatId}: ${errText}`);
      }
      return resp.json();
    })
  );

  return { success: true, sentTo: targets, count: results.length };
};

const notifyAdminOfNewRating = async ({
  service_id,
  service_name,
  rating,
  review_text,
  customer_name,
  isUpdate = false,
}) => {
  const stars = '⭐'.repeat(Math.max(1, Math.min(5, Math.round(Number(rating) || 5))));
  const html = [
    isUpdate ? '⭐ <b>Service Rating Updated</b>' : '⭐ <b>New Service Rating Received</b>',
    '',
    `✂️ <b>Service:</b> ${escapeHtml(service_name || `Service #${service_id}`)}`,
    `🌟 <b>Rating:</b> ${stars} (${escapeHtml(rating)}/5)`,
    `🙋 <b>Customer:</b> ${escapeHtml(customer_name || 'Customer')}`,
    review_text ? `💬 <b>Review:</b> ${escapeHtml(review_text)}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const results = await Promise.allSettled([sendTelegramHtmlMessage(html)]);
  results.forEach((r) => {
    if (r.status === 'rejected') console.warn('[RatingNotification] Telegram failed:', r.reason?.message || r.reason);
  });
};

const notifyAdminOfNewComplaint = async ({
  reference_number,
  title,
  complaint_type,
  priority,
  name,
  email,
  phone,
  description,
}) => {
  const tgHtml = [
    '📩 <b>New Customer Feedback / Contact</b>',
    '',
    `🔖 <b>Reference:</b> <code>${escapeHtml(reference_number || 'N/A')}</code>`,
    `🏷️ <b>Type:</b> ${escapeHtml(complaint_type || 'Feedback')} (${escapeHtml(priority || 'Medium')})`,
    `📌 <b>Subject:</b> ${escapeHtml(title || 'Customer Inquiry')}`,
    `🙋 <b>Customer:</b> ${escapeHtml(name || 'Guest')}`,
    phone ? `📞 <b>Phone:</b> ${escapeHtml(phone)}` : null,
    email ? `📧 <b>Email:</b> ${escapeHtml(email)}` : null,
    description ? `📝 <b>Message:</b> ${escapeHtml(String(description).slice(0, 350))}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
  const tasks = [sendTelegramHtmlMessage(tgHtml)];
  if (adminEmail) {
    tasks.push(
      sendEmail({
        to: adminEmail,
        fromName: 'Salon Management System',
        subject: `[Customer ${complaint_type || 'Feedback'}] ${title || reference_number}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #d1fae5;border-radius:12px;">
          <h2 style="color:#064E3B;margin-top:0;">New Customer ${escapeHtml(complaint_type || 'Feedback')}</h2>
          <p><strong>Reference:</strong> ${escapeHtml(reference_number)}</p>
          <p><strong>Subject:</strong> ${escapeHtml(title)}</p>
          <p><strong>From:</strong> ${escapeHtml(name)} (${escapeHtml(email || 'N/A')} / ${escapeHtml(phone || 'N/A')})</p>
          <p><strong>Message:</strong> ${escapeHtml(description)}</p>
        </div>`,
      })
    );
  }

  const results = await Promise.allSettled(tasks);
  results.forEach((r) => {
    if (r.status === 'rejected') console.warn('[ComplaintNotification] failed:', r.reason?.message || r.reason);
  });
};

const notifyBarberAssignment = async ({
  type = 'complaint',
  reference_number,
  title,
  barber_name,
  customer_name,
  appointment_date,
  appointment_time,
}) => {
  const html = [
    `💈 <b>Barber Assigned (${escapeHtml(type)})</b>`,
    '',
    `🔖 <b>Reference:</b> <code>${escapeHtml(reference_number || 'N/A')}</code>`,
    `👨‍🔧 <b>Assigned Barber:</b> ${escapeHtml(barber_name || 'Specialist')}`,
    title ? `📌 <b>Item:</b> ${escapeHtml(title)}` : null,
    customer_name ? `🙋 <b>Customer:</b> ${escapeHtml(customer_name)}` : null,
    appointment_date ? `📆 <b>Date:</b> ${escapeHtml(formatLocalDate(appointment_date))}` : null,
    appointment_time ? `⏰ <b>Time:</b> ${escapeHtml(formatLocalTime(appointment_time))}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  await sendTelegramHtmlMessage(html).catch((err) =>
    console.warn('[BarberAssignmentNotification] Telegram failed:', err?.message || err)
  );
};

const sendAdminBookingEmail = async (booking, { isUpdate = false } = {}) => {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
  if (!adminEmail) {
    return { skipped: true, reason: 'ADMIN_EMAIL / EMAIL_USER not configured in .env' };
  }

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3034';
  const reviewUrl = `${frontendUrl.replace(/\/$/, '')}/admin/services/review`;
  const price = booking.discount_price || booking.price || 'N/A';
  const ref = booking.reference_number || 'Pending';
  const subject = isUpdate
    ? `[Updated Booking] ${booking.service_name || 'Salon Service'} — ${ref}`
    : `[New Booking] ${booking.service_name || 'Salon Service'} — ${ref}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #d1fae5; border-radius: 12px; overflow: hidden;">
      <div style="background: #064E3B; color: #ffffff; padding: 20px 24px;">
        <h2 style="margin: 0; font-size: 18px;">${isUpdate ? 'Customer Booking Updated' : 'New Customer Booking Received'}</h2>
        <p style="margin: 6px 0 0; font-size: 13px; color: #d1fae5;">Reference: <strong>${ref}</strong></p>
      </div>
      <div style="padding: 20px 24px; background: #ffffff; color: #1f2937;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr><td style="padding: 8px 0; color: #64748b; width: 150px;">Service</td><td style="padding: 8px 0; font-weight: bold;">${booking.service_name || `Service #${booking.service_id}`}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Price</td><td style="padding: 8px 0; font-weight: bold; color: #047857;">${price} ETB</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Date &amp; Time</td><td style="padding: 8px 0; font-weight: bold;">${escapeHtml(formatLocalDate(booking.appointment_date || booking.booking_date))} at ${escapeHtml(formatLocalTime(booking.appointment_time || booking.time_slot))}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Specialist</td><td style="padding: 8px 0;">${booking.barber_name || 'Any Available Specialist'}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Customer Name</td><td style="padding: 8px 0; font-weight: bold;">${booking.customer_name || 'N/A'}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Phone</td><td style="padding: 8px 0;">${booking.customer_phone || 'N/A'}</td></tr>
          <tr><td style="padding: 8px 0; color: #64748b;">Email</td><td style="padding: 8px 0;">${booking.customer_email || 'N/A'}</td></tr>
          ${(booking.booking_note || booking.notes) ? `<tr><td style="padding: 8px 0; color: #64748b;">Notes</td><td style="padding: 8px 0;">${booking.booking_note || booking.notes}</td></tr>` : ''}
        </table>
        <div style="margin-top: 20px;">
          <a href="${reviewUrl}" style="display: inline-block; background: #047857; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; font-size: 13px;">Review Booking in Admin Portal</a>
        </div>
      </div>
    </div>
  `;

  return sendEmail({
    to: adminEmail,
    fromName: 'Salon Management System',
    subject,
    html,
    text: buildBookingSummaryText(booking, { isUpdate }),
  });
};

const notifyAdminOfNewBooking = async (booking, options = {}) => {
  if (!booking) return;
  const results = await Promise.allSettled([
    sendAdminBookingEmail(booking, options),
    sendTelegramBotNotification(booking, options),
  ]);

  results.forEach((res, idx) => {
    const channel = idx === 0 ? 'Admin Email' : 'Telegram Bot';
    if (res.status === 'rejected') {
      console.warn(`[BookingNotification] ${channel} failed:`, res.reason?.message || res.reason);
    } else if (res.value?.skipped) {
      console.info(`[BookingNotification] ${channel} skipped: ${res.value.reason}`);
    }
  });
};

module.exports = {
  buildBookingSummaryText,
  buildBookingTelegramHtml,
  buildTelegramShareUrl,
  sendTelegramBotNotification,
  sendTelegramHtmlMessage,
  notifyAdminOfNewBooking,
  notifyAdminOfNewRating,
  notifyAdminOfNewComplaint,
  notifyBarberAssignment,
};
