const pool = require('../models/db');
const { sendWhatsAppMessage } = require('../services/whatsappService');

/**
 * Get Audience Segments & Metrics
 */
exports.getAudienceSegments = async (req, res) => {
  try {
    // 1. Inactive customers (no booking in 60 days or never)
    const [inactiveRows] = await pool.promise().query(`
      SELECT COUNT(DISTINCT sb.customer_phone) as count
      FROM service_bookings sb
      WHERE sb.customer_phone IS NOT NULL AND sb.customer_phone != ''
      GROUP BY sb.customer_phone
      HAVING MAX(sb.appointment_date) < DATE_SUB(CURDATE(), INTERVAL 60 DAY)
    `);

    // 2. Frequent visitors (3+ bookings)
    const [frequentRows] = await pool.promise().query(`
      SELECT COUNT(DISTINCT sb.customer_phone) as count
      FROM service_bookings sb
      WHERE sb.status = 'completed' OR sb.booking_status = 'completed'
      GROUP BY sb.customer_phone
      HAVING COUNT(*) >= 3
    `);

    // 3. High value customers (> 1000 ETB total spend)
    const [highValueRows] = await pool.promise().query(`
      SELECT COUNT(DISTINCT o.customer_id) as count
      FROM pos_orders o
      WHERE o.payment_status = 'paid'
      GROUP BY o.customer_id
      HAVING SUM(o.total_amount) >= 1000
    `);

    // 4. Total customer base (distinct active customer contacts)
    const [totalCustomers] = await pool.promise().query(`
      SELECT COUNT(DISTINCT customer_phone) as count
      FROM service_bookings
      WHERE customer_phone IS NOT NULL AND customer_phone != ''
    `);

    res.json({
      success: true,
      segments: {
        inactive_60d: inactiveRows[0]?.count || 0,
        frequent_visitors: frequentRows.length || 0,
        high_value: highValueRows.length || 0,
        total_customers: totalCustomers[0]?.count || 0
      }
    });
  } catch (err) {
    console.error('[MARKETING] Error fetching audience segments:', err);
    res.status(500).json({ success: false, message: 'Failed to calculate audience segments.' });
  }
};

/**
 * List Marketing Campaigns
 */
exports.getCampaigns = async (req, res) => {
  try {
    const [campaigns] = await pool.promise().query(`
      SELECT mc.*, COALESCE(e.fname, u.user_name) as creator_fname, e.lname as creator_lname
      FROM marketing_campaigns mc
      LEFT JOIN users u ON mc.created_by = u.user_id
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      ORDER BY mc.created_at DESC
    `);

    res.json({ success: true, campaigns });
  } catch (err) {
    console.error('[MARKETING] Error fetching campaigns:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve campaigns.' });
  }
};

/**
 * Create and save a new Marketing Campaign
 */
exports.createCampaign = async (req, res) => {
  try {
    const {
      title,
      campaign_type = 'inactive_customers',
      channel = 'whatsapp',
      criteria_days_inactive = 60,
      promo_code = '',
      discount_percentage = 15,
      message_template
    } = req.body;

    if (!title || !message_template) {
      return res.status(400).json({ success: false, message: 'Title and message template are required.' });
    }

    const createdBy = req.user?.user_id || 1;

    // Calculate initial target count
    let targetCount = 0;
    if (campaign_type === 'inactive_customers') {
      const [rows] = await pool.promise().query(`
        SELECT COUNT(DISTINCT u.user_id) as count FROM users u
        WHERE u.role_id = 3 AND (
          u.user_id NOT IN (SELECT user_id FROM service_bookings)
          OR u.user_id IN (
            SELECT user_id FROM service_bookings 
            GROUP BY user_id 
            HAVING MAX(appointment_date) < DATE_SUB(CURDATE(), INTERVAL ? DAY)
          )
        )
      `, [criteria_days_inactive]);
      targetCount = rows[0]?.count || 0;
    } else {
      const [rows] = await pool.promise().query(`SELECT COUNT(*) as count FROM users WHERE role_id = 3`);
      targetCount = rows[0]?.count || 0;
    }

    const [result] = await pool.promise().query(`
      INSERT INTO marketing_campaigns
      (title, campaign_type, channel, criteria_days_inactive, promo_code, discount_percentage, message_template, target_count, status, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)
    `, [title, campaign_type, channel, criteria_days_inactive, promo_code, discount_percentage, message_template, targetCount, createdBy]);

    res.status(201).json({
      success: true,
      message: 'Campaign created successfully',
      campaign_id: result.insertId,
      target_count: targetCount
    });
  } catch (err) {
    console.error('[MARKETING] Error creating campaign:', err);
    res.status(500).json({ success: false, message: 'Failed to create campaign.' });
  }
};

/**
 * Execute & Dispatch Campaign to Target Audience
 */
exports.executeCampaign = async (req, res) => {
  try {
    const campaignId = req.params.id;

    const [campRows] = await pool.promise().query(
      `SELECT * FROM marketing_campaigns WHERE id = ?`,
      [campaignId]
    );

    if (campRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    const campaign = campRows[0];

    // Mark as running
    await pool.promise().query(
      `UPDATE marketing_campaigns SET status = 'running' WHERE id = ?`,
      [campaignId]
    );

    // Retrieve audience from actual salon customer bookings
    let audience = [];
    if (campaign.campaign_type === 'inactive_customers') {
      const [rows] = await pool.promise().query(`
        SELECT 
          sb.customer_id as user_id,
          COALESCE(sb.customer_name, 'Valued Guest') as customer_name,
          sb.customer_phone as phone,
          sb.customer_email as email
        FROM service_bookings sb
        WHERE sb.customer_phone IS NOT NULL AND sb.customer_phone != ''
        GROUP BY sb.customer_phone, sb.customer_id, sb.customer_name, sb.customer_email
        HAVING MAX(sb.appointment_date) < DATE_SUB(CURDATE(), INTERVAL ? DAY)
        LIMIT 100
      `, [campaign.criteria_days_inactive || 60]);
      audience = rows;
    } else {
      const [rows] = await pool.promise().query(`
        SELECT DISTINCT
          sb.customer_id as user_id,
          COALESCE(sb.customer_name, 'Valued Guest') as customer_name,
          sb.customer_phone as phone,
          sb.customer_email as email
        FROM service_bookings sb
        WHERE sb.customer_phone IS NOT NULL AND sb.customer_phone != ''
        LIMIT 100
      `);
      audience = rows;
    }

    let dispatchedCount = 0;

    // Asynchronously dispatch messages
    for (const cust of audience) {
      const personalizedMsg = campaign.message_template
        .replace(/{customer_name}/g, cust.customer_name || 'Valued Guest')
        .replace(/{promo_code}/g, campaign.promo_code || 'WELCOME15')
        .replace(/{discount}/g, `${campaign.discount_percentage}%`);

      await sendWhatsAppMessage({
        to: cust.phone,
        message: personalizedMsg,
        metadata: {
          recipient_type: 'customer',
          recipient_id: cust.user_id,
          event_type: 'promotional',
          title: `Campaign: ${campaign.title}`
        }
      });
      dispatchedCount++;
    }

    // Mark as completed
    await pool.promise().query(
      `UPDATE marketing_campaigns SET status = 'completed', sent_count = ?, target_count = ? WHERE id = ?`,
      [dispatchedCount, audience.length, campaignId]
    );

    res.json({
      success: true,
      message: `Campaign executed successfully. Sent ${dispatchedCount} messages.`,
      dispatched: dispatchedCount
    });

  } catch (err) {
    console.error('[MARKETING] Campaign execution failed:', err);
    res.status(500).json({ success: false, message: 'Campaign execution failed: ' + err.message });
  }
};
