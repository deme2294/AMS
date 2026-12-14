const pool = require('../models/db');
const { sendWhatsAppMessage } = require('../services/whatsappService');
const { runReminderJob } = require('../services/reminderDaemon');

/**
 * Get notification logs with filtering
 */
exports.getLogs = async (req, res) => {
  try {
    const { channel, status, event_type, limit = 50, page = 1 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    let where = [];
    let params = [];

    if (channel) {
      where.push('channel = ?');
      params.push(channel);
    }
    if (status) {
      where.push('status = ?');
      params.push(status);
    }
    if (event_type) {
      where.push('event_type = ?');
      params.push(event_type);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

    const [logs] = await pool.promise().query(
      `SELECT * FROM notification_logs ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, parseInt(limit, 10), offset]
    );

    const [countRows] = await pool.promise().query(
      `SELECT COUNT(*) as total FROM notification_logs ${whereSql}`,
      params
    );

    res.json({
      success: true,
      logs,
      total: countRows[0]?.total || 0,
      page: parseInt(page, 10),
      totalPages: Math.ceil((countRows[0]?.total || 0) / parseInt(limit, 10))
    });
  } catch (err) {
    console.error('[REMINDER] Error getting logs:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve notification logs.' });
  }
};

/**
 * Manually trigger a reminder for a booking
 */
exports.sendManualReminder = async (req, res) => {
  try {
    const { booking_id } = req.body;
    if (!booking_id) {
      return res.status(400).json({ success: false, message: 'booking_id is required' });
    }

    const [bookingRows] = await pool.promise().query(`
      SELECT sb.*, s.service_name,
             COALESCE(sb.customer_name, 'Valued Guest') as customer_name,
             sb.customer_phone as phone,
             b.branch_name, b.address as branch_address
      FROM service_bookings sb
      JOIN services s ON sb.service_id = s.id
      LEFT JOIN branches b ON sb.branch_id = b.id
      WHERE sb.id = ?
    `, [booking_id]);

    if (bookingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const appt = bookingRows[0];
    if (!appt.phone) {
      return res.status(400).json({ success: false, message: 'Customer does not have a phone number on record.' });
    }

    const msg = `🔔 *APPOINTMENT REMINDER*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `Hello ${appt.customer_name},\n` +
      `Reminder for your upcoming booking: *${appt.service_name}* on *${appt.appointment_date}* at *${(appt.appointment_time || '').slice(0, 5)}*.\n` +
      `📍 ${appt.branch_name || 'Main Branch'} (${appt.branch_address || 'Addis Ababa'})\n` +
      `Booking Ref: *${appt.reference_number || `BK-${appt.id}`}*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `See you soon at Barbershop Pro!`;

    const result = await sendWhatsAppMessage({
      to: appt.phone,
      message: msg,
      metadata: {
        recipient_type: 'customer',
        recipient_id: appt.customer_id || appt.id,
        recipient_id: appt.user_id,
        event_type: 'reminder_24h',
        title: `Manual Reminder for Booking #${appt.id}`
      }
    });

    res.json({
      success: true,
      message: 'Reminder sent successfully',
      result
    });
  } catch (err) {
    console.error('[REMINDER] Manual reminder failed:', err);
    res.status(500).json({ success: false, message: 'Failed to send reminder: ' + err.message });
  }
};

/**
 * Trigger background scan on demand
 */
exports.triggerScan = async (req, res) => {
  try {
    await runReminderJob();
    res.json({ success: true, message: 'Automated reminder scan completed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
