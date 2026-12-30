const db = require('../models/db');
const { ROLES } = require('../middleware/roles');

let salonSchemaEnsured = false;

/**
 * Ensures `salons` table and `salon_id` linking columns exist (idempotent).
 */
async function ensureSalonSchema() {
  if (salonSchemaEnsured) return;
  const pool = db.promise();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS salons (
      id INT AUTO_INCREMENT PRIMARY KEY,
      salon_name VARCHAR(150) NOT NULL,
      salon_code VARCHAR(50) NULL,
      salon_type VARCHAR(80) DEFAULT 'Beauty & Barber Salon',
      description TEXT NULL,
      owner_user_id INT NULL,
      owner_name VARCHAR(150) NULL,
      phone VARCHAR(50) NULL,
      email VARCHAR(150) NULL,
      address VARCHAR(255) NULL,
      city VARCHAR(100) DEFAULT 'Addis Ababa',
      logo_url LONGTEXT NULL,
      has_branches TINYINT(1) DEFAULT 0,
      status ENUM('active', 'inactive') DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  const alterTables = [
    'ALTER TABLE branches ADD COLUMN salon_id INT NULL',
    'ALTER TABLE employees ADD COLUMN salon_id INT NULL',
    'ALTER TABLE services ADD COLUMN salon_id INT NULL',
    'ALTER TABLE service_bookings ADD COLUMN salon_id INT NULL',
    'ALTER TABLE service_bookings ADD COLUMN branch_id INT NULL',
  ];

  for (const sql of alterTables) {
    try {
      await pool.query(sql);
    } catch (err) {
      // Ignore Duplicate column name (1060)
      if (err.errno !== 1060 && !String(err.message || '').includes('Duplicate column')) {
        console.warn('[salonController] Schema alter note:', err.message);
      }
    }
  }

  salonSchemaEnsured = true;
}

exports.ensureSalonSchema = ensureSalonSchema;

/**
 * GET /api/salons
 * Public & authenticated list of salons with branch counts, staff counts, and branches list.
 */
exports.getAllSalons = async (req, res) => {
  try {
    await ensureSalonSchema();
    const { status, search, salon_type, owner_user_id, mine } = req.query;
    const pool = db.promise();

    let query = `
      SELECT s.*,
             MAX(u.full_name) AS owner_user_full_name,
             MAX(u.user_name) AS owner_user_name,
             COUNT(DISTINCT b.id) AS branch_count,
             COUNT(DISTINCT e.employee_id) AS staff_count,
             COUNT(DISTINCT sb.id) AS total_bookings
      FROM salons s
      LEFT JOIN users u ON s.owner_user_id = u.user_id
      LEFT JOIN branches b ON b.salon_id = s.id
      LEFT JOIN employees e ON e.salon_id = s.id
      LEFT JOIN service_bookings sb ON sb.salon_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND s.status = ?';
      params.push(status);
    }
    if (salon_type) {
      query += ' AND s.salon_type = ?';
      params.push(salon_type);
    }
    if (owner_user_id) {
      query += ' AND s.owner_user_id = ?';
      params.push(Number(owner_user_id));
    }
    if (String(mine) === 'true' && req.user) {
      query += ' AND s.owner_user_id = ?';
      params.push(req.user.user_id || req.user.id);
    }
    if (search) {
      query += ' AND (s.salon_name LIKE ? OR s.salon_code LIKE ? OR s.salon_type LIKE ? OR s.city LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    query += ' GROUP BY s.id ORDER BY s.created_at DESC, s.id DESC';

    const [salons] = await pool.query(query, params);
    const [branches] = await pool.query(
      'SELECT * FROM branches WHERE salon_id IS NOT NULL ORDER BY is_main_branch DESC, id ASC'
    );

    const branchesBySalon = {};
    for (const br of branches) {
      if (!branchesBySalon[br.salon_id]) branchesBySalon[br.salon_id] = [];
      branchesBySalon[br.salon_id].push(br);
    }

    const enriched = salons.map((s) => ({
      ...s,
      owner_name: s.owner_name || s.owner_user_full_name || s.owner_user_name || null,
      branches: branchesBySalon[s.id] || [],
      has_branches: Boolean(s.has_branches) || (branchesBySalon[s.id]?.length || 0) > 0,
    }));

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    console.error('Error in getAllSalons:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve salons',
      error: error.message,
    });
  }
};

/**
 * GET /api/salons/:id
 * Returns salon details with its branches, assigned barbers/staff, and services.
 */
exports.getSalonById = async (req, res) => {
  try {
    await ensureSalonSchema();
    const { id } = req.params;
    const pool = db.promise();

    const [rows] = await pool.query('SELECT * FROM salons WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Salon not found' });
    }

    const salon = rows[0];
    const [branches] = await pool.query(
      'SELECT * FROM branches WHERE salon_id = ? ORDER BY is_main_branch DESC, id ASC',
      [id]
    );
    const [staff] = await pool.query(
      `SELECT e.employee_id, e.name, e.fname, e.lname, e.email, e.phone, e.specialization, e.status,
              r.role_name
       FROM employees e
       LEFT JOIN roles r ON e.role_id = r.role_id
       WHERE e.salon_id = ?`,
      [id]
    );
    const [services] = await pool.query(
      'SELECT id, service_name, price, duration_minutes, status FROM services WHERE salon_id = ?',
      [id]
    );

    return res.status(200).json({
      success: true,
      data: {
        ...salon,
        branches,
        staff,
        services,
      },
    });
  } catch (error) {
    console.error('Error in getSalonById:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve salon details',
      error: error.message,
    });
  }
};

/**
 * POST /api/salons
 * Admin or Salon Owner creates a salon (optionally with an initial branch).
 */
exports.createSalon = async (req, res) => {
  try {
    await ensureSalonSchema();
    const pool = db.promise();
    const {
      salon_name,
      salon_code,
      salon_type = 'Beauty & Barber Salon',
      description,
      owner_user_id,
      owner_name,
      phone,
      email,
      address,
      city = 'Addis Ababa',
      logo_url,
      has_branches = false,
      status = 'active',
      initial_branch_name,
    } = req.body;

    if (!salon_name || !salon_name.trim()) {
      return res.status(400).json({ success: false, message: 'Salon name is required' });
    }

    const code = (salon_code || `SLN-${Math.floor(1000 + Math.random() * 9000)}`).trim();
    const currentUserId = req.user?.user_id || req.user?.id || null;
    const isOwnerRole = Number(req.user?.role_id) === ROLES.SALON_OWNER;
    const resolvedOwnerId = isOwnerRole ? currentUserId : (owner_user_id || currentUserId);
    const resolvedOwnerName = owner_name || req.user?.full_name || req.user?.user_name || null;

    const [result] = await pool.query(
      `INSERT INTO salons
       (salon_name, salon_code, salon_type, description, owner_user_id, owner_name, phone, email, address, city, logo_url, has_branches, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        salon_name.trim(),
        code,
        salon_type,
        description || null,
        resolvedOwnerId,
        resolvedOwnerName,
        phone || null,
        email || null,
        address || null,
        city,
        logo_url || null,
        has_branches ? 1 : 0,
        status,
      ]
    );

    const newSalonId = result.insertId;

    // Optional initial branch creation if salon has branches
    if (has_branches && initial_branch_name && initial_branch_name.trim()) {
      const brCode = `BR-${newSalonId}-${Math.floor(100 + Math.random() * 900)}`;
      await pool.query(
        `INSERT INTO branches (salon_id, branch_name, branch_code, phone, email, address, city, is_main_branch, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'active')`,
        [newSalonId, initial_branch_name.trim(), brCode, phone || null, email || null, address || null, city]
      );
    }

    const [created] = await pool.query('SELECT * FROM salons WHERE id = ?', [newSalonId]);
    return res.status(201).json({
      success: true,
      message: 'Salon created successfully',
      data: created[0],
    });
  } catch (error) {
    console.error('Error in createSalon:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create salon',
      error: error.message,
    });
  }
};

/**
 * PUT /api/salons/:id
 * Admin or owning Salon Owner updates salon information.
 */
exports.updateSalon = async (req, res) => {
  try {
    await ensureSalonSchema();
    const { id } = req.params;
    const pool = db.promise();

    const [existing] = await pool.query('SELECT * FROM salons WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Salon not found' });
    }

    const currentUserId = Number(req.user?.user_id || req.user?.id);
    if (Number(req.user?.role_id) === ROLES.SALON_OWNER && Number(existing[0].owner_user_id) !== currentUserId) {
      return res.status(403).json({ success: false, message: 'You can only manage your own salons' });
    }

    const {
      salon_name,
      salon_code,
      salon_type,
      description,
      owner_user_id,
      owner_name,
      phone,
      email,
      address,
      city,
      logo_url,
      has_branches,
      status,
    } = req.body;

    await pool.query(
      `UPDATE salons SET
        salon_name = COALESCE(?, salon_name),
        salon_code = COALESCE(?, salon_code),
        salon_type = COALESCE(?, salon_type),
        description = COALESCE(?, description),
        owner_user_id = COALESCE(?, owner_user_id),
        owner_name = COALESCE(?, owner_name),
        phone = COALESCE(?, phone),
        email = COALESCE(?, email),
        address = COALESCE(?, address),
        city = COALESCE(?, city),
        logo_url = COALESCE(?, logo_url),
        has_branches = COALESCE(?, has_branches),
        status = COALESCE(?, status)
       WHERE id = ?`,
      [
        salon_name ? salon_name.trim() : null,
        salon_code || null,
        salon_type || null,
        description !== undefined ? description : null,
        owner_user_id !== undefined ? owner_user_id : null,
        owner_name !== undefined ? owner_name : null,
        phone !== undefined ? phone : null,
        email !== undefined ? email : null,
        address !== undefined ? address : null,
        city || null,
        logo_url !== undefined ? logo_url : null,
        has_branches !== undefined ? (has_branches ? 1 : 0) : null,
        status || null,
        id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM salons WHERE id = ?', [id]);
    return res.status(200).json({
      success: true,
      message: 'Salon updated successfully',
      data: updated[0],
    });
  } catch (error) {
    console.error('Error in updateSalon:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update salon',
      error: error.message,
    });
  }
};

/**
 * DELETE /api/salons/:id
 */
exports.deleteSalon = async (req, res) => {
  try {
    await ensureSalonSchema();
    const { id } = req.params;
    const pool = db.promise();

    const [existing] = await pool.query('SELECT * FROM salons WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Salon not found' });
    }

    const currentUserId = Number(req.user?.user_id || req.user?.id);
    if (Number(req.user?.role_id) === ROLES.SALON_OWNER && Number(existing[0].owner_user_id) !== currentUserId) {
      return res.status(403).json({ success: false, message: 'You can only delete your own salons' });
    }

    await pool.query('UPDATE branches SET salon_id = NULL WHERE salon_id = ?', [id]);
    await pool.query('UPDATE employees SET salon_id = NULL WHERE salon_id = ?', [id]);
    await pool.query('DELETE FROM salons WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: 'Salon deleted successfully',
    });
  } catch (error) {
    console.error('Error in deleteSalon:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete salon',
      error: error.message,
    });
  }
};

/**
 * POST /api/salons/:id/barbers
 * Assign a barber/employee to a salon (and optionally to a branch of that salon).
 */
exports.assignBarberToSalon = async (req, res) => {
  try {
    await ensureSalonSchema();
    const { id } = req.params;
    const { employee_id, branch_id, commission_rate = 15 } = req.body;
    const pool = db.promise();

    if (!employee_id) {
      return res.status(400).json({ success: false, message: 'employee_id is required' });
    }

    await pool.query('UPDATE employees SET salon_id = ? WHERE employee_id = ?', [id, employee_id]);

    if (branch_id) {
      await pool.query(
        `INSERT INTO employee_branch_assignments (employee_id, branch_id, is_primary, commission_rate)
         VALUES (?, ?, 1, ?)
         ON DUPLICATE KEY UPDATE commission_rate = VALUES(commission_rate)`,
        [employee_id, branch_id, commission_rate]
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Barber assigned to salon successfully',
    });
  } catch (error) {
    console.error('Error in assignBarberToSalon:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to assign barber to salon',
      error: error.message,
    });
  }
};

/**
 * GET /api/salons/:id/bookings
 * Retrieve customer bookings associated with a salon.
 */
exports.getSalonBookings = async (req, res) => {
  try {
    await ensureSalonSchema();
    const { id } = req.params;
    const pool = db.promise();

    const [bookings] = await pool.query(
      `SELECT sb.*,
              s.service_name,
              b.branch_name,
              COALESCE(e.name, CONCAT(COALESCE(e.fname,''), ' ', COALESCE(e.lname,''))) AS barber_name
       FROM service_bookings sb
       LEFT JOIN services s ON sb.service_id = s.id
       LEFT JOIN branches b ON sb.branch_id = b.id
       LEFT JOIN employees e ON sb.barber_id = e.employee_id
       WHERE sb.salon_id = ? OR b.salon_id = ?
       ORDER BY sb.created_at DESC
       LIMIT 100`,
      [id, id]
    );

    return res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    console.error('Error in getSalonBookings:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load salon bookings',
      error: error.message,
    });
  }
};
