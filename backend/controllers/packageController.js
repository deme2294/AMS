const pool = require('../models/db');

/**
 * Public & Admin: List service packages
 */
exports.getPackages = async (req, res) => {
  try {
    const { status = 'active' } = req.query;
    let whereSql = '';
    let params = [];

    if (status && status !== 'all') {
      whereSql = 'WHERE status = ?';
      params.push(status);
    }

    const [packages] = await pool.promise().query(
      `SELECT * FROM service_packages ${whereSql} ORDER BY is_featured DESC, price ASC`,
      params
    );

    res.json({ success: true, packages });
  } catch (err) {
    console.error('[PACKAGES] Error fetching packages:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve packages.' });
  }
};

/**
 * Admin: Create a new service package
 */
exports.createPackage = async (req, res) => {
  try {
    const {
      package_name,
      description,
      price,
      discount_price,
      duration_minutes = 60,
      package_image,
      included_services,
      is_featured = 0,
      status = 'active'
    } = req.body;

    if (!package_name || !price) {
      return res.status(400).json({ success: false, message: 'Package name and price are required.' });
    }

    const package_slug = package_name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w\-]+/g, '');

    const [result] = await pool.promise().query(`
      INSERT INTO service_packages
      (package_name, package_slug, description, price, discount_price, duration_minutes, package_image, included_services, is_featured, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [package_name, package_slug, description, price, discount_price || null, duration_minutes, package_image, JSON.stringify(included_services || []), is_featured ? 1 : 0, status]);

    res.status(201).json({
      success: true,
      message: 'Service package created successfully',
      package_id: result.insertId
    });
  } catch (err) {
    console.error('[PACKAGES] Creation error:', err);
    res.status(500).json({ success: false, message: 'Failed to create package: ' + err.message });
  }
};

/**
 * Admin: Update package
 */
exports.updatePackage = async (req, res) => {
  try {
    const packageId = req.params.id;
    const {
      package_name,
      description,
      price,
      discount_price,
      duration_minutes,
      included_services,
      is_featured,
      status
    } = req.body;

    await pool.promise().query(`
      UPDATE service_packages SET
        package_name = COALESCE(?, package_name),
        description = COALESCE(?, description),
        price = COALESCE(?, price),
        discount_price = ?,
        duration_minutes = COALESCE(?, duration_minutes),
        included_services = COALESCE(?, included_services),
        is_featured = COALESCE(?, is_featured),
        status = COALESCE(?, status)
      WHERE id = ?
    `, [
      package_name,
      description,
      price,
      discount_price || null,
      duration_minutes,
      included_services ? JSON.stringify(included_services) : null,
      is_featured !== undefined ? (is_featured ? 1 : 0) : null,
      status,
      packageId
    ]);

    res.json({ success: true, message: 'Package updated successfully' });
  } catch (err) {
    console.error('[PACKAGES] Update error:', err);
    res.status(500).json({ success: false, message: 'Failed to update package.' });
  }
};

/**
 * Customer / Admin: Get customer memberships & loyalty credits
 */
exports.getCustomerMemberships = async (req, res) => {
  try {
    const customerId = req.params.customerId || req.user?.user_id;

    const [memberships] = await pool.promise().query(`
      SELECT cm.*, u.user_name, COALESCE(e.fname, u.user_name) as fname, e.lname, e.email, e.phone
      FROM customer_memberships cm
      JOIN users u ON cm.customer_id = u.user_id
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      WHERE cm.customer_id = ?
    `, [customerId]);

    const [loyaltyRows] = await pool.promise().query(`
      SELECT * FROM loyalty_transactions
      WHERE customer_id = ?
      ORDER BY created_at DESC
      LIMIT 20
    `, [customerId]);

    res.json({
      success: true,
      membership: memberships[0] || null,
      loyalty_history: loyaltyRows
    });
  } catch (err) {
    console.error('[PACKAGES] Membership fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve membership information.' });
  }
};
