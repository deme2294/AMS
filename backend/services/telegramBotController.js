const path = require('path');
const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
require('dotenv').config({ path: path.resolve(__dirname, '..', envFile) });

const con = require('../models/db');
const { sendEmail } = require('./emailService');

let pollingStarted = false;
let lastUpdateOffset = 0;
let customerLinksEnsured = false;

const getBotToken = () => {
  const token = process.env.TELEGRAM_BOT_TOKEN || '';
  if (!token || token.includes('your_bot_token_here')) return null;
  return token;
};

const ensureCustomerLinksTable = async () => {
  if (customerLinksEnsured) return;
  await con.promise().query(`
    CREATE TABLE IF NOT EXISTS telegram_customer_links (
      chat_id VARCHAR(64) PRIMARY KEY,
      user_id INT NULL,
      email VARCHAR(255) NULL,
      phone VARCHAR(64) NULL,
      customer_name VARCHAR(255) NULL,
      linked_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  customerLinksEnsured = true;
};

const escapeHtml = (val) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const formatLocalTime = (timeVal) => {
  if (!timeVal) return 'N/A';
  const str = String(timeVal).trim();
  if (/\b(am|pm)\b/i.test(str)) return str;
  const match = str.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return str;
  const d = new Date();
  d.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
};

const formatLocalDate = (dateVal) => {
  if (!dateVal) return 'N/A';
  if (dateVal instanceof Date) {
    return dateVal.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
  }
  const str = String(dateVal).trim();
  const m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  return str;
};

const isAuthorizedAdminChat = async (chatId) => {
  const idStr = String(chatId);
  const envChats = String(process.env.TELEGRAM_CHAT_ID || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (envChats.includes(idStr)) return true;

  try {
    const [rows] = await con.promise().query('SELECT chat_id, channel_id FROM telegram_settings WHERE id = 1 LIMIT 1');
    if (rows[0]) {
      const dbChats = [
        ...String(rows[0].chat_id || '').split(','),
        ...String(rows[0].channel_id || '').split(','),
      ]
        .map((s) => s.trim())
        .filter(Boolean);
      if (dbChats.includes(idStr)) return true;
    }
  } catch {
    // ignore if table not yet created
  }
  return false;
};

const tgCall = async (method, body) => {
  const token = getBotToken();
  if (!token) return null;
  const resp = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return resp.json().catch(() => null);
};

/* ============================================================
 * ADMIN MENUS & CONTROLS
 * ============================================================ */
const sendAdminMainMenu = async (chatId) => {
  const text = [
    '💈 <b>Salon Management Admin Bot (@salon94bot)</b>',
    '',
    'Manage customer submissions &amp; salon services:',
    '• /bookings — Approve, reject, assign barber &amp; change status',
    '• /services — Toggle, edit or delete services',
    '• /addservice — Add a new salon service',
    '• /editservice — Edit an existing service',
    '• /complaints — Assign barber, change status &amp; manage feedback',
    '• /reply &lt;REF&gt; &lt;message&gt; — Respond &amp; resolve feedback',
    '• /ratings — View &amp; moderate customer ratings',
    '• /stats — Live salon summary',
  ].join('\n');

  await tgCall('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [
          { text: '📋 Manage Bookings', callback_data: 'cmd:bookings' },
          { text: '📩 Manage Complaints', callback_data: 'cmd:complaints' },
        ],
        [
          { text: '✂️ Manage Services', callback_data: 'cmd:services' },
          { text: '⭐ Manage Ratings', callback_data: 'cmd:ratings' },
        ],
        [
          { text: '➕ Add Service Help', callback_data: 'cmd:addservice_help' },
          { text: '📊 Live Stats', callback_data: 'cmd:stats' },
        ],
      ],
    },
  });
};

const sendBookingsControl = async (chatId) => {
  const [rows] = await con.promise().query(
    `SELECT sb.id, sb.reference_number, sb.customer_name, sb.customer_phone,
            sb.appointment_date, sb.appointment_time, sb.booking_status, sb.approval_status,
            s.service_name, e.name AS barber_name
     FROM service_bookings sb
     LEFT JOIN services s ON sb.service_id = s.id
     LEFT JOIN employees e ON sb.barber_id = e.employee_id
     WHERE sb.booking_status NOT IN ('cancelled', 'rejected', 'completed')
     ORDER BY sb.created_at DESC
     LIMIT 6`
  );

  if (rows.length === 0) {
    await tgCall('sendMessage', { chat_id: chatId, text: '✅ No active bookings right now.' });
    return;
  }

  for (const b of rows) {
    const text = [
      `📋 <b>Booking</b> <code>${escapeHtml(b.reference_number || `#${b.id}`)}</code>`,
      `✂️ ${escapeHtml(b.service_name || 'Service')}`,
      `🙋 ${escapeHtml(b.customer_name)} (${escapeHtml(b.customer_phone)})`,
      `📆 ${escapeHtml(formatLocalDate(b.appointment_date))} • ⏰ ${escapeHtml(formatLocalTime(b.appointment_time))}`,
      `👨‍🔧 Barber: <b>${escapeHtml(b.barber_name || 'Unassigned')}</b>`,
      `📌 Status: <b>${escapeHtml(b.booking_status)}</b> (${escapeHtml(b.approval_status)})`,
    ].join('\n');

    await tgCall('sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '✅ Approve', callback_data: `approve_booking:${b.id}` },
            { text: '❌ Reject', callback_data: `reject_booking:${b.id}` },
          ],
          [
            { text: '👨‍🔧 Assign Barber', callback_data: `assign_booking_menu:${b.id}` },
            { text: '🔄 Change Status', callback_data: `booking_status_menu:${b.id}` },
          ],
        ],
      },
    });
  }
};

const sendServicesControl = async (chatId) => {
  const [rows] = await con.promise().query(
    `SELECT s.id, s.service_name, s.price, s.discount_price, s.duration_minutes, s.is_available,
            sc.category_name
     FROM services s
     LEFT JOIN service_categories sc ON s.category_id = sc.id
     WHERE s.status = 'active'
     ORDER BY s.id DESC
     LIMIT 8`
  );

  if (rows.length === 0) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: 'No active services found. Add one with /addservice.',
    });
    return;
  }

  for (const s of rows) {
    const price = s.discount_price || s.price;
    const text = [
      `${s.is_available ? '🟢' : '🔴'} <b>#${s.id} ${escapeHtml(s.service_name)}</b>`,
      `🏷️ ${escapeHtml(s.category_name || 'General')} • 💰 <b>${escapeHtml(price)} ETB</b> • ⏱️ ${s.duration_minutes || 30}m`,
    ].join('\n');

    await tgCall('sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: s.is_available ? '🔴 Set Unavailable' : '🟢 Set Available',
              callback_data: `toggle_service:${s.id}`,
            },
            { text: '✏️ Edit', callback_data: `edit_service_help:${s.id}` },
            { text: '🗑️ Delete', callback_data: `delete_service_prompt:${s.id}` },
          ],
        ],
      },
    });
  }
};

const handleAddServiceCommand = async (chatId, fullText) => {
  const rawArgs = fullText.replace(/^\/addservice(?:@\S+)?/i, '').trim();
  if (!rawArgs) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: [
        '➕ <b>Add New Service via Telegram</b>',
        '',
        'Send:',
        '<code>/addservice Name | Price | DurationMins | Category | Description</code>',
        '',
        'Example:',
        '<code>/addservice Silk Press &amp; Trim | 650 | 60 | Hair Styling &amp; Care | Smooth silk press finish</code>',
      ].join('\n'),
      parse_mode: 'HTML',
    });
    return;
  }

  const parts = rawArgs.split('|').map((p) => p.trim());
  const [name, priceRaw, durationRaw, categoryInput, description] = parts;
  const price = Number(priceRaw);
  const duration = Number(durationRaw) || 30;

  if (!name || Number.isNaN(price) || price <= 0) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: '❌ Invalid format. Provide at least Name and a valid Price:\n<code>/addservice Silk Press | 650 | 60 | Hair Styling | Smooth finish</code>',
      parse_mode: 'HTML',
    });
    return;
  }

  let categoryId = 1;
  if (categoryInput) {
    if (!Number.isNaN(Number(categoryInput))) {
      categoryId = Number(categoryInput);
    } else {
      const [catRows] = await con.promise().query(
        'SELECT id FROM service_categories WHERE LOWER(category_name) LIKE ? LIMIT 1',
        [`%${categoryInput.toLowerCase()}%`]
      );
      if (catRows[0]) categoryId = catRows[0].id;
    }
  } else {
    const [firstCat] = await con.promise().query('SELECT id FROM service_categories ORDER BY id ASC LIMIT 1');
    if (firstCat[0]) categoryId = firstCat[0].id;
  }

  const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;
  const [res] = await con.promise().query(
    `INSERT INTO services
     (service_name, service_slug, description, short_description, price, duration, duration_minutes, category_id, is_available, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'active', NOW(), NOW())`,
    [name, slug, description || name, (description || name).slice(0, 120), price, duration, duration, categoryId]
  );

  await tgCall('sendMessage', {
    chat_id: chatId,
    text: `✅ Service <b>#${res.insertId} ${escapeHtml(name)}</b> (${price} ETB, ${duration}m) added and active!`,
    parse_mode: 'HTML',
  });
};

const handleEditServiceCommand = async (chatId, fullText) => {
  const rawArgs = fullText.replace(/^\/editservice(?:@\S+)?/i, '').trim();
  if (!rawArgs) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: [
        '✏️ <b>Edit Service via Telegram</b>',
        '',
        'Send:',
        '<code>/editservice ID | field | value</code>',
        'Fields: <code>name</code>, <code>price</code>, <code>discount_price</code>, <code>duration</code>, <code>description</code>',
        '',
        'Example:',
        '<code>/editservice 3 | price | 900</code>',
      ].join('\n'),
      parse_mode: 'HTML',
    });
    return;
  }

  const [idRaw, fieldRaw, ...rest] = rawArgs.split('|').map((p) => p.trim());
  const serviceId = Number(idRaw);
  const field = (fieldRaw || '').toLowerCase();
  const value = rest.join('|').trim();

  if (!serviceId || !field || !value) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: '❌ Format: <code>/editservice ID | field | value</code>',
      parse_mode: 'HTML',
    });
    return;
  }

  const fieldMap = {
    name: { col: 'service_name', val: value },
    price: { col: 'price', val: Number(value) },
    discount_price: { col: 'discount_price', val: Number(value) || null },
    duration: { col: 'duration_minutes', val: Number(value) },
    description: { col: 'description', val: value },
  };

  const target = fieldMap[field];
  if (!target || (['price', 'duration_minutes'].includes(target.col) && (Number.isNaN(target.val) || target.val <= 0))) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: '❌ Invalid field or value. Allowed fields: <code>name</code>, <code>price</code>, <code>discount_price</code>, <code>duration</code>, <code>description</code>.',
      parse_mode: 'HTML',
    });
    return;
  }

  const [upd] = await con.promise().query(
    `UPDATE services SET ${target.col} = ?, updated_at = NOW() WHERE id = ?`,
    [target.val, serviceId]
  );

  if (upd.affectedRows === 0) {
    await tgCall('sendMessage', { chat_id: chatId, text: `❌ Service #${serviceId} not found.` });
    return;
  }

  await tgCall('sendMessage', {
    chat_id: chatId,
    text: `✅ Service #${serviceId} updated: <b>${escapeHtml(field)}</b> = <code>${escapeHtml(value)}</code>`,
    parse_mode: 'HTML',
  });
};

const sendRatingsSummary = async (chatId) => {
  const [rows] = await con.promise().query(
    `SELECT sr.id, sr.service_id, sr.rating, COALESCE(sr.review_text, sr.review, '') AS review_text,
            s.service_name,
            COALESCE(NULLIF(TRIM(CONCAT(COALESCE(u.fname,''), ' ', COALESCE(u.lname,''))), ''), u.username, 'Customer') AS customer_name
     FROM service_ratings sr
     LEFT JOIN services s ON sr.service_id = s.id
     LEFT JOIN users u ON COALESCE(sr.user_id, sr.customer_id) = u.user_id
     ORDER BY sr.created_at DESC
     LIMIT 5`
  );

  if (rows.length === 0) {
    await tgCall('sendMessage', { chat_id: chatId, text: '⭐ No customer ratings yet.' });
    return;
  }

  for (const r of rows) {
    const text = [
      `⭐ <b>${escapeHtml(r.service_name || 'Service')}</b> — <b>${r.rating}/5</b>`,
      `🙋 ${escapeHtml(r.customer_name)}`,
      r.review_text ? `💬 "${escapeHtml(r.review_text)}"` : null,
    ]
      .filter(Boolean)
      .join('\n');

    await tgCall('sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [[{ text: '🗑️ Delete Rating', callback_data: `delete_rating:${r.id}` }]],
      },
    });
  }
};

const sendComplaintsSummary = async (chatId) => {
  const [rows] = await con.promise().query(
    `SELECT c.complaint_id, c.reference_number, c.title, c.complaint_type, c.status, c.priority,
            c.name, c.phone_number,
            COALESCE(NULLIF(TRIM(CONCAT(COALESCE(u.fname,''), ' ', COALESCE(u.lname,''))), ''), u.username) AS assigned_barber
     FROM complaints c
     LEFT JOIN users u ON c.assigned_to_user_id = u.user_id
     ORDER BY c.created_at DESC
     LIMIT 5`
  );

  if (rows.length === 0) {
    await tgCall('sendMessage', { chat_id: chatId, text: '📩 No customer feedback or contacts yet.' });
    return;
  }

  for (const c of rows) {
    const text = [
      `📩 <code>${escapeHtml(c.reference_number)}</code> • <b>${escapeHtml(c.status)}</b> (${escapeHtml(c.priority || 'Medium')})`,
      `📌 ${escapeHtml(c.title)}`,
      `🙋 ${escapeHtml(c.name)}${c.phone_number ? ` (${escapeHtml(c.phone_number)})` : ''}`,
      `👨‍🔧 Assigned: <b>${escapeHtml(c.assigned_barber || 'Unassigned')}</b>`,
      `<i>Reply via: /reply ${escapeHtml(c.reference_number)} Your message</i>`,
    ].join('\n');

    await tgCall('sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      reply_markup: {
        inline_keyboard: [
          [
            { text: '👨‍🔧 Assign Barber', callback_data: `assign_complaint_menu:${c.complaint_id}` },
            { text: '🔄 Change Status', callback_data: `complaint_status_menu:${c.complaint_id}` },
          ],
        ],
      },
    });
  }
};

const sendStatsSummary = async (chatId) => {
  const [[bk]] = await con.promise().query(
    "SELECT COUNT(*) AS cnt FROM service_bookings WHERE approval_status = 'waiting' AND booking_status NOT IN ('cancelled','rejected')"
  );
  const [[sv]] = await con.promise().query("SELECT COUNT(*) AS cnt FROM services WHERE status = 'active' AND is_available = 1");
  const [[cp]] = await con.promise().query("SELECT COUNT(*) AS cnt FROM complaints WHERE status = 'Pending'");
  const [[rt]] = await con.promise().query('SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 0) AS avg_r FROM service_ratings');

  const text = [
    '📊 <b>Salon Live Overview</b>',
    '',
    `📋 Pending Bookings: <b>${bk?.cnt || 0}</b>`,
    `✂️ Available Services: <b>${sv?.cnt || 0}</b>`,
    `📩 Pending Feedback/Contacts: <b>${cp?.cnt || 0}</b>`,
    `⭐ Total Ratings: <b>${rt?.cnt || 0}</b> (Avg: <b>${Number(rt?.avg_r || 0).toFixed(1)}/5</b>)`,
  ].join('\n');

  await tgCall('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML' });
};

const handleReplyCommand = async (chatId, fullText) => {
  const match = fullText.trim().match(/^\/reply(?:@\S+)?\s+(\S+)\s+([\s\S]+)$/i);
  if (!match) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: 'Usage: <code>/reply COMP-XXXXXX Your response message</code>',
      parse_mode: 'HTML',
    });
    return;
  }

  const refOrId = match[1].trim();
  const responseText = match[2].trim();

  const [rows] = await con.promise().query(
    'SELECT * FROM complaints WHERE reference_number = ? OR complaint_id = ? LIMIT 1',
    [refOrId, Number(refOrId) || 0]
  );
  if (rows.length === 0) {
    await tgCall('sendMessage', { chat_id: chatId, text: `❌ Complaint/Feedback "${escapeHtml(refOrId)}" not found.`, parse_mode: 'HTML' });
    return;
  }

  const complaint = rows[0];
  await con.promise().query(
    "UPDATE complaints SET admin_response = ?, response_date = NOW(), status = 'Resolved', updated_at = NOW() WHERE complaint_id = ?",
    [responseText, complaint.complaint_id]
  );
  await con.promise().query(
    `INSERT INTO complaint_history (complaint_id, changed_by, old_status, new_status, change_notes, created_at)
     VALUES (?, NULL, ?, 'Resolved', ?, NOW())`,
    [complaint.complaint_id, complaint.status, `Resolved via Telegram Admin Bot: ${responseText.slice(0, 180)}`]
  ).catch(() => {});

  let emailSent = false;
  if (complaint.email && complaint.email.includes('@')) {
    const emailRes = await sendEmail({
      to: complaint.email,
      fromName: 'Salon Customer Care',
      subject: `Update on Your Feedback [${complaint.reference_number}]: Resolved`,
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:20px;border:1px solid #d1fae5;border-radius:12px;">
        <h2 style="color:#064E3B;margin-top:0;">Feedback Resolved</h2>
        <p>Dear <strong>${escapeHtml(complaint.name)}</strong>,</p>
        <p>Reference: <strong>${escapeHtml(complaint.reference_number)}</strong></p>
        <p><strong>Admin Response:</strong> ${escapeHtml(responseText)}</p>
      </div>`,
    }).catch(() => ({ success: false }));
    emailSent = Boolean(emailRes?.success);
  }

  await tgCall('sendMessage', {
    chat_id: chatId,
    text: `✅ <code>${escapeHtml(complaint.reference_number)}</code> marked <b>Resolved</b>.${emailSent ? ' Customer notified via email.' : ''}`,
    parse_mode: 'HTML',
  });
};

/* ============================================================
 * CUSTOMER MENUS & PERMITTED ACTIONS (SEPARATED FROM ADMIN)
 * ============================================================ */
const sendCustomerMainMenu = async (chatId) => {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3034').replace(/\/$/, '');
  const text = [
    '✨ <b>Welcome to Salon Management Bot (@salon94bot)</b>',
    '',
    'Customer Self-Service Menu:',
    '• /c_services — Browse available salon services &amp; prices',
    '• /link &lt;email_or_phone&gt; — Link your customer account',
    '• /mybookings — View your own appointments &amp; status',
    '• /track &lt;REF&gt; — Track booking or feedback status',
    '• /contact — Salon contact details',
    '',
    `🌐 Customer Portal: ${frontendUrl}/customer/dashboard/overview`,
  ].join('\n');

  await tgCall('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [
        [
          { text: '✂️ Browse Services', callback_data: 'cust:services' },
          { text: '📋 My Bookings', callback_data: 'cust:mybookings' },
        ],
        [
          { text: '🔍 Track by Ref', callback_data: 'cust:track_help' },
          { text: '📞 Salon Contact', callback_data: 'cust:contact' },
        ],
      ],
    },
  });
};

const sendCustomerServices = async (chatId) => {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:3034').replace(/\/$/, '');
  const [rows] = await con.promise().query(
    `SELECT s.id, s.service_name, s.price, s.discount_price, s.duration_minutes,
            COALESCE(s.rating_avg, 0) AS rating_avg, sc.category_name
     FROM services s
     LEFT JOIN service_categories sc ON s.category_id = sc.id
     WHERE s.status = 'active' AND s.is_available = 1
     ORDER BY s.is_featured DESC, s.id DESC
     LIMIT 8`
  );

  if (rows.length === 0) {
    await tgCall('sendMessage', { chat_id: chatId, text: 'No services are currently available.' });
    return;
  }

  const lines = rows.map((s) => {
    const price = s.discount_price || s.price;
    const ratingStr = Number(s.rating_avg) > 0 ? ` • ⭐ ${Number(s.rating_avg).toFixed(1)}` : '';
    return `• <b>${escapeHtml(s.service_name)}</b> (${escapeHtml(s.category_name || 'General')})\n  💰 ${price} ETB • ⏱️ ${s.duration_minutes || 30}m${ratingStr}\n  🔗 Book: ${frontendUrl}/customer/services/book/${s.id}`;
  });

  await tgCall('sendMessage', {
    chat_id: chatId,
    text: ['✂️ <b>Available Salon Services</b>', '', ...lines].join('\n\n'),
    parse_mode: 'HTML',
  });
};

const handleCustomerLinkCommand = async (chatId, fullText) => {
  await ensureCustomerLinksTable();
  const identifier = fullText.replace(/^\/link(?:@\S+)?/i, '').trim();
  if (!identifier) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: '🔗 Link your customer account by sending:\n<code>/link your-email@example.com</code>',
      parse_mode: 'HTML',
    });
    return;
  }

  const [users] = await con.promise().query(
    `SELECT user_id, email, phone,
            COALESCE(NULLIF(TRIM(CONCAT(COALESCE(fname,''), ' ', COALESCE(lname,''))), ''), username, email) AS full_name
     FROM users
     WHERE (LOWER(email) = LOWER(?) OR phone = ?) AND role_id = 3
     LIMIT 1`,
    [identifier, identifier]
  );

  if (users.length === 0) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: '❌ No customer account found with that email or phone. Register in the Customer Portal first.',
    });
    return;
  }

  const u = users[0];
  await con.promise().query(
    `INSERT INTO telegram_customer_links (chat_id, user_id, email, phone, customer_name)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), email = VALUES(email), phone = VALUES(phone), customer_name = VALUES(customer_name)`,
    [String(chatId), u.user_id, u.email || null, u.phone || null, u.full_name || null]
  );

  await tgCall('sendMessage', {
    chat_id: chatId,
    text: `✅ Linked to customer account: <b>${escapeHtml(u.full_name)}</b>!\nYou can now use /mybookings to view your appointments.`,
    parse_mode: 'HTML',
  });
};

const sendCustomerMyBookings = async (chatId) => {
  await ensureCustomerLinksTable();
  const [links] = await con.promise().query(
    'SELECT * FROM telegram_customer_links WHERE chat_id = ? LIMIT 1',
    [String(chatId)]
  );
  if (links.length === 0) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: '🔗 Please link your customer account first:\n<code>/link your-email@example.com</code>',
      parse_mode: 'HTML',
    });
    return;
  }

  const link = links[0];
  const [rows] = await con.promise().query(
    `SELECT sb.reference_number, sb.appointment_date, sb.appointment_time,
            sb.booking_status, sb.approval_status, s.service_name, e.name AS barber_name
     FROM service_bookings sb
     LEFT JOIN services s ON sb.service_id = s.id
     LEFT JOIN employees e ON sb.barber_id = e.employee_id
     WHERE sb.customer_id = ? OR LOWER(sb.customer_email) = LOWER(?)
     ORDER BY sb.created_at DESC
     LIMIT 6`,
    [link.user_id || 0, link.email || '']
  );

  if (rows.length === 0) {
    await tgCall('sendMessage', { chat_id: chatId, text: '📋 You have no bookings yet.' });
    return;
  }

  const text = [
    `📋 <b>Your Bookings (${escapeHtml(link.customer_name || 'Customer')})</b>`,
    '',
    ...rows.map(
      (b) =>
        `• <code>${escapeHtml(b.reference_number)}</code> — <b>${escapeHtml(b.service_name || 'Service')}</b>\n  📆 ${escapeHtml(formatLocalDate(b.appointment_date))} • ⏰ ${escapeHtml(formatLocalTime(b.appointment_time))}\n  📌 ${escapeHtml(b.booking_status)} (${escapeHtml(b.approval_status)}) • 👨‍🔧 ${escapeHtml(b.barber_name || 'Pending')}`
    ),
  ].join('\n\n');

  await tgCall('sendMessage', { chat_id: chatId, text, parse_mode: 'HTML' });
};

const handleCustomerTrackCommand = async (chatId, fullText) => {
  const ref = fullText.replace(/^\/track(?:@\S+)?/i, '').trim();
  if (!ref) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: '🔍 Track a booking or feedback by sending:\n<code>/track BOOK-12345</code> or <code>/track COMP-12345</code>',
      parse_mode: 'HTML',
    });
    return;
  }

  const [bookings] = await con.promise().query(
    `SELECT sb.reference_number, sb.appointment_date, sb.appointment_time, sb.booking_status, sb.approval_status, s.service_name
     FROM service_bookings sb
     LEFT JOIN services s ON sb.service_id = s.id
     WHERE sb.reference_number = ? LIMIT 1`,
    [ref]
  );

  if (bookings[0]) {
    const b = bookings[0];
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: [
        `🔍 <b>Booking Status</b> <code>${escapeHtml(b.reference_number)}</code>`,
        `✂️ ${escapeHtml(b.service_name || 'Service')}`,
        `📆 ${escapeHtml(formatLocalDate(b.appointment_date))} • ⏰ ${escapeHtml(formatLocalTime(b.appointment_time))}`,
        `📌 Status: <b>${escapeHtml(b.booking_status)}</b> (${escapeHtml(b.approval_status)})`,
      ].join('\n'),
      parse_mode: 'HTML',
    });
    return;
  }

  const [complaints] = await con.promise().query(
    'SELECT reference_number, title, status, admin_response FROM complaints WHERE reference_number = ? LIMIT 1',
    [ref]
  );
  if (complaints[0]) {
    const c = complaints[0];
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: [
        `🔍 <b>Feedback Status</b> <code>${escapeHtml(c.reference_number)}</code>`,
        `📌 ${escapeHtml(c.title)}`,
        `📊 Status: <b>${escapeHtml(c.status)}</b>`,
        c.admin_response ? `💬 Admin Response: ${escapeHtml(c.admin_response)}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
      parse_mode: 'HTML',
    });
    return;
  }

  await tgCall('sendMessage', { chat_id: chatId, text: `❌ No booking or feedback found for <code>${escapeHtml(ref)}</code>.`, parse_mode: 'HTML' });
};

const sendCustomerContactInfo = async (chatId) => {
  await tgCall('sendMessage', {
    chat_id: chatId,
    text: [
      '📞 <b>Salon Contact &amp; Support</b>',
      '',
      '• Telegram: @All_isfake',
      '• WhatsApp / Phone: <code>0986591922</code>',
      '• Instagram: @demshu12',
      '• Email: demshuterefe94@gmail.com',
    ].join('\n'),
    parse_mode: 'HTML',
  });
};

/* ============================================================
 * CALLBACK & MESSAGE ROUTERS (ROLE-SEPARATED)
 * ============================================================ */
const handleCallbackQuery = async (cq) => {
  const chatId = cq.message?.chat?.id;
  if (!chatId) return;

  const data = String(cq.data || '');

  // Customer callbacks (permitted to all users)
  if (data === 'cust:services') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return sendCustomerServices(chatId);
  }
  if (data === 'cust:mybookings') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return sendCustomerMyBookings(chatId);
  }
  if (data === 'cust:track_help') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return handleCustomerTrackCommand(chatId, '/track');
  }
  if (data === 'cust:contact') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return sendCustomerContactInfo(chatId);
  }

  // Strictly enforce Admin authorization for all Admin callbacks
  if (!(await isAuthorizedAdminChat(chatId))) {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: '🔒 Admin access required.', show_alert: true });
    return;
  }

  if (data === 'cmd:bookings') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return sendBookingsControl(chatId);
  }
  if (data === 'cmd:services') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return sendServicesControl(chatId);
  }
  if (data === 'cmd:addservice_help') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return handleAddServiceCommand(chatId, '/addservice');
  }
  if (data === 'cmd:ratings') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return sendRatingsSummary(chatId);
  }
  if (data === 'cmd:complaints') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return sendComplaintsSummary(chatId);
  }
  if (data === 'cmd:stats') {
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    return sendStatsSummary(chatId);
  }

  if (data.startsWith('approve_booking:')) {
    const id = Number(data.split(':')[1]);
    await con.promise().query(
      "UPDATE service_bookings SET approval_status = 'approved', booking_status = 'confirmed', updated_at = NOW() WHERE id = ?",
      [id]
    );
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Booking approved!' });
    await tgCall('sendMessage', { chat_id: chatId, text: `✅ Booking #${id} approved & confirmed.` });
    return;
  }

  if (data.startsWith('reject_booking:')) {
    const id = Number(data.split(':')[1]);
    await con.promise().query(
      "UPDATE service_bookings SET approval_status = 'rejected', booking_status = 'cancelled', updated_at = NOW() WHERE id = ?",
      [id]
    );
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Booking rejected.' });
    await tgCall('sendMessage', { chat_id: chatId, text: `❌ Booking #${id} rejected & cancelled.` });
    return;
  }

  if (data.startsWith('booking_status_menu:')) {
    const id = Number(data.split(':')[1]);
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `🔄 Select new status for Booking #${id}:`,
      reply_markup: {
        inline_keyboard: [
          [
            { text: 'Confirmed', callback_data: `set_booking_status:${id}:confirmed` },
            { text: 'In Progress', callback_data: `set_booking_status:${id}:in_progress` },
          ],
          [
            { text: 'Completed', callback_data: `set_booking_status:${id}:completed` },
            { text: 'Cancelled', callback_data: `set_booking_status:${id}:cancelled` },
          ],
        ],
      },
    });
    return;
  }

  if (data.startsWith('set_booking_status:')) {
    const [, idStr, status] = data.split(':');
    const id = Number(idStr);
    const approval = status === 'cancelled' ? 'rejected' : 'approved';
    await con.promise().query(
      'UPDATE service_bookings SET booking_status = ?, approval_status = ?, updated_at = NOW() WHERE id = ?',
      [status, approval, id]
    );
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `Status set to ${status}` });
    await tgCall('sendMessage', { chat_id: chatId, text: `✅ Booking #${id} status updated to <b>${escapeHtml(status)}</b>.`, parse_mode: 'HTML' });
    return;
  }

  if (data.startsWith('assign_booking_menu:')) {
    const bookingId = Number(data.split(':')[1]);
    const [barbers] = await con.promise().query('SELECT employee_id, name FROM employees ORDER BY name ASC LIMIT 12');
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    if (barbers.length === 0) {
      await tgCall('sendMessage', { chat_id: chatId, text: 'No barbers/specialists found in employees table.' });
      return;
    }
    const keyboard = barbers.map((b) => [
      { text: `👨‍🔧 ${b.name}`, callback_data: `assign_booking:${bookingId}:${b.employee_id}` },
    ]);
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `👨‍🔧 Choose a barber for Booking #${bookingId}:`,
      reply_markup: { inline_keyboard: keyboard },
    });
    return;
  }

  if (data.startsWith('assign_booking:')) {
    const [, bookingIdStr, barberIdStr] = data.split(':');
    const bookingId = Number(bookingIdStr);
    const barberId = Number(barberIdStr);
    await con.promise().query('UPDATE service_bookings SET barber_id = ?, updated_at = NOW() WHERE id = ?', [barberId, bookingId]);
    const [bRows] = await con.promise().query('SELECT name FROM employees WHERE employee_id = ? LIMIT 1', [barberId]);
    const barberName = bRows[0]?.name || `#${barberId}`;
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `Assigned to ${barberName}` });
    await tgCall('sendMessage', { chat_id: chatId, text: `✅ Booking #${bookingId} assigned to <b>${escapeHtml(barberName)}</b>.`, parse_mode: 'HTML' });
    return;
  }

  if (data.startsWith('complaint_status_menu:')) {
    const id = Number(data.split(':')[1]);
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `🔄 Select new status for Complaint #${id}:`,
      reply_markup: {
        inline_keyboard: [
          [
            { text: 'Pending', callback_data: `set_complaint_status:${id}:Pending` },
            { text: 'In Progress', callback_data: `set_complaint_status:${id}:In Progress` },
          ],
          [
            { text: 'Resolved', callback_data: `set_complaint_status:${id}:Resolved` },
            { text: 'Closed', callback_data: `set_complaint_status:${id}:Closed` },
          ],
        ],
      },
    });
    return;
  }

  if (data.startsWith('set_complaint_status:')) {
    const [, idStr, ...statusParts] = data.split(':');
    const id = Number(idStr);
    const newStatus = statusParts.join(':');
    const [rows] = await con.promise().query('SELECT * FROM complaints WHERE complaint_id = ? LIMIT 1', [id]);
    if (rows.length === 0) {
      await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Complaint not found', show_alert: true });
      return;
    }
    const c = rows[0];
    await con.promise().query('UPDATE complaints SET status = ?, updated_at = NOW() WHERE complaint_id = ?', [newStatus, id]);
    await con.promise().query(
      `INSERT INTO complaint_history (complaint_id, changed_by, old_status, new_status, change_notes, created_at)
       VALUES (?, NULL, ?, ?, 'Status updated via Telegram Admin Bot', NOW())`,
      [id, c.status, newStatus]
    ).catch(() => {});
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `Status: ${newStatus}` });
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `✅ <code>${escapeHtml(c.reference_number)}</code> status updated to <b>${escapeHtml(newStatus)}</b>.`,
      parse_mode: 'HTML',
    });
    return;
  }

  if (data.startsWith('assign_complaint_menu:')) {
    const complaintId = Number(data.split(':')[1]);
    const [barbers] = await con.promise().query(
      `SELECT user_id, COALESCE(NULLIF(TRIM(CONCAT(COALESCE(fname,''), ' ', COALESCE(lname,''))), ''), username, email) AS barber_name
       FROM users
       WHERE role_id = 2
       ORDER BY barber_name ASC
       LIMIT 12`
    );
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    if (barbers.length === 0) {
      await tgCall('sendMessage', { chat_id: chatId, text: 'No barber user accounts (role_id = 2) found.' });
      return;
    }
    const keyboard = barbers.map((b) => [
      { text: `👨‍🔧 ${b.barber_name}`, callback_data: `assign_complaint:${complaintId}:${b.user_id}` },
    ]);
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `👨‍🔧 Assign Complaint #${complaintId} to barber:`,
      reply_markup: { inline_keyboard: keyboard },
    });
    return;
  }

  if (data.startsWith('assign_complaint:')) {
    const [, complaintIdStr, userIdStr] = data.split(':');
    const complaintId = Number(complaintIdStr);
    const userId = Number(userIdStr);
    await con.promise().query('UPDATE complaints SET assigned_to_user_id = ?, updated_at = NOW() WHERE complaint_id = ?', [userId, complaintId]);
    const [uRows] = await con.promise().query(
      "SELECT COALESCE(NULLIF(TRIM(CONCAT(COALESCE(fname,''), ' ', COALESCE(lname,''))), ''), username) AS barber_name FROM users WHERE user_id = ? LIMIT 1",
      [userId]
    );
    const barberName = uRows[0]?.barber_name || `Barber #${userId}`;
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: `Assigned to ${barberName}` });
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `✅ Complaint #${complaintId} assigned to <b>${escapeHtml(barberName)}</b> (visible in their Barber notifications).`,
      parse_mode: 'HTML',
    });
    return;
  }

  if (data.startsWith('toggle_service:')) {
    const id = Number(data.split(':')[1]);
    await con.promise().query('UPDATE services SET is_available = IF(is_available = 1, 0, 1) WHERE id = ?', [id]);
    const [rows] = await con.promise().query('SELECT service_name, is_available FROM services WHERE id = ? LIMIT 1', [id]);
    const svc = rows[0];
    await tgCall('answerCallbackQuery', {
      callback_query_id: cq.id,
      text: `${svc?.service_name || 'Service'} is now ${svc?.is_available ? 'Available' : 'Unavailable'}`,
    });
    return sendServicesControl(chatId);
  }

  if (data.startsWith('edit_service_help:')) {
    const id = Number(data.split(':')[1]);
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: [
        `✏️ <b>Edit Service #${id}</b>`,
        'Send:',
        `<code>/editservice ${id} | price | 750</code>`,
        `<code>/editservice ${id} | name | New Service Name</code>`,
        `<code>/editservice ${id} | duration | 45</code>`,
      ].join('\n'),
      parse_mode: 'HTML',
    });
    return;
  }

  if (data.startsWith('delete_service_prompt:')) {
    const id = Number(data.split(':')[1]);
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id });
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: `⚠️ Are you sure you want to delete Service #${id}?`,
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🗑️ Yes, Delete Service', callback_data: `confirm_delete_service:${id}` },
            { text: 'Cancel', callback_data: 'cmd:services' },
          ],
        ],
      },
    });
    return;
  }

  if (data.startsWith('confirm_delete_service:')) {
    const id = Number(data.split(':')[1]);
    await con.promise().query("UPDATE services SET status = 'deleted', is_available = 0, updated_at = NOW() WHERE id = ?", [id]);
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Service deleted' });
    await tgCall('sendMessage', { chat_id: chatId, text: `🗑️ Service #${id} has been deleted.` });
    return;
  }

  if (data.startsWith('delete_rating:')) {
    const ratingId = Number(data.split(':')[1]);
    const [rows] = await con.promise().query('SELECT service_id FROM service_ratings WHERE id = ? LIMIT 1', [ratingId]);
    if (rows.length === 0) {
      await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Rating already deleted' });
      return;
    }
    const serviceId = rows[0].service_id;
    await con.promise().query('DELETE FROM service_ratings WHERE id = ?', [ratingId]);
    const [avgRows] = await con.promise().query(
      'SELECT COUNT(DISTINCT COALESCE(user_id, customer_id)) AS cnt, AVG(rating) AS avg_val FROM service_ratings WHERE service_id = ?',
      [serviceId]
    );
    const cnt = avgRows[0]?.cnt || 0;
    const avgVal = cnt > 0 ? parseFloat(avgRows[0].avg_val || 0).toFixed(2) : '0.00';
    await con.promise().query('UPDATE services SET rating_avg = ?, rating_count = ? WHERE id = ?', [avgVal, cnt, serviceId]).catch(() => {});
    await tgCall('answerCallbackQuery', { callback_query_id: cq.id, text: 'Rating deleted' });
    await tgCall('sendMessage', { chat_id: chatId, text: `🗑️ Rating #${ratingId} deleted and service rating updated.` });
  }
};

const processTelegramUpdate = async (u) => {
  if (u.callback_query) {
    await handleCallbackQuery(u.callback_query);
    return;
  }
  const msg = u.message;
  if (!msg || !msg.text || !msg.chat?.id) return;

  const chatId = msg.chat.id;
  const cmd = msg.text.trim().split(/\s+/)[0].toLowerCase().split('@')[0];
  const isAdmin = await isAuthorizedAdminChat(chatId);

  // Admin commands
  if (isAdmin) {
    if (cmd === '/start' || cmd === '/help' || cmd === '/menu') return sendAdminMainMenu(chatId);
    if (cmd === '/bookings') return sendBookingsControl(chatId);
    if (cmd === '/services') return sendServicesControl(chatId);
    if (cmd === '/addservice') return handleAddServiceCommand(chatId, msg.text);
    if (cmd === '/editservice') return handleEditServiceCommand(chatId, msg.text);
    if (cmd === '/ratings') return sendRatingsSummary(chatId);
    if (cmd === '/complaints' || cmd === '/feedback' || cmd === '/contacts') return sendComplaintsSummary(chatId);
    if (cmd === '/stats') return sendStatsSummary(chatId);
    if (cmd === '/reply') return handleReplyCommand(chatId, msg.text);
  }

  // Customer permitted commands (strictly separated from Admin)
  if (cmd === '/start' || cmd === '/help' || cmd === '/menu') return sendCustomerMainMenu(chatId);
  if (cmd === '/c_services') return sendCustomerServices(chatId);
  if (cmd === '/link') return handleCustomerLinkCommand(chatId, msg.text);
  if (cmd === '/mybookings') return sendCustomerMyBookings(chatId);
  if (cmd === '/track') return handleCustomerTrackCommand(chatId, msg.text);
  if (cmd === '/contact') return sendCustomerContactInfo(chatId);

  // Block Admin commands for non-Admin users
  if (['/bookings', '/services', '/addservice', '/editservice', '/ratings', '/complaints', '/feedback', '/contacts', '/stats', '/reply'].includes(cmd)) {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text: '🔒 Admin access required for this command. Use /help to view your Customer Bot menu.',
    });
  }
};

const pollLoop = async () => {
  const token = getBotToken();
  if (!token) return;
  let nextDelay = 2500;
  try {
    const resp = await fetch(
      `https://api.telegram.org/bot${token}/getUpdates?offset=${lastUpdateOffset + 1}&timeout=10&allowed_updates=${encodeURIComponent(
        JSON.stringify(['message', 'callback_query'])
      )}`
    );
    const data = await resp.json();
    if (data?.ok && Array.isArray(data.result)) {
      for (const u of data.result) {
        if (u.update_id > lastUpdateOffset) lastUpdateOffset = u.update_id;
        await processTelegramUpdate(u).catch((err) =>
          console.warn('[TelegramBot] update error:', err?.message || err)
        );
      }
    }
  } catch (err) {
    nextDelay = 15000;
    console.warn('[TelegramBot] poll warning:', err?.message || err);
  } finally {
    setTimeout(pollLoop, nextDelay);
  }
};

const startTelegramBotController = () => {
  if (pollingStarted || !getBotToken()) return;
  pollingStarted = true;
  console.log('🤖 Telegram Control Bot (@salon94bot) polling started (Admin + Customer roles)');
  setTimeout(pollLoop, 3000);
};

module.exports = { startTelegramBotController };
