const pool = require('../models/db');
const { sendWhatsAppMessage } = require('../services/whatsappService');

/**
 * Generate unique Invoice Number
 */
function generateInvoiceNumber(branchId = 1) {
  const timestamp = Date.now().toString().slice(-6);
  const rand = Math.floor(100 + Math.random() * 900);
  return `INV-B${branchId}-${timestamp}-${rand}`;
}

/**
 * Create a new POS Checkout Order
 */
exports.createOrder = async (req, res) => {
  const connection = await pool.promise().getConnection();
  try {
    await connection.beginTransaction();

    const cashierId = req.user?.user_id || 1;
    const {
      branch_id = 1,
      customer_id = null,
      customer_name = 'Walk-in Customer',
      customer_phone = '',
      items = [],
      discount_type = 'fixed',
      discount_amount = 0,
      tax_rate = 0,
      payment_method = 'cash',
      amount_paid = 0,
      notes = ''
    } = req.body;

    if (!items || items.length === 0) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Order must contain at least one item.' });
    }

    // 1. Calculate totals
    let calculatedSubtotal = 0;
    const validatedItems = items.map(item => {
      const qty = parseFloat(item.quantity) || 1;
      const price = parseFloat(item.unit_price) || 0;
      const disc = parseFloat(item.discount) || 0;
      const lineSubtotal = Math.max(0, (qty * price) - disc);
      calculatedSubtotal += lineSubtotal;

      return {
        item_type: item.item_type || 'service',
        item_id: parseInt(item.item_id, 10),
        item_name: item.item_name || 'Service Item',
        stylist_id: item.stylist_id ? parseInt(item.stylist_id, 10) : null,
        quantity: qty,
        unit_price: price,
        discount: disc,
        subtotal: lineSubtotal
      };
    });

    const parsedDiscount = parseFloat(discount_amount) || 0;
    const discountVal = discount_type === 'percentage'
      ? (calculatedSubtotal * (parsedDiscount / 100))
      : parsedDiscount;

    const afterDiscount = Math.max(0, calculatedSubtotal - discountVal);
    const parsedTaxRate = parseFloat(tax_rate) || 0;
    const taxAmount = afterDiscount * (parsedTaxRate / 100);
    const totalAmount = afterDiscount + taxAmount;
    const paid = parseFloat(amount_paid) >= totalAmount ? parseFloat(amount_paid) : totalAmount;
    const changeDue = Math.max(0, paid - totalAmount);

    const invoiceNumber = generateInvoiceNumber(branch_id);

    // 2. Insert into pos_orders
    const [orderResult] = await connection.query(
      `INSERT INTO pos_orders
       (invoice_number, branch_id, customer_id, customer_name, customer_phone, cashier_id,
        subtotal, discount_type, discount_amount, tax_rate, tax_amount, total_amount,
        payment_method, payment_status, amount_paid, change_due, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?)`,
      [
        invoiceNumber, branch_id, customer_id, customer_name, customer_phone, cashierId,
        calculatedSubtotal, discount_type, discountVal, parsedTaxRate, taxAmount, totalAmount,
        payment_method, paid, changeDue, notes
      ]
    );

    const orderId = orderResult.insertId;

    // 3. Insert line items & update inventory / commissions
    for (const item of validatedItems) {
      await connection.query(
        `INSERT INTO pos_order_items
         (order_id, item_type, item_id, item_name, stylist_id, quantity, unit_price, discount, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId, item.item_type, item.item_id, item.item_name, item.stylist_id,
          item.quantity, item.unit_price, item.discount, item.subtotal
        ]
      );

      // If item is retail product, deduct stock from branch_inventory
      if (item.item_type === 'product') {
        const [invRows] = await connection.query(
          `SELECT quantity FROM branch_inventory WHERE branch_id = ? AND item_id = ?`,
          [branch_id, item.item_id]
        );

        if (invRows.length > 0) {
          const currentQty = parseFloat(invRows[0].quantity) || 0;
          const newQty = Math.max(0, currentQty - item.quantity);
          await connection.query(
            `UPDATE branch_inventory SET quantity = ?, updated_at = NOW() WHERE branch_id = ? AND item_id = ?`,
            [newQty, branch_id, item.item_id]
          );

          // Log transaction
          await connection.query(
            `INSERT INTO inventory_transactions
             (branch_id, item_id, transaction_type, quantity, unit_price, total_amount, notes, created_by)
             VALUES (?, ?, 'sale', ?, ?, ?, ?, ?)`,
            [branch_id, item.item_id, item.quantity, item.unit_price, item.subtotal, `POS Sale ${invoiceNumber}`, cashierId]
          );
        }
      }
    }

    // 4. Record payment in core payments table
    await connection.query(
      `INSERT INTO payments
       (booking_id, amount, payment_method, status, transaction_reference, notes)
       VALUES (NULL, ?, ?, 'completed', ?, ?)`,
      [totalAmount, payment_method, invoiceNumber, `POS Checkout - ${customer_name}`]
    );

    await connection.commit();

    // 5. Send Digital Receipt via WhatsApp if phone number is provided (async background)
    if (customer_phone && customer_phone.trim().length >= 9) {
      const receiptMessage = `💈 *BARBERSHOP PRO - RECEIPT*\n` +
        `━━━━━━━━━━━━━━━━━━━━\n` +
        `Invoice: *${invoiceNumber}*\n` +
        `Customer: ${customer_name}\n` +
        `Total: *${totalAmount.toFixed(2)} ETB*\n` +
        `Payment: ${payment_method.toUpperCase()} (PAID)\n` +
        `Items:\n` +
        validatedItems.map(i => `• ${i.item_name} x${i.quantity} = ${i.subtotal.toFixed(2)} ETB`).join('\n') +
        `\n━━━━━━━━━━━━━━━━━━━━\n` +
        `Thank you for visiting! Look sharp & stay confident.`;

      sendWhatsAppMessage({
        to: customer_phone,
        message: receiptMessage,
        metadata: {
          recipient_type: 'customer',
          recipient_id: customer_id,
          event_type: 'receipt',
          title: `Receipt for ${invoiceNumber}`
        }
      }).catch(e => console.warn('[POS] Receipt send error:', e.message));
    }

    res.status(201).json({
      success: true,
      message: 'POS Transaction completed successfully',
      order: {
        order_id: orderId,
        invoice_number: invoiceNumber,
        branch_id,
        customer_name,
        customer_phone,
        subtotal: calculatedSubtotal,
        discount: discountVal,
        tax: taxAmount,
        total_amount: totalAmount,
        amount_paid: paid,
        change_due: changeDue,
        payment_method,
        created_at: new Date()
      }
    });

  } catch (err) {
    await connection.rollback();
    console.error('[POS] Transaction creation failed:', err);
    res.status(500).json({ success: false, message: 'Failed to process POS transaction: ' + err.message });
  } finally {
    connection.release();
  }
};

/**
 * Get POS Orders list with branch filtering
 */
exports.getOrders = async (req, res) => {
  try {
    const { branch_id, search, start_date, end_date, limit = 50, page = 1 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    let whereClauses = [];
    let params = [];

    if (branch_id && branch_id !== 'all') {
      whereClauses.push('o.branch_id = ?');
      params.push(branch_id);
    }

    if (search) {
      whereClauses.push('(o.invoice_number LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (start_date) {
      whereClauses.push('DATE(o.created_at) >= ?');
      params.push(start_date);
    }

    if (end_date) {
      whereClauses.push('DATE(o.created_at) <= ?');
      params.push(end_date);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const [orders] = await pool.promise().query(
      `SELECT o.*, b.branch_name, COALESCE(e.fname, u.user_name) as cashier_fname, e.lname as cashier_lname
       FROM pos_orders o
       LEFT JOIN branches b ON o.branch_id = b.id
       LEFT JOIN users u ON o.cashier_id = u.user_id
       LEFT JOIN employees e ON u.employee_id = e.employee_id
       ${whereSql}
       ORDER BY o.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit, 10), offset]
    );

    const [countRows] = await pool.promise().query(
      `SELECT COUNT(*) as total FROM pos_orders o ${whereSql}`,
      params
    );

    res.json({
      success: true,
      orders,
      total: countRows[0]?.total || 0,
      page: parseInt(page, 10),
      totalPages: Math.ceil((countRows[0]?.total || 0) / parseInt(limit, 10))
    });
  } catch (err) {
    console.error('[POS] Error fetching orders:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve POS orders.' });
  }
};

/**
 * Get Order Details with items
 */
exports.getOrderDetails = async (req, res) => {
  try {
    const orderId = req.params.id;

    const [orderRows] = await pool.promise().query(
      `SELECT o.*, b.branch_name, b.address as branch_address, b.phone as branch_phone,
              COALESCE(e.fname, u.user_name) as cashier_fname, e.lname as cashier_lname
       FROM pos_orders o
       LEFT JOIN branches b ON o.branch_id = b.id
       LEFT JOIN users u ON o.cashier_id = u.user_id
       LEFT JOIN employees e ON u.employee_id = e.employee_id
       WHERE o.id = ? OR o.invoice_number = ?`,
      [orderId, orderId]
    );

    if (orderRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const order = orderRows[0];
    const [items] = await pool.promise().query(
      `SELECT poi.*, COALESCE(e.fname, e.name) as stylist_fname, e.lname as stylist_lname
       FROM pos_order_items poi
       LEFT JOIN employees e ON poi.stylist_id = e.employee_id
       WHERE poi.order_id = ?`,
      [order.id]
    );

    res.json({
      success: true,
      order,
      items
    });
  } catch (err) {
    console.error('[POS] Error fetching order details:', err);
    res.status(500).json({ success: false, message: 'Failed to load order details.' });
  }
};

/**
 * Get Daily Sales Summary
 */
exports.getDailySalesSummary = async (req, res) => {
  try {
    const { branch_id, date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    let whereClause = 'DATE(o.created_at) = ?';
    let params = [targetDate];

    if (branch_id && branch_id !== 'all') {
      whereClause += ' AND o.branch_id = ?';
      params.push(branch_id);
    }

    const [summary] = await pool.promise().query(
      `SELECT 
         COUNT(*) as total_orders,
         COALESCE(SUM(o.total_amount), 0) as total_revenue,
         COALESCE(SUM(CASE WHEN o.payment_method = 'cash' THEN o.total_amount ELSE 0 END), 0) as cash_total,
         COALESCE(SUM(CASE WHEN o.payment_method = 'card' THEN o.total_amount ELSE 0 END), 0) as card_total,
         COALESCE(SUM(CASE WHEN o.payment_method IN ('bank_transfer', 'telebirr', 'cbe_birr') THEN o.total_amount ELSE 0 END), 0) as digital_total
       FROM pos_orders o
       WHERE ${whereClause}`,
      params
    );

    res.json({
      success: true,
      date: targetDate,
      summary: summary[0] || { total_orders: 0, total_revenue: 0, cash_total: 0, card_total: 0, digital_total: 0 }
    });
  } catch (err) {
    console.error('[POS] Error getting sales summary:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve sales summary.' });
  }
};
