const path = require('path');
const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
require('dotenv').config({ path: path.resolve(__dirname, '..', envFile) });

const con = require('../models/db');
const {
  sendTelegramBotNotification,
  buildBookingTelegramHtml,
} = require('../services/bookingNotificationService');

let telegramTableEnsured = false;

const ensureTelegramTable = async () => {
  if (telegramTableEnsured) return;
  await con.promise().query(`
    CREATE TABLE IF NOT EXISTS telegram_settings (
      id INT PRIMARY KEY DEFAULT 1,
      bot_username VARCHAR(120) DEFAULT 'salon94bot',
      chat_id VARCHAR(255) NULL,
      channel_id VARCHAR(255) NULL,
      contact_username VARCHAR(120) DEFAULT 'All_isfake',
      is_enabled TINYINT(1) DEFAULT 1,
      updated_by INT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  const [rows] = await con.promise().query('SELECT id FROM telegram_settings WHERE id = 1 LIMIT 1');
  if (rows.length === 0) {
    const initialChatId =
      process.env.TELEGRAM_CHAT_ID && !String(process.env.TELEGRAM_CHAT_ID).includes('your_numeric_chat_id_here')
        ? process.env.TELEGRAM_CHAT_ID
        : null;
    const initialChannelId = process.env.TELEGRAM_CHANNEL_ID || null;
    const initialContact = (process.env.TELEGRAM_CONTACT_USERNAME || 'All_isfake').replace(/^@/, '');
    await con.promise().query(
      `INSERT INTO telegram_settings (id, bot_username, chat_id, channel_id, contact_username, is_enabled)
       VALUES (1, 'salon94bot', ?, ?, ?, 1)`,
      [initialChatId, initialChannelId, initialContact]
    );
  }
  telegramTableEnsured = true;
};

const getEffectiveConfig = async () => {
  try {
    await ensureTelegramTable();
    const [rows] = await con.promise().query('SELECT * FROM telegram_settings WHERE id = 1 LIMIT 1');
    if (rows[0]) return rows[0];
  } catch (err) {
    console.warn('[Telegram] DB config fallback to env:', err.message);
  }
  return {
    id: 1,
    bot_username: 'salon94bot',
    chat_id: process.env.TELEGRAM_CHAT_ID || '',
    channel_id: process.env.TELEGRAM_CHANNEL_ID || '',
    contact_username: (process.env.TELEGRAM_CONTACT_USERNAME || 'All_isfake').replace(/^@/, ''),
    is_enabled: 1,
  };
};

const getStatus = async (req, res) => {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN || '';
    const hasToken = Boolean(token && !token.includes('your_bot_token_here'));
    const cfg = await getEffectiveConfig();

    let botInfo = null;
    let botError = null;
    if (hasToken) {
      try {
        const tgRes = await fetch(`https://api.telegram.org/bot${token}/getMe`);
        const tgData = await tgRes.json();
        if (tgData.ok) {
          botInfo = tgData.result;
        } else {
          botError = tgData.description || 'Failed to verify bot with Telegram';
        }
      } catch (err) {
        botError = err.message || 'Unable to reach Telegram API';
      }
    }

    const botUsername = botInfo?.username || cfg.bot_username || 'salon94bot';
    return res.status(200).json({
      success: true,
      data: {
        has_token: hasToken,
        token_preview: hasToken ? `${token.slice(0, 6)}...${token.slice(-4)}` : null,
        bot_username: botUsername,
        bot_url: `https://t.me/${botUsername}`,
        bot_info: botInfo,
        bot_error: botError,
        chat_id: cfg.chat_id || '',
        channel_id: cfg.channel_id || '',
        contact_username: cfg.contact_username || 'All_isfake',
        is_enabled: Boolean(cfg.is_enabled),
        updated_at: cfg.updated_at || null,
      },
    });
  } catch (error) {
    console.error('Error getting Telegram status:', error);
    return res.status(500).json({ success: false, message: 'Failed to load Telegram bot status' });
  }
};

const updateConfig = async (req, res) => {
  try {
    await ensureTelegramTable();
    const { chat_id, channel_id, contact_username, is_enabled } = req.body;
    const cleanChatId = chat_id !== undefined ? String(chat_id).trim() : null;
    const cleanChannelId = channel_id !== undefined ? String(channel_id).trim() : null;
    const cleanContact = contact_username !== undefined
      ? String(contact_username).trim().replace(/^@/, '')
      : 'All_isfake';
    const enabledFlag = is_enabled === undefined ? 1 : (is_enabled ? 1 : 0);

    await con.promise().query(
      `UPDATE telegram_settings
       SET chat_id = ?, channel_id = ?, contact_username = ?, is_enabled = ?, updated_by = ?, updated_at = NOW()
       WHERE id = 1`,
      [cleanChatId || null, cleanChannelId || null, cleanContact || 'All_isfake', enabledFlag, req.user?.user_id || null]
    );

    if (cleanChatId !== null) process.env.TELEGRAM_CHAT_ID = cleanChatId;
    if (cleanChannelId !== null) process.env.TELEGRAM_CHANNEL_ID = cleanChannelId;
    process.env.TELEGRAM_CONTACT_USERNAME = cleanContact || 'All_isfake';

    const updated = await getEffectiveConfig();
    return res.status(200).json({
      success: true,
      message: 'Telegram bot configuration updated',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating Telegram config:', error);
    return res.status(500).json({ success: false, message: 'Failed to update Telegram configuration' });
  }
};

const getUpdates = async (req, res) => {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN || '';
    if (!token || token.includes('your_bot_token_here')) {
      return res.status(400).json({ success: false, message: 'TELEGRAM_BOT_TOKEN is not configured in backend/.env' });
    }

    const tgRes = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=30`);
    const tgData = await tgRes.json();
    if (!tgData.ok) {
      return res.status(502).json({ success: false, message: tgData.description || 'Telegram API error' });
    }

    const chatsMap = new Map();
    (tgData.result || []).forEach((u) => {
      const msg = u.message || u.channel_post || u.my_chat_member;
      const chat = msg?.chat;
      if (!chat) return;
      const id = String(chat.id);
      chatsMap.set(id, {
        chat_id: id,
        type: chat.type,
        title: chat.title || [chat.first_name, chat.last_name].filter(Boolean).join(' ') || chat.username || id,
        username: chat.username || null,
        last_text: msg?.text || msg?.caption || '',
        date: msg?.date ? new Date(msg.date * 1000).toISOString() : null,
      });
    });

    return res.status(200).json({
      success: true,
      data: Array.from(chatsMap.values()),
    });
  } catch (error) {
    console.error('Error fetching Telegram updates:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch Telegram bot chats' });
  }
};

const sendCustomMessage = async (req, res) => {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN || '';
    if (!token || token.includes('your_bot_token_here')) {
      return res.status(400).json({ success: false, message: 'TELEGRAM_BOT_TOKEN is not configured in backend/.env' });
    }

    const { message, target_chat_id } = req.body;
    const cfg = await getEffectiveConfig();
    const targets = target_chat_id
      ? [String(target_chat_id).trim()]
      : Array.from(
          new Set(
            [
              ...String(cfg.chat_id || '').split(','),
              ...String(cfg.channel_id || '').split(','),
            ]
              .map((s) => s.trim())
              .filter(Boolean)
          )
        );

    if (targets.length === 0) {
      return res.status(400).json({ success: false, message: 'No Telegram Chat ID or Channel ID is configured' });
    }

    const text =
      (message && String(message).trim()) ||
      `✅ Test alert from Salon Management System Admin (${req.user?.username || 'Admin'})`;

    const sent = [];
    for (const chatId of targets) {
      const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text }),
      });
      const tgData = await tgRes.json();
      if (!tgData.ok) {
        return res.status(502).json({
          success: false,
          message: `Telegram failed for ${chatId}: ${tgData.description || 'Unknown error'}`,
        });
      }
      sent.push({ chat_id: chatId, message_id: tgData.result?.message_id });
    }

    return res.status(200).json({
      success: true,
      message: `Message sent to ${sent.length} Telegram target(s)`,
      data: sent,
    });
  } catch (error) {
    console.error('Error sending Telegram message:', error);
    return res.status(500).json({ success: false, message: 'Failed to send Telegram message' });
  }
};

const sendBookingToTelegram = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const [rows] = await con.promise().query(
      `SELECT sb.*, s.service_name, s.price, s.discount_price, sc.category_name, e.name AS barber_name
       FROM service_bookings sb
       LEFT JOIN services s ON sb.service_id = s.id
       LEFT JOIN service_categories sc ON s.category_id = sc.id
       LEFT JOIN employees e ON sb.barber_id = e.employee_id
       WHERE sb.id = ? LIMIT 1`,
      [bookingId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const result = await sendTelegramBotNotification(rows[0]);
    if (result?.skipped) {
      return res.status(400).json({ success: false, message: result.reason });
    }

    return res.status(200).json({
      success: true,
      message: `Booking ${rows[0].reference_number || bookingId} sent to Telegram`,
      data: {
        ...result,
        preview: buildBookingTelegramHtml(rows[0]),
      },
    });
  } catch (error) {
    console.error('Error pushing booking to Telegram:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to send booking to Telegram' });
  }
};

module.exports = {
  getStatus,
  updateConfig,
  getUpdates,
  sendCustomMessage,
  sendBookingToTelegram,
};
