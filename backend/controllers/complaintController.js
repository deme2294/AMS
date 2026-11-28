const db = require('../models/db');
const { sendEmail } = require('../services/emailService');

/**
 * Generate a distinct human-readable Reference Number (e.g. CMP-2026-8492)
 */
const generateReferenceNumber = () => {
  const year = new Date().getFullYear();
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `CMP-${year}-${randomSuffix}`;
};

/**
 * Public: Get all active complaint categories/types
 */
const getPublicCategories = async (req, res) => {
  try {
    const [categories] = await db.promise().query(
      `SELECT category_id, category_name, category_code, description, icon 
       FROM complaint_categories 
       WHERE status = 'active' 
       ORDER BY category_id ASC`
    );
    return res.status(200).json({
      success: true,
      data: categories || []
    });
  } catch (error) {
    console.error('Error fetching public complaint categories:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch complaint categories',
      error: error.message
    });
  }
};

/**
 * Public: Submit a complaint (from customers, guests, or public users)
 */
const submitPublicComplaint = async (req, res) => {
  try {
    const {
      name,
      email,
      phone_number,
      title,
      description,
      complaint_type,
      category_id,
      service_id,
      priority,
      preferred_resolution
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide your name.' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a complaint subject or title.' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide complaint details/description.' });
    }

    const referenceNumber = generateReferenceNumber();
    const typeVal = complaint_type || 'services';
    const priorityVal = priority || 'Medium';
    const catId = category_id ? parseInt(category_id, 10) : null;
    const svcId = service_id ? parseInt(service_id, 10) : null;
    const userId = req.user ? req.user.user_id : null;

    const [result] = await db.promise().query(
      `INSERT INTO complaints (
        reference_number,
        user_id,
        name,
        email,
        phone_number,
        title,
        description,
        complaint_type,
        category_id,
        service_id,
        priority,
        preferred_resolution,
        status,
        is_public,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 1, NOW())`,
      [
        referenceNumber,
        userId,
        name.trim(),
        email.trim(),
        phone_number ? phone_number.trim() : null,
        title.trim(),
        description.trim(),
        typeVal,
        catId,
        svcId,
        priorityVal,
        preferred_resolution ? preferred_resolution.trim() : null
      ]
    );

    // Record initial history
    try {
      await db.promise().query(
        `INSERT INTO complaint_history (complaint_id, changed_by, old_status, new_status, change_notes, created_at)
         VALUES (?, ?, NULL, 'Pending', 'Complaint submitted via Public Portal', NOW())`,
        [result.insertId, userId]
      );
    } catch (hErr) {
      console.warn('Complaint history note:', hErr.message);
    }

    // Try sending automated confirmation email to customer (non-blocking)
    try {
      if (email && email.includes('@')) {
        await sendEmail({
          to: email.trim(),
          fromName: 'Salon & Barber Customer Care',
          subject: `Complaint Received [${referenceNumber}]: ${title.trim()}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
              <h2 style="color: #4338ca; margin-top: 0;">We have received your complaint</h2>
              <p style="color: #334155; font-size: 15px;">Dear <strong>${name}</strong>,</p>
              <p style="color: #475569; line-height: 1.6;">
                Thank you for bringing your feedback to our attention. Our management team is currently reviewing your issue regarding <strong>"${title}"</strong>.
              </p>
              <div style="background: #f8fafc; border-left: 4px solid #4338ca; padding: 16px; margin: 20px 0; border-radius: 6px;">
                <p style="margin: 0 0 6px; font-size: 13px; color: #64748b; font-weight: bold; text-transform: uppercase;">Tracking Reference Number</p>
                <p style="margin: 0; font-size: 22px; font-weight: bold; color: #0f172a; font-family: monospace;">${referenceNumber}</p>
              </div>
              <p style="color: #64748b; font-size: 13px;">
                You can check the status of your resolution anytime on our portal using your Reference Number.
              </p>
              <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">BMS Customer Care & Service Quality Team</p>
            </div>
          `
        });
      }
    } catch (mailErr) {
      console.warn('Email confirmation note (non-critical):', mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: 'Your complaint has been submitted successfully. Our management team will review it shortly.',
      reference_number: referenceNumber,
      complaint_id: result.insertId
    });
  } catch (error) {
    console.error('Error submitting public complaint:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit complaint. Please try again.',
      error: error.message
    });
  }
};

/**
 * Public: Track Complaint Status by Reference Number and Email
 */
const trackComplaint = async (req, res) => {
  try {
    const referenceNumber = req.query.reference_number || req.body.reference_number;
    const email = req.query.email || req.body.email;

    if (!referenceNumber) {
      return res.status(400).json({ success: false, message: 'Please provide a Reference Number' });
    }

    let query = `
      SELECT 
        c.complaint_id,
        c.reference_number,
        c.title,
        c.description,
        c.complaint_type,
        c.status,
        c.priority,
        c.preferred_resolution,
        c.admin_response,
        c.response_date,
        c.created_at,
        c.updated_at,
        cat.category_name,
        cat.icon as category_icon,
        s.service_name
      FROM complaints c
      LEFT JOIN complaint_categories cat ON c.category_id = cat.category_id
      LEFT JOIN services s ON c.service_id = s.id
      WHERE (c.reference_number = ? OR c.tracking_number = ?)
    `;
    const params = [referenceNumber.trim(), referenceNumber.trim()];

    if (email && email.trim()) {
      query += ` AND LOWER(c.email) = LOWER(?)`;
      params.push(email.trim());
    }

    query += ` LIMIT 1`;

    const [rows] = await db.promise().query(query, params);

    if (!rows || rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No complaint found matching the provided reference details.'
      });
    }

    return res.status(200).json({
      success: true,
      data: rows[0]
    });
  } catch (error) {
    console.error('Error tracking complaint:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve complaint status',
      error: error.message
    });
  }
};

/**
 * Admin / Manager: Get all complaints with advanced filters and pagination
 */
const getAllComplaints = async (req, res) => {
  try {
    const { status, priority, complaint_type, category_id, search } = req.query;

    let query = `
      SELECT 
        c.*,
        cat.category_name,
        cat.icon as category_icon,
        s.service_name,
        u.user_name as assigned_to_name
      FROM complaints c
      LEFT JOIN complaint_categories cat ON c.category_id = cat.category_id
      LEFT JOIN services s ON c.service_id = s.id
      LEFT JOIN users u ON c.assigned_to_user_id = u.user_id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') {
      query += ` AND c.status = ?`;
      params.push(status);
    }
    if (priority && priority !== 'all') {
      query += ` AND c.priority = ?`;
      params.push(priority);
    }
    if (complaint_type && complaint_type !== 'all') {
      query += ` AND c.complaint_type = ?`;
      params.push(complaint_type);
    }
    if (category_id && category_id !== 'all') {
      query += ` AND c.category_id = ?`;
      params.push(category_id);
    }
    if (search && search.trim()) {
      const searchWild = `%${search.trim()}%`;
      query += ` AND (c.title LIKE ? OR c.description LIKE ? OR c.reference_number LIKE ? OR c.name LIKE ? OR c.email LIKE ?)`;
      params.push(searchWild, searchWild, searchWild, searchWild, searchWild);
    }

    query += ` ORDER BY c.created_at DESC`;

    const [rows] = await db.promise().query(query, params);

    return res.status(200).json({
      success: true,
      data: rows || []
    });
  } catch (error) {
    console.error('Error fetching all complaints:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch complaints',
      error: error.message
    });
  }
};

/**
 * Admin / Manager: Get single complaint details with comments and history
 */
const getComplaintById = async (req, res) => {
  try {
    const { id } = req.params;

    const [complaints] = await db.promise().query(
      `SELECT 
        c.*,
        cat.category_name,
        s.service_name,
        s.price as service_price,
        u.user_name as assigned_to_name,
        resp_user.user_name as responded_by_name
      FROM complaints c
      LEFT JOIN complaint_categories cat ON c.category_id = cat.category_id
      LEFT JOIN services s ON c.service_id = s.id
      LEFT JOIN users u ON c.assigned_to_user_id = u.user_id
      LEFT JOIN users resp_user ON c.responded_by = resp_user.user_id
      WHERE c.complaint_id = ?`,
      [id]
    );

    if (!complaints || complaints.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const complaint = complaints[0];

    // Fetch comments
    const [comments] = await db.promise().query(
      `SELECT cc.*, u.user_name 
       FROM complaint_comments cc
       LEFT JOIN users u ON cc.user_id = u.user_id
       WHERE cc.complaint_id = ?
       ORDER BY cc.created_at ASC`,
      [id]
    );

    // Fetch history
    const [history] = await db.promise().query(
      `SELECT ch.*, u.user_name as changed_by_name
       FROM complaint_history ch
       LEFT JOIN users u ON ch.changed_by = u.user_id
       WHERE ch.complaint_id = ?
       ORDER BY ch.created_at DESC`,
      [id]
    );

    complaint.comments = comments || [];
    complaint.history = history || [];

    return res.status(200).json({
      success: true,
      data: complaint
    });
  } catch (error) {
    console.error('Error fetching complaint by id:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch complaint details',
      error: error.message
    });
  }
};

/**
 * Admin / Manager: Update complaint status, priority, or assignee
 */
const updateComplaintStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, priority, assigned_to_user_id, resolution_notes } = req.body;

    const [current] = await db.promise().query(
      'SELECT status, priority, assigned_to_user_id FROM complaints WHERE complaint_id = ?',
      [id]
    );

    if (!current || current.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const oldStatus = current[0].status;
    const newStatus = status || oldStatus;
    const newPriority = priority || current[0].priority;
    const newAssignee = assigned_to_user_id !== undefined ? assigned_to_user_id : current[0].assigned_to_user_id;

    await db.promise().query(
      `UPDATE complaints 
       SET status = ?, priority = ?, assigned_to_user_id = ?, resolution_notes = COALESCE(?, resolution_notes), updated_at = NOW()
       WHERE complaint_id = ?`,
      [newStatus, newPriority, newAssignee, resolution_notes || null, id]
    );

    // Record in history if status changed
    if (oldStatus !== newStatus) {
      await db.promise().query(
        `INSERT INTO complaint_history (complaint_id, changed_by, old_status, new_status, change_notes, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [id, req.user?.user_id || null, oldStatus, newStatus, resolution_notes || 'Status updated by administrator']
      );
    }

    return res.status(200).json({
      success: true,
      message: `Complaint #${id} updated successfully.`
    });
  } catch (error) {
    console.error('Error updating complaint status:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update complaint',
      error: error.message
    });
  }
};

/**
 * Admin / Manager: Respond directly to customer's complaint
 */
const respondToComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_response, status = 'Resolved', send_email = true } = req.body;

    if (!admin_response || !admin_response.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a response message' });
    }

    const [complaints] = await db.promise().query(
      'SELECT * FROM complaints WHERE complaint_id = ?',
      [id]
    );

    if (!complaints || complaints.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const complaint = complaints[0];
    const responderId = req.user ? req.user.user_id : null;

    // Update complaint record
    await db.promise().query(
      `UPDATE complaints 
       SET admin_response = ?, response_date = NOW(), responded_by = ?, status = ?, updated_at = NOW()
       WHERE complaint_id = ?`,
      [admin_response.trim(), responderId, status, id]
    );

    // Record comment
    if (responderId) {
      try {
        await db.promise().query(
          `INSERT INTO complaint_comments (complaint_id, user_id, comment_text, is_internal, created_at)
           VALUES (?, ?, ?, 0, NOW())`,
          [id, responderId, admin_response.trim()]
        );
      } catch (cErr) {
        console.warn('Comment record note:', cErr.message);
      }
    }

    // Record history
    try {
      await db.promise().query(
        `INSERT INTO complaint_history (complaint_id, changed_by, old_status, new_status, change_notes, created_at)
         VALUES (?, ?, ?, ?, 'Admin provided resolution response', NOW())`,
        [id, responderId, complaint.status, status]
      );
    } catch (hErr) {
      console.warn('History record note:', hErr.message);
    }

    // Send email to customer if requested
    if (send_email && complaint.email && complaint.email.includes('@')) {
      try {
        await sendEmail({
          to: complaint.email,
          fromName: 'Salon & Barber Management',
          subject: `Resolution Update: Complaint #${complaint.reference_number || id}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
              <h2 style="color: #10b981; margin-top: 0;">Response to your Complaint</h2>
              <p style="color: #334155; font-size: 15px;">Dear <strong>${complaint.name || 'Customer'}</strong>,</p>
              <p style="color: #475569; line-height: 1.6;">
                Our management team has reviewed your complaint regarding <strong>"${complaint.title}"</strong> (Ref: <code>${complaint.reference_number || id}</code>).
              </p>
              <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 16px; margin: 20px 0; border-radius: 6px;">
                <p style="margin: 0 0 6px; font-size: 13px; color: #166534; font-weight: bold; text-transform: uppercase;">Official Resolution Response</p>
                <p style="margin: 0; font-size: 14px; color: #1e293b; line-height: 1.6; white-space: pre-line;">${admin_response.trim()}</p>
              </div>
              <p style="color: #475569; font-size: 13px;">
                Current Status: <span style="background: #e0e7ff; color: #3730a3; padding: 3px 8px; border-radius: 4px; font-weight: bold;">${status}</span>
              </p>
              <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">Thank you for helping us improve our salon services.</p>
            </div>
          `
        });
      } catch (mailErr) {
        console.warn('Customer response email note:', mailErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: `Response submitted successfully and complaint marked as "${status}".`
    });
  } catch (error) {
    console.error('Error responding to complaint:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit response',
      error: error.message
    });
  }
};

/**
 * Admin: Add internal comment
 */
const addComplaintComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { message, is_internal = 1 } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Comment message is required' });
    }

    const userId = req.user ? req.user.user_id : null;

    const [result] = await db.promise().query(
      `INSERT INTO complaint_comments (complaint_id, user_id, comment_text, is_internal, created_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [id, userId, message.trim(), is_internal ? 1 : 0]
    );

    return res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      comment_id: result.insertId
    });
  } catch (error) {
    console.error('Error adding complaint comment:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to add comment',
      error: error.message
    });
  }
};

/**
 * Admin: Get Complaint Statistics & Counter Summary
 */
const getComplaintStats = async (req, res) => {
  try {
    const [rows] = await db.promise().query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) as resolved,
        SUM(CASE WHEN status = 'Closed' THEN 1 ELSE 0 END) as closed,
        SUM(CASE WHEN priority = 'High' OR priority = 'Critical' THEN 1 ELSE 0 END) as highPriority,
        SUM(CASE WHEN priority = 'Medium' THEN 1 ELSE 0 END) as mediumPriority,
        SUM(CASE WHEN priority = 'Low' THEN 1 ELSE 0 END) as lowPriority
      FROM complaints
    `);

    const stats = rows[0] || {};
    return res.status(200).json({
      success: true,
      data: {
        total: Number(stats.total) || 0,
        pending: Number(stats.pending) || 0,
        in_progress: Number(stats.in_progress) || 0,
        resolved: Number(stats.resolved) || 0,
        closed: Number(stats.closed) || 0,
        highPriority: Number(stats.highPriority) || 0,
        mediumPriority: Number(stats.mediumPriority) || 0,
        lowPriority: Number(stats.lowPriority) || 0
      }
    });
  } catch (error) {
    console.error('Error fetching complaint stats:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch complaint statistics',
      error: error.message
    });
  }
};

/**
 * Admin: Get Complaint Analytics breakdown
 */
const getComplaintAnalytics = async (req, res) => {
  try {
    // Status breakdown
    const [statusRows] = await db.promise().query(`
      SELECT status, COUNT(*) as count 
      FROM complaints 
      GROUP BY status
    `);

    // Priority breakdown
    const [priorityRows] = await db.promise().query(`
      SELECT priority, COUNT(*) as count 
      FROM complaints 
      GROUP BY priority
    `);

    // Type breakdown
    const [typeRows] = await db.promise().query(`
      SELECT complaint_type, COUNT(*) as count 
      FROM complaints 
      GROUP BY complaint_type
    `);

    // Category breakdown
    const [catRows] = await db.promise().query(`
      SELECT 
        COALESCE(cat.category_name, 'Uncategorized') as name, 
        COUNT(c.complaint_id) as count 
      FROM complaints c
      LEFT JOIN complaint_categories cat ON c.category_id = cat.category_id
      GROUP BY cat.category_name
    `);

    // Recent complaints
    const [recentRows] = await db.promise().query(`
      SELECT complaint_id, reference_number, title, name, status, priority, created_at 
      FROM complaints 
      ORDER BY created_at DESC 
      LIMIT 6
    `);

    return res.status(200).json({
      success: true,
      data: {
        statusDistribution: statusRows || [],
        statusBreakdown: statusRows || [],
        priorityDistribution: priorityRows || [],
        priorityBreakdown: priorityRows || [],
        typeDistribution: typeRows || [],
        categoryBreakdown: catRows || [],
        recentComplaints: recentRows || []
      }
    });
  } catch (error) {
    console.error('Error fetching complaint analytics:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch complaint analytics',
      error: error.message
    });
  }
};

/**
 * Admin: Delete a complaint
 */
const deleteComplaint = async (req, res) => {
  try {
    const { id } = req.params;

    // Clean up dependent comments and history
    await db.promise().query('DELETE FROM complaint_comments WHERE complaint_id = ?', [id]);
    await db.promise().query('DELETE FROM complaint_history WHERE complaint_id = ?', [id]);
    await db.promise().query('DELETE FROM complaints WHERE complaint_id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: `Complaint #${id} deleted successfully.`
    });
  } catch (error) {
    console.error('Error deleting complaint:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete complaint',
      error: error.message
    });
  }
};

module.exports = {
  getPublicCategories,
  submitPublicComplaint,
  trackComplaint,
  getAllComplaints,
  getComplaintById,
  updateComplaintStatus,
  respondToComplaint,
  addComplaintComment,
  getComplaintStats,
  getComplaintAnalytics,
  deleteComplaint
};
