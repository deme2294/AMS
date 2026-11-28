const db = require('../models/db');

/**
 * Enterprise Inventory Controller
 * Manages multi-branch stocks, transfers, adjustments, and service material consumption
 */

// 1. Get all inventory categories
exports.getCategories = async (req, res) => {
  try {
    const [categories] = await db.promise().query(
      `SELECT * FROM inventory_categories ORDER BY name ASC`
    );
    return res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching inventory categories:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch categories', error: error.message });
  }
};

// 2. Get all catalog inventory items
exports.getItems = async (req, res) => {
  try {
    const { category_id, search } = req.query;
    let query = `
      SELECT ii.*, ic.name as category_name
      FROM inventory_items ii
      LEFT JOIN inventory_categories ic ON ii.category_id = ic.id
      WHERE 1=1
    `;
    const params = [];

    if (category_id) {
      query += ` AND ii.category_id = ?`;
      params.push(category_id);
    }

    if (search) {
      query += ` AND (ii.item_name LIKE ? OR ii.sku LIKE ? OR ii.supplier_name LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY ii.item_name ASC`;
    const [items] = await db.promise().query(query, params);
    return res.status(200).json({ success: true, count: items.length, data: items });
  } catch (error) {
    console.error('Error fetching inventory items:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch items', error: error.message });
  }
};

// 3. Create a new inventory catalog item
exports.createItem = async (req, res) => {
  try {
    const {
      category_id,
      item_name,
      sku,
      unit_of_measure = 'piece',
      minimum_stock_alert = 5,
      cost_per_unit = 0.00,
      supplier_name
    } = req.body;

    if (!item_name || !sku) {
      return res.status(400).json({ success: false, message: 'Item name and SKU are required' });
    }

    const [existing] = await db.promise().query(
      `SELECT id FROM inventory_items WHERE sku = ?`,
      [sku]
    );

    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: `SKU '${sku}' already exists` });
    }

    const [result] = await db.promise().query(
      `INSERT INTO inventory_items (category_id, item_name, sku, unit_of_measure, minimum_stock_alert, cost_per_unit, supplier_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [category_id || null, item_name, sku, unit_of_measure, minimum_stock_alert, cost_per_unit, supplier_name || null]
    );

    const newItemId = result.insertId;

    // Seed 0 balance in all branches for this new item
    const [branches] = await db.promise().query(`SELECT id FROM branches`);
    for (const b of branches) {
      await db.promise().query(
        `INSERT IGNORE INTO branch_inventory (branch_id, item_id, quantity, reorder_level) VALUES (?, ?, 0, ?)`,
        [b.id, newItemId, minimum_stock_alert]
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Inventory item created successfully',
      data: { id: newItemId, item_name, sku }
    });
  } catch (error) {
    console.error('Error creating inventory item:', error);
    return res.status(500).json({ success: false, message: 'Failed to create item', error: error.message });
  }
};

// 4. Get branch stock balances with low stock indicators
exports.getBranchInventory = async (req, res) => {
  try {
    const { branch_id, low_stock } = req.query;

    let query = `
      SELECT 
        bi.id as branch_inventory_id,
        bi.branch_id,
        b.branch_name,
        b.branch_code,
        ii.id as item_id,
        ii.item_name,
        ii.sku,
        ii.unit_of_measure,
        ii.cost_per_unit,
        ic.name as category_name,
        bi.quantity,
        bi.reorder_level,
        bi.last_restocked_at,
        (bi.quantity <= bi.reorder_level) as is_low_stock
      FROM branch_inventory bi
      JOIN inventory_items ii ON bi.item_id = ii.id
      JOIN branches b ON bi.branch_id = b.id
      LEFT JOIN inventory_categories ic ON ii.category_id = ic.id
      WHERE 1=1
    `;
    const params = [];

    if (branch_id && branch_id !== 'all') {
      query += ` AND bi.branch_id = ?`;
      params.push(Number(branch_id));
    }

    if (low_stock === 'true') {
      query += ` AND bi.quantity <= bi.reorder_level`;
    }

    query += ` ORDER BY is_low_stock DESC, b.branch_name ASC, ii.item_name ASC`;

    const [stock] = await db.promise().query(query, params);

    return res.status(200).json({
      success: true,
      count: stock.length,
      data: stock
    });
  } catch (error) {
    console.error('Error in getBranchInventory:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch branch inventory', error: error.message });
  }
};

// 5. Adjust stock (Purchase, Damaged, Adjustment)
exports.adjustStock = async (req, res) => {
  try {
    const { branch_id, item_id, quantity_change, transaction_type = 'adjustment', notes } = req.body;
    const userId = req.user?.user_id || null;

    if (!branch_id || !item_id || quantity_change === undefined) {
      return res.status(400).json({ success: false, message: 'branch_id, item_id, and quantity_change are required' });
    }

    const change = parseFloat(quantity_change);

    // Get current balance
    const [currentRows] = await db.promise().query(
      `SELECT quantity FROM branch_inventory WHERE branch_id = ? AND item_id = ?`,
      [branch_id, item_id]
    );

    const prevBalance = currentRows[0] ? parseFloat(currentRows[0].quantity) : 0;
    const newBalance = Math.max(0, prevBalance + change);

    await db.promise().query(
      `INSERT INTO branch_inventory (branch_id, item_id, quantity, last_restocked_at)
       VALUES (?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         quantity = ?,
         last_restocked_at = IF(? > 0, NOW(), last_restocked_at)`,
      [branch_id, item_id, newBalance, newBalance, change]
    );

    await db.promise().query(
      `INSERT INTO inventory_transactions 
       (transaction_type, item_id, from_branch_id, quantity, previous_balance, new_balance, notes, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [transaction_type, item_id, branch_id, Math.abs(change), prevBalance, newBalance, notes || 'Manual adjustment', userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Stock adjusted successfully',
      data: { branch_id, item_id, previous_balance: prevBalance, new_balance: newBalance }
    });
  } catch (error) {
    console.error('Error adjusting stock:', error);
    return res.status(500).json({ success: false, message: 'Failed to adjust stock', error: error.message });
  }
};

// 6. Transfer stock between branches
exports.transferStock = async (req, res) => {
  try {
    const { from_branch_id, to_branch_id, item_id, quantity, notes } = req.body;
    const userId = req.user?.user_id || null;

    if (!from_branch_id || !to_branch_id || !item_id || !quantity || quantity <= 0) {
      return res.status(400).json({ success: false, message: 'from_branch_id, to_branch_id, item_id, and positive quantity required' });
    }

    if (from_branch_id === to_branch_id) {
      return res.status(400).json({ success: false, message: 'Source and destination branches cannot be the same' });
    }

    const transferQty = parseFloat(quantity);

    // Check source balance
    const [fromRows] = await db.promise().query(
      `SELECT quantity FROM branch_inventory WHERE branch_id = ? AND item_id = ?`,
      [from_branch_id, item_id]
    );

    const fromBalance = fromRows[0] ? parseFloat(fromRows[0].quantity) : 0;
    if (fromBalance < transferQty) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock in source branch. Current balance: ${fromBalance}, Requested: ${transferQty}`
      });
    }

    // Check destination balance
    const [toRows] = await db.promise().query(
      `SELECT quantity FROM branch_inventory WHERE branch_id = ? AND item_id = ?`,
      [to_branch_id, item_id]
    );
    const toBalance = toRows[0] ? parseFloat(toRows[0].quantity) : 0;

    const newFromBalance = fromBalance - transferQty;
    const newToBalance = toBalance + transferQty;

    // Execute transfer in transaction
    await db.promise().query(
      `UPDATE branch_inventory SET quantity = ? WHERE branch_id = ? AND item_id = ?`,
      [newFromBalance, from_branch_id, item_id]
    );

    await db.promise().query(
      `INSERT INTO branch_inventory (branch_id, item_id, quantity, last_restocked_at)
       VALUES (?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE quantity = ?, last_restocked_at = NOW()`,
      [to_branch_id, item_id, newToBalance, newToBalance]
    );

    // Record transactions
    await db.promise().query(
      `INSERT INTO inventory_transactions 
       (transaction_type, item_id, from_branch_id, to_branch_id, quantity, previous_balance, new_balance, notes, recorded_by)
       VALUES ('transfer_out', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item_id, from_branch_id, to_branch_id, transferQty, fromBalance, newFromBalance, notes || 'Branch transfer out', userId]
    );

    await db.promise().query(
      `INSERT INTO inventory_transactions 
       (transaction_type, item_id, from_branch_id, to_branch_id, quantity, previous_balance, new_balance, notes, recorded_by)
       VALUES ('transfer_in', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item_id, from_branch_id, to_branch_id, transferQty, toBalance, newToBalance, notes || 'Branch transfer in', userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Stock transferred successfully',
      data: {
        item_id,
        transferred_quantity: transferQty,
        from_branch: { branch_id: from_branch_id, new_balance: newFromBalance },
        to_branch: { branch_id: to_branch_id, new_balance: newToBalance }
      }
    });
  } catch (error) {
    console.error('Error in transferStock:', error);
    return res.status(500).json({ success: false, message: 'Failed to transfer stock', error: error.message });
  }
};

// 7. Get inventory transactions history
exports.getTransactions = async (req, res) => {
  try {
    const { branch_id, item_id, type } = req.query;

    let query = `
      SELECT 
        it.*,
        ii.item_name,
        ii.sku,
        ii.unit_of_measure,
        fb.branch_name as from_branch_name,
        tb.branch_name as to_branch_name,
        COALESCE(e.fname, u.user_name, 'Staff') as recorded_by_fname,
        COALESCE(e.lname, '') as recorded_by_lname,
        u.user_name as recorded_by_username
      FROM inventory_transactions it
      JOIN inventory_items ii ON it.item_id = ii.id
      LEFT JOIN branches fb ON it.from_branch_id = fb.id
      LEFT JOIN branches tb ON it.to_branch_id = tb.id
      LEFT JOIN users u ON it.recorded_by = u.user_id
      LEFT JOIN employees e ON u.employee_id = e.employee_id
      WHERE 1=1
    `;
    const params = [];

    if (branch_id && branch_id !== 'all') {
      query += ` AND (it.from_branch_id = ? OR it.to_branch_id = ?)`;
      params.push(Number(branch_id), Number(branch_id));
    }

    if (item_id) {
      query += ` AND it.item_id = ?`;
      params.push(item_id);
    }

    if (type) {
      query += ` AND it.transaction_type = ?`;
      params.push(type);
    }

    query += ` ORDER BY it.created_at DESC LIMIT 100`;

    const [transactions] = await db.promise().query(query, params);

    return res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions
    });
  } catch (error) {
    console.error('Error in getTransactions:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch transactions', error: error.message });
  }
};

// 8. Service Material Requirements
exports.getServiceMaterials = async (req, res) => {
  try {
    const { service_id } = req.params;
    const [materials] = await db.promise().query(`
      SELECT smr.*, ii.item_name, ii.sku, ii.unit_of_measure, ii.cost_per_unit
      FROM service_material_requirements smr
      JOIN inventory_items ii ON smr.item_id = ii.id
      WHERE smr.service_id = ?
    `, [service_id]);

    return res.status(200).json({ success: true, data: materials });
  } catch (error) {
    console.error('Error in getServiceMaterials:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch service materials', error: error.message });
  }
};

exports.setServiceMaterials = async (req, res) => {
  try {
    const { service_id } = req.params;
    const { requirements } = req.body; // array of { item_id, quantity_required }

    if (!Array.isArray(requirements)) {
      return res.status(400).json({ success: false, message: 'requirements must be an array' });
    }

    // Clear existing and replace
    await db.promise().query(`DELETE FROM service_material_requirements WHERE service_id = ?`, [service_id]);

    for (const reqItem of requirements) {
      if (reqItem.item_id && reqItem.quantity_required > 0) {
        await db.promise().query(
          `INSERT INTO service_material_requirements (service_id, item_id, quantity_required) VALUES (?, ?, ?)`,
          [service_id, reqItem.item_id, reqItem.quantity_required]
        );
      }
    }

    return res.status(200).json({ success: true, message: 'Service materials updated successfully' });
  } catch (error) {
    console.error('Error in setServiceMaterials:', error);
    return res.status(500).json({ success: false, message: 'Failed to set service materials', error: error.message });
  }
};
