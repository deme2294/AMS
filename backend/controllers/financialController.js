const db = require('../models/db');

/**
 * Enterprise Financial Controller
 * Handles Multi-Tender Payments, Barber Commissions, and Branch P&L Metrics
 */

// 1. Record a payment
exports.recordPayment = async (req, res) => {
  try {
    const {
      booking_id,
      branch_id = 1,
      customer_id,
      amount_paid,
      payment_method = 'cash',
      payment_status = 'completed',
      transaction_reference,
      notes
    } = req.body;
    const userId = req.user?.user_id || null;

    if (!amount_paid || isNaN(amount_paid) || amount_paid <= 0) {
      return res.status(400).json({ success: false, message: 'Valid positive amount_paid is required' });
    }

    const [result] = await db.promise().query(
      `INSERT INTO payments 
       (booking_id, branch_id, customer_id, amount_paid, payment_method, payment_status, transaction_reference, notes, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [booking_id || null, branch_id, customer_id || null, amount_paid, payment_method, payment_status, transaction_reference || null, notes || null, userId]
    );

    // If tied to booking, mark booking payment status if column exists
    if (booking_id) {
      await db.promise().query(
        `UPDATE service_bookings SET updated_at = NOW() WHERE id = ?`,
        [booking_id]
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Payment recorded successfully',
      data: {
        payment_id: result.insertId,
        amount_paid,
        payment_method,
        payment_status
      }
    });
  } catch (error) {
    console.error('Error recording payment:', error);
    return res.status(500).json({ success: false, message: 'Failed to record payment', error: error.message });
  }
};

// 2. Get payments list
exports.getPayments = async (req, res) => {
  try {
    const { branch_id, payment_method, payment_status, date_from, date_to } = req.query;

    let query = `
      SELECT 
        p.*,
        b.branch_name,
        b.branch_code,
        sb.reference_number,
        sb.customer_name as booking_customer_name,
        COALESCE(sb.customer_name, u.user_name, 'Guest Customer') as customer_fname,
        '' as customer_lname,
        COALESCE(rece.fname, rec.user_name, 'Staff') as staff_fname,
        COALESCE(rece.lname, '') as staff_lname
      FROM payments p
      JOIN branches b ON p.branch_id = b.id
      LEFT JOIN service_bookings sb ON p.booking_id = sb.id
      LEFT JOIN users u ON p.customer_id = u.user_id
      LEFT JOIN users rec ON p.recorded_by = rec.user_id
      LEFT JOIN employees rece ON rec.employee_id = rece.employee_id
      WHERE 1=1
    `;
    const params = [];

    if (branch_id && branch_id !== 'all') {
      query += ` AND p.branch_id = ?`;
      params.push(Number(branch_id));
    }

    if (payment_method) {
      query += ` AND p.payment_method = ?`;
      params.push(payment_method);
    }

    if (payment_status) {
      query += ` AND p.payment_status = ?`;
      params.push(payment_status);
    }

    if (date_from) {
      query += ` AND DATE(p.created_at) >= ?`;
      params.push(date_from);
    }

    if (date_to) {
      query += ` AND DATE(p.created_at) <= ?`;
      params.push(date_to);
    }

    query += ` ORDER BY p.created_at DESC LIMIT 100`;

    const [payments] = await db.promise().query(query, params);

    return res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch payments', error: error.message });
  }
};

// 3. Get barber commissions
exports.getCommissions = async (req, res) => {
  try {
    const { barber_id, branch_id, status } = req.query;

    let query = `
      SELECT 
        bc.*,
        b.branch_name,
        e.name as barber_name,
        COALESCE(r.role_name, e.specialization, 'Barber') as position,
        sb.reference_number,
        sb.customer_name
      FROM barber_commissions bc
      JOIN branches b ON bc.branch_id = b.id
      JOIN employees e ON bc.barber_id = e.employee_id
      LEFT JOIN roles r ON e.role_id = r.role_id
      LEFT JOIN service_bookings sb ON bc.booking_id = sb.id
      WHERE 1=1
    `;
    const params = [];

    if (barber_id) {
      query += ` AND bc.barber_id = ?`;
      params.push(barber_id);
    }

    if (branch_id && branch_id !== 'all') {
      query += ` AND bc.branch_id = ?`;
      params.push(Number(branch_id));
    }

    if (status) {
      query += ` AND bc.status = ?`;
      params.push(status);
    }

    query += ` ORDER BY bc.created_at DESC`;

    const [commissions] = await db.promise().query(query, params);

    return res.status(200).json({
      success: true,
      count: commissions.length,
      data: commissions
    });
  } catch (error) {
    console.error('Error fetching commissions:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch commissions', error: error.message });
  }
};

// 4. Update commission status (e.g. approve or mark paid)
exports.updateCommissionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, payout_date } = req.body;

    if (!['pending', 'approved', 'paid'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Valid status required: pending, approved, paid' });
    }

    await db.promise().query(
      `UPDATE barber_commissions SET status = ?, payout_date = COALESCE(?, payout_date) WHERE id = ?`,
      [status, status === 'paid' ? (payout_date || new Date().toISOString().split('T')[0]) : null, id]
    );

    return res.status(200).json({
      success: true,
      message: `Commission status updated to ${status}`
    });
  } catch (error) {
    console.error('Error updating commission:', error);
    return res.status(500).json({ success: false, message: 'Failed to update commission', error: error.message });
  }
};

// 5. Financial Summary / P&L breakdown
exports.getFinancialSummary = async (req, res) => {
  try {
    const { branch_id } = req.query;
    const params = [];
    let branchFilter = '';

    if (branch_id && branch_id !== 'all') {
      branchFilter = ' AND branch_id = ?';
      params.push(Number(branch_id));
    }

    // Total revenue
    const [rev] = await db.promise().query(
      `SELECT 
         COALESCE(SUM(amount_paid), 0) as total_revenue,
         COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN amount_paid ELSE 0 END), 0) as cash_revenue,
         COALESCE(SUM(CASE WHEN payment_method = 'telebirr' THEN amount_paid ELSE 0 END), 0) as telebirr_revenue,
         COALESCE(SUM(CASE WHEN payment_method = 'cbe_birr' THEN amount_paid ELSE 0 END), 0) as cbe_revenue,
         COALESCE(SUM(CASE WHEN payment_method = 'bank_transfer' THEN amount_paid ELSE 0 END), 0) as bank_revenue
       FROM payments WHERE payment_status = 'completed' ${branchFilter}`,
      params
    );

    // Total commissions
    const [com] = await db.promise().query(
      `SELECT 
         COALESCE(SUM(commission_amount), 0) as total_commissions,
         COALESCE(SUM(CASE WHEN status = 'paid' THEN commission_amount ELSE 0 END), 0) as paid_commissions,
         COALESCE(SUM(CASE WHEN status = 'pending' THEN commission_amount ELSE 0 END), 0) as pending_commissions
       FROM barber_commissions WHERE 1=1 ${branchFilter}`,
      params
    );

    const totalRev = parseFloat(rev[0]?.total_revenue || 0);
    const totalCom = parseFloat(com[0]?.total_commissions || 0);
    const netProfit = totalRev - totalCom;

    return res.status(200).json({
      success: true,
      data: {
        total_revenue: totalRev,
        cash_revenue: parseFloat(rev[0]?.cash_revenue || 0),
        telebirr_revenue: parseFloat(rev[0]?.telebirr_revenue || 0),
        cbe_revenue: parseFloat(rev[0]?.cbe_revenue || 0),
        bank_revenue: parseFloat(rev[0]?.bank_revenue || 0),
        total_commissions: totalCom,
        paid_commissions: parseFloat(com[0]?.paid_commissions || 0),
        pending_commissions: parseFloat(com[0]?.pending_commissions || 0),
        net_profit: netProfit
      }
    });
  } catch (error) {
    console.error('Error fetching financial summary:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch financial summary', error: error.message });
  }
};
