const db = require('../models/db');
const { ensureSalonSchema } = require('./salonController');

/**
 * Branch Controller for Enterprise Multi-Branch Salon Management
 */

// 1. Get all branches with operational metrics
exports.getAllBranches = async (req, res) => {
  try {
    await ensureSalonSchema();
    const { status, search, salon_id } = req.query;
    let query = `
      SELECT 
        b.*,
        MAX(s.salon_name) AS salon_name,
        MAX(s.salon_type) AS salon_type,
        COUNT(DISTINCT eba.employee_id) AS staff_count,
        COUNT(DISTINCT sb.id) AS total_bookings,
        COUNT(DISTINCT CASE WHEN q.status IN ('waiting', 'called', 'in_progress') THEN q.id END) AS active_queues
      FROM branches b
      LEFT JOIN salons s ON b.salon_id = s.id
      LEFT JOIN employee_branch_assignments eba ON b.id = eba.branch_id
      LEFT JOIN service_bookings sb ON b.id = sb.branch_id
      LEFT JOIN queues q ON b.id = q.branch_id
      WHERE 1=1
    `;
    const params = [];

    if (salon_id) {
      query += ` AND b.salon_id = ?`;
      params.push(Number(salon_id));
    }

    if (status) {
      query += ` AND b.status = ?`;
      params.push(status);
    }

    if (search) {
      query += ` AND (b.branch_name LIKE ? OR b.branch_code LIKE ? OR b.city LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` GROUP BY b.id ORDER BY b.is_main_branch DESC, b.created_at ASC`;

    const [branches] = await db.promise().query(query, params);

    return res.status(200).json({
      success: true,
      count: branches.length,
      data: branches
    });
  } catch (error) {
    console.error('Error in getAllBranches:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve branches',
      error: error.message
    });
  }
};

// 2. Get single branch by ID
exports.getBranchById = async (req, res) => {
  try {
    const { id } = req.params;

    const [branches] = await db.promise().query(
      `SELECT * FROM branches WHERE id = ?`,
      [id]
    );

    if (branches.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Branch with ID ${id} not found`
      });
    }

    const branch = branches[0];

    // Fetch assigned staff
    const [staff] = await db.promise().query(`
      SELECT 
        e.employee_id,
        COALESCE(e.fname, e.name) as fname,
        e.lname,
        e.email,
        e.phone,
        e.status,
        e.status as employee_status,
        COALESCE(r.role_name, e.specialization, 'Barber') as position,
        COALESCE(d.name, 'Salon Staff') as department,
        eba.id as assignment_id,
        eba.is_primary,
        eba.commission_rate
      FROM employee_branch_assignments eba
      JOIN employees e ON eba.employee_id = e.employee_id
      LEFT JOIN roles r ON e.role_id = r.role_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      WHERE eba.branch_id = ?
    `, [id]);

    branch.staff = staff;

    return res.status(200).json({
      success: true,
      data: branch
    });
  } catch (error) {
    console.error('Error in getBranchById:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve branch details',
      error: error.message
    });
  }
};

// 3. Create a new branch
exports.createBranch = async (req, res) => {
  try {
    await ensureSalonSchema();
    const {
      salon_id = null,
      branch_name,
      branch_code,
      phone,
      email,
      address,
      city = 'Addis Ababa',
      is_main_branch = 0,
      status = 'active',
      opening_time = '08:00:00',
      closing_time = '20:00:00'
    } = req.body;

    if (!branch_name || !branch_code) {
      return res.status(400).json({
        success: false,
        message: 'Branch name and unique branch code are required'
      });
    }

    // Check code uniqueness
    const [existing] = await db.promise().query(
      `SELECT id FROM branches WHERE branch_code = ?`,
      [branch_code]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Branch code '${branch_code}' already exists`
      });
    }

    // If marked as main branch, demote previous main branch
    if (is_main_branch) {
      await db.promise().query(`UPDATE branches SET is_main_branch = 0 WHERE is_main_branch = 1`);
    }

    const [result] = await db.promise().query(
      `INSERT INTO branches (salon_id, branch_name, branch_code, phone, email, address, city, is_main_branch, status, opening_time, closing_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [salon_id ? Number(salon_id) : null, branch_name, branch_code, phone, email, address, city, is_main_branch ? 1 : 0, status, opening_time, closing_time]
    );

    if (salon_id) {
      await db.promise().query(`UPDATE salons SET has_branches = 1 WHERE id = ?`, [Number(salon_id)]);
    }

    const newBranchId = result.insertId;

    // Seed default inventory items for this new branch
    const [items] = await db.promise().query(`SELECT id FROM inventory_items`);
    for (const itm of items) {
      await db.promise().query(
        `INSERT IGNORE INTO branch_inventory (branch_id, item_id, quantity, reorder_level) VALUES (?, ?, 20, 5)`,
        [newBranchId, itm.id]
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Branch created successfully',
      data: {
        id: newBranchId,
        branch_name,
        branch_code,
        city,
        status
      }
    });
  } catch (error) {
    console.error('Error in createBranch:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create branch',
      error: error.message
    });
  }
};

// 4. Update branch
exports.updateBranch = async (req, res) => {
  try {
    await ensureSalonSchema();
    const { id } = req.params;
    const {
      salon_id,
      branch_name,
      branch_code,
      phone,
      email,
      address,
      city,
      is_main_branch,
      status,
      opening_time,
      closing_time
    } = req.body;

    const [existing] = await db.promise().query(`SELECT id FROM branches WHERE id = ?`, [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Branch not found' });
    }

    if (is_main_branch) {
      await db.promise().query(`UPDATE branches SET is_main_branch = 0 WHERE id != ?`, [id]);
    }

    await db.promise().query(`
      UPDATE branches SET
        salon_id = COALESCE(?, salon_id),
        branch_name = COALESCE(?, branch_name),
        branch_code = COALESCE(?, branch_code),
        phone = COALESCE(?, phone),
        email = COALESCE(?, email),
        address = COALESCE(?, address),
        city = COALESCE(?, city),
        is_main_branch = COALESCE(?, is_main_branch),
        status = COALESCE(?, status),
        opening_time = COALESCE(?, opening_time),
        closing_time = COALESCE(?, closing_time)
      WHERE id = ?
    `, [
      salon_id !== undefined ? (salon_id ? Number(salon_id) : null) : null,
      branch_name, branch_code, phone, email, address, city,
      is_main_branch !== undefined ? (is_main_branch ? 1 : 0) : null,
      status, opening_time, closing_time, id
    ]);

    if (salon_id) {
      await db.promise().query(`UPDATE salons SET has_branches = 1 WHERE id = ?`, [Number(salon_id)]);
    }

    return res.status(200).json({
      success: true,
      message: 'Branch updated successfully'
    });
  } catch (error) {
    console.error('Error in updateBranch:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update branch',
      error: error.message
    });
  }
};

// 5. Get branch employees
exports.getBranchEmployees = async (req, res) => {
  try {
    const { id } = req.params;
    const [staff] = await db.promise().query(`
      SELECT 
        e.employee_id,
        COALESCE(e.fname, e.name) as fname,
        e.lname,
        e.email,
        e.phone,
        e.status as employee_status,
        COALESCE(r.role_name, e.specialization, 'Barber') as position,
        COALESCE(d.name, 'Salon Staff') as department,
        eba.id as assignment_id,
        eba.is_primary,
        eba.commission_rate,
        eba.created_at as assigned_at
      FROM employee_branch_assignments eba
      JOIN employees e ON eba.employee_id = e.employee_id
      LEFT JOIN roles r ON e.role_id = r.role_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      WHERE eba.branch_id = ?
      ORDER BY eba.is_primary DESC, e.fname ASC
    `, [id]);

    return res.status(200).json({
      success: true,
      count: staff.length,
      data: staff
    });
  } catch (error) {
    console.error('Error in getBranchEmployees:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch branch employees',
      error: error.message
    });
  }
};

// 6. Assign employee to branch
exports.assignEmployee = async (req, res) => {
  try {
    const { id: branch_id } = req.params;
    const { employee_id, is_primary = 0, commission_rate = 15.00 } = req.body;

    if (!employee_id) {
      return res.status(400).json({ success: false, message: 'Employee ID is required' });
    }

    if (is_primary) {
      await db.promise().query(
        `UPDATE employee_branch_assignments SET is_primary = 0 WHERE employee_id = ?`,
        [employee_id]
      );
    }

    await db.promise().query(`
      INSERT INTO employee_branch_assignments (employee_id, branch_id, is_primary, commission_rate)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        is_primary = VALUES(is_primary),
        commission_rate = VALUES(commission_rate)
    `, [employee_id, branch_id, is_primary ? 1 : 0, commission_rate]);

    return res.status(200).json({
      success: true,
      message: 'Employee assigned to branch successfully'
    });
  } catch (error) {
    console.error('Error in assignEmployee:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to assign employee to branch',
      error: error.message
    });
  }
};

// 7. Remove employee assignment from branch
exports.removeEmployee = async (req, res) => {
  try {
    const { id: branch_id, employeeId } = req.params;

    await db.promise().query(`
      DELETE FROM employee_branch_assignments 
      WHERE branch_id = ? AND employee_id = ?
    `, [branch_id, employeeId]);

    return res.status(200).json({
      success: true,
      message: 'Employee removed from branch successfully'
    });
  } catch (error) {
    console.error('Error in removeEmployee:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to remove employee from branch',
      error: error.message
    });
  }
};

// 8. Get branch-specific services and pricing
exports.getBranchServices = async (req, res) => {
  try {
    const { id: branch_id } = req.params;

    const [services] = await db.promise().query(`
      SELECT 
        s.id as service_id,
        s.service_name,
        s.description,
        s.category_id,
        s.price as base_price,
        s.price,
        s.discount_price,
        s.duration_minutes,
        s.booking_buffer_time as buffer_time_minutes,
        s.service_type,
        s.is_featured,
        COALESCE(bs.custom_price, s.price) AS effective_price,
        COALESCE(bs.custom_discount_price, s.discount_price) AS effective_discount_price,
        COALESCE(bs.is_available, 1) AS is_available_in_branch,
        bs.id as branch_service_id
      FROM services s
      LEFT JOIN branch_services bs ON s.id = bs.service_id AND bs.branch_id = ?
      WHERE s.status = 'active'
      ORDER BY s.category_id ASC, s.service_name ASC
    `, [branch_id]);

    return res.status(200).json({
      success: true,
      count: services.length,
      data: services
    });
  } catch (error) {
    console.error('Error in getBranchServices:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch branch services',
      error: error.message
    });
  }
};

// 9. Update branch-specific service price/availability
exports.updateBranchService = async (req, res) => {
  try {
    const { id: branch_id } = req.params;
    const { service_id, custom_price, custom_discount_price, is_available } = req.body;

    if (!service_id) {
      return res.status(400).json({ success: false, message: 'Service ID is required' });
    }

    await db.promise().query(`
      INSERT INTO branch_services (branch_id, service_id, custom_price, custom_discount_price, is_available)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        custom_price = VALUES(custom_price),
        custom_discount_price = VALUES(custom_discount_price),
        is_available = VALUES(is_available)
    `, [
      branch_id,
      service_id,
      custom_price !== undefined ? custom_price : null,
      custom_discount_price !== undefined ? custom_discount_price : null,
      is_available !== undefined ? (is_available ? 1 : 0) : 1
    ]);

    return res.status(200).json({
      success: true,
      message: 'Branch service configuration updated successfully'
    });
  } catch (error) {
    console.error('Error in updateBranchService:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update branch service',
      error: error.message
    });
  }
};

// 10. Get branch stats & KPIs
exports.getBranchStats = async (req, res) => {
  try {
    const { id: branch_id } = req.params;

    const [branchInfo] = await db.promise().query(
      `SELECT id, branch_name, branch_code, city, status, is_main_branch FROM branches WHERE id = ?`,
      [branch_id]
    );

    if (branchInfo.length === 0) {
      return res.status(404).json({ success: false, message: 'Branch not found' });
    }

    const [bookingsCount] = await db.promise().query(
      `SELECT COUNT(*) as count FROM service_bookings WHERE branch_id = ?`,
      [branch_id]
    );

    const [todayQueues] = await db.promise().query(
      `SELECT 
         COUNT(*) as total_today,
         SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
         SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
         SUM(CASE WHEN status = 'waiting' THEN 1 ELSE 0 END) as waiting
       FROM queues 
       WHERE branch_id = ? AND DATE(created_at) = CURDATE()`,
      [branch_id]
    );

    const [revenueSummary] = await db.promise().query(
      `SELECT COALESCE(SUM(amount_paid), 0) as total_revenue
       FROM payments 
       WHERE branch_id = ? AND payment_status = 'completed'`,
      [branch_id]
    );

    const [staffCount] = await db.promise().query(
      `SELECT COUNT(*) as count FROM employee_branch_assignments WHERE branch_id = ?`,
      [branch_id]
    );

    return res.status(200).json({
      success: true,
      data: {
        branch: branchInfo[0],
        total_bookings: bookingsCount[0]?.count || 0,
        active_staff: staffCount[0]?.count || 0,
        today_queues: todayQueues[0] || { total_today: 0, completed: 0, in_progress: 0, waiting: 0 },
        total_revenue: parseFloat(revenueSummary[0]?.total_revenue || 0)
      }
    });
  } catch (error) {
    console.error('Error in getBranchStats:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch branch statistics',
      error: error.message
    });
  }
};
