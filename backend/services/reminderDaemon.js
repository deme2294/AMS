/**
 * AMS Automated Appointment Reminders Daemon
 * 
 * Periodically evaluates upcoming appointments and dispatches:
 * - 24-Hour Reminder Notice
 * - 2-Hour "Get Ready" Notice
 * Uses notification_logs to prevent duplicate reminder notifications.
 */

const pool = require('../models/db');
const { sendWhatsAppMessage } = require('./whatsappService');

async function runReminderJob() {
  try {
    // 1. Scan for appointments starting tomorrow (24h reminder window)
    const [upcoming24h] = await pool.promise().query(`
      SELECT sb.*, s.service_name,
             COALESCE(sb.customer_name, 'Valued Guest') as customer_name,
             COALESCE(sb.customer_phone, '') as phone,
             COALESCE(sb.customer_email, '') as email,
             b.branch_name, b.address as branch_address
      FROM service_bookings sb
      JOIN services s ON sb.service_id = s.id
      LEFT JOIN branches b ON sb.branch_id = b.id
      WHERE (sb.status IN ('confirmed', 'approved') OR sb.booking_status IN ('confirmed', 'approved'))
        AND sb.appointment_date = DATE_ADD(CURDATE(), INTERVAL 1 DAY)
        AND NOT EXISTS (
          SELECT 1 FROM notification_logs nl
          WHERE nl.recipient_id = sb.customer_id
            AND nl.event_type = 'reminder_24h'
            AND DATE(nl.created_at) = CURDATE()
        )
      LIMIT 50
    `);

    for (const appt of upcoming24h) {
      if (appt.phone) {
        const msg = `📅 *APPOINTMENT REMINDER (Tomorrow)*\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `Hello ${appt.customer_name},\n` +
          `Your appointment for *${appt.service_name}* is scheduled for tomorrow at *${(appt.appointment_time || '').slice(0, 5)}*.\n` +
          `📍 Location: ${appt.branch_name || 'Main Branch'} (${appt.branch_address || 'Addis Ababa'})\n` +
          `Reference: *${appt.reference_number || `BK-${appt.id}`}*\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `Need to reschedule? Visit our portal or reply directly.`;

        await sendWhatsAppMessage({
          to: appt.phone,
          message: msg,
          metadata: {
            recipient_type: 'customer',
            recipient_id: appt.customer_id || appt.id,
            event_type: 'reminder_24h',
            title: `24h Reminder for ${appt.service_name}`
          }
        });
      }
    }

    // 2. Scan for appointments starting today in next 2 hours
    const [upcoming2h] = await pool.promise().query(`
      SELECT sb.*, s.service_name,
             COALESCE(sb.customer_name, 'Valued Guest') as customer_name,
             COALESCE(sb.customer_phone, '') as phone,
             COALESCE(sb.customer_email, '') as email,
             b.branch_name, b.address as branch_address
      FROM service_bookings sb
      JOIN services s ON sb.service_id = s.id
      LEFT JOIN branches b ON sb.branch_id = b.id
      WHERE (sb.status IN ('confirmed', 'approved') OR sb.booking_status IN ('confirmed', 'approved'))
        AND sb.appointment_date = CURDATE()
        AND TIMEDIFF(sb.appointment_time, CURTIME()) BETWEEN '00:30:00' AND '02:30:00'
        AND NOT EXISTS (
          SELECT 1 FROM notification_logs nl
          WHERE nl.recipient_id = sb.customer_id
            AND nl.event_type = 'reminder_2h'
            AND DATE(nl.created_at) = CURDATE()
        )
      LIMIT 50
    `);

    for (const appt of upcoming2h) {
      if (appt.phone) {
        const msg = `⏰ *UPCOMING APPOINTMENT TODAY*\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `Hello ${appt.customer_name},\n` +
          `Your stylist is preparing for you! Your session for *${appt.service_name}* begins at *${(appt.appointment_time || '').slice(0, 5)}* today.\n` +
          `📍 ${appt.branch_name || 'Main Branch'}\n` +
          `See you shortly!`;

        await sendWhatsAppMessage({
          to: appt.phone,
          message: msg,
          metadata: {
            recipient_type: 'customer',
            recipient_id: appt.customer_id || appt.id,
            event_type: 'reminder_2h',
            title: `2h Reminder for ${appt.service_name}`
          }
        });
      }
    }

  } catch (err) {
    console.warn('[REMINDERS-DAEMON] Scan error:', err.message);
  }
}

let daemonTimer = null;

function startReminderDaemon(intervalMs = 300000) { // Every 5 minutes
  if (daemonTimer) clearInterval(daemonTimer);
  console.log('🔔 [REMINDERS-DAEMON] Background automated reminders service active.');
  runReminderJob();
  daemonTimer = setInterval(runReminderJob, intervalMs);
}

function stopReminderDaemon() {
  if (daemonTimer) clearInterval(daemonTimer);
}

module.exports = {
  startReminderDaemon,
  stopReminderDaemon,
  runReminderJob
};
