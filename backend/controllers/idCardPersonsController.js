const db = require('../models/db');

let tablesEnsured = false;

const ensureIdCardTables = async () => {
  if (tablesEnsured) return;
  await db.promise().query(`
    CREATE TABLE IF NOT EXISTS id_card_persons (
      id INT AUTO_INCREMENT PRIMARY KEY,
      id_number VARCHAR(100) NULL,
      fname VARCHAR(120) NOT NULL,
      lname VARCHAR(120) NOT NULL,
      full_name VARCHAR(255) NULL,
      position VARCHAR(150) NULL,
      position_am VARCHAR(150) NULL,
      department VARCHAR(150) NULL,
      fname_am VARCHAR(120) NULL,
      lname_am VARCHAR(120) NULL,
      nationality VARCHAR(100) DEFAULT 'Ethiopian',
      email VARCHAR(255) NULL,
      phone VARCHAR(64) NULL,
      sex VARCHAR(10) NULL,
      date_of_birth VARCHAR(40) NULL,
      date_of_issue VARCHAR(40) NULL,
      expiry_date VARCHAR(40) NULL,
      photo_url VARCHAR(500) NULL,
      signature_url VARCHAR(500) NULL,
      qr_data TEXT NULL,
      custom_field_1_label VARCHAR(120) NULL,
      custom_field_1_value VARCHAR(255) NULL,
      custom_field_2_label VARCHAR(120) NULL,
      custom_field_2_value VARCHAR(255) NULL,
      custom_field_3_label VARCHAR(120) NULL,
      custom_field_3_value VARCHAR(255) NULL,
      status VARCHAR(30) DEFAULT 'active',
      notes TEXT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  await db.promise().query(`
    CREATE TABLE IF NOT EXISTS id_card_templates (
      id INT AUTO_INCREMENT PRIMARY KEY,
      template_name VARCHAR(150) NOT NULL,
      config JSON NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);

  tablesEnsured = true;
};

const getAll = async (req, res) => {
  try {
    await ensureIdCardTables();
    const [rows] = await db.promise().query('SELECT * FROM id_card_persons ORDER BY id DESC');
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching id_card_persons:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch ID card persons' });
  }
};

const getPublicByIdNumber = async (req, res) => {
  try {
    await ensureIdCardTables();
    const { idNumber } = req.params;
    const [rows] = await db.promise().query(
      'SELECT * FROM id_card_persons WHERE id_number = ? OR id = ? LIMIT 1',
      [idNumber, Number(idNumber) || 0]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Employee ID record not found' });
    }
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error fetching public employee ID:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch employee record' });
  }
};

const add = async (req, res) => {
  try {
    await ensureIdCardTables();
    const p = req.body || {};
    if (!p.fname || !p.lname) {
      return res.status(400).json({ success: false, message: 'fname and lname are required' });
    }
    const idNumber = p.id_number || `EMP-${Date.now().toString().slice(-6)}`;
    const fullName = p.full_name || `${p.fname} ${p.lname}`.trim();

    const [result] = await db.promise().query(
      `INSERT INTO id_card_persons
       (id_number, fname, lname, full_name, position, position_am, department, fname_am, lname_am,
        nationality, email, phone, sex, date_of_birth, date_of_issue, expiry_date, photo_url, signature_url,
        qr_data, custom_field_1_label, custom_field_1_value, custom_field_2_label, custom_field_2_value,
        custom_field_3_label, custom_field_3_value, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        idNumber,
        p.fname,
        p.lname,
        fullName,
        p.position || null,
        p.position_am || null,
        p.department || null,
        p.fname_am || null,
        p.lname_am || null,
        p.nationality || 'Ethiopian',
        p.email || null,
        p.phone || null,
        p.sex || null,
        p.date_of_birth || null,
        p.date_of_issue || null,
        p.expiry_date || null,
        p.photo_url || null,
        p.signature_url || null,
        p.qr_data || null,
        p.custom_field_1_label || null,
        p.custom_field_1_value || null,
        p.custom_field_2_label || null,
        p.custom_field_2_value || null,
        p.custom_field_3_label || null,
        p.custom_field_3_value || null,
        p.status || 'active',
        p.notes || null,
      ]
    );

    const [created] = await db.promise().query('SELECT * FROM id_card_persons WHERE id = ? LIMIT 1', [result.insertId]);
    return res.status(201).json({ success: true, message: 'ID card person added', data: created[0] });
  } catch (error) {
    console.error('Error adding id_card_person:', error);
    return res.status(500).json({ success: false, message: 'Failed to add ID card person' });
  }
};

const batchAdd = async (req, res) => {
  try {
    await ensureIdCardTables();
    const persons = Array.isArray(req.body?.persons) ? req.body.persons : [];
    if (persons.length === 0) {
      return res.status(400).json({ success: false, message: 'persons array is required' });
    }

    let inserted = 0;
    for (const p of persons) {
      if (!p.fname || !p.lname) continue;
      const idNumber = p.id_number || `EMP-${Date.now().toString().slice(-6)}-${inserted}`;
      const fullName = p.full_name || `${p.fname} ${p.lname}`.trim();
      await db.promise().query(
        `INSERT INTO id_card_persons (id_number, fname, lname, full_name, position, department, email, phone, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [idNumber, p.fname, p.lname, fullName, p.position || null, p.department || null, p.email || null, p.phone || null, p.status || 'active']
      );
      inserted++;
    }
    return res.status(201).json({ success: true, message: `Added ${inserted} ID card persons`, count: inserted });
  } catch (error) {
    console.error('Error batch adding id_card_persons:', error);
    return res.status(500).json({ success: false, message: 'Failed to batch add ID card persons' });
  }
};

const update = async (req, res) => {
  try {
    await ensureIdCardTables();
    const { id } = req.params;
    const allowed = [
      'id_number', 'fname', 'lname', 'full_name', 'position', 'position_am', 'department',
      'fname_am', 'lname_am', 'nationality', 'email', 'phone', 'sex', 'date_of_birth',
      'date_of_issue', 'expiry_date', 'photo_url', 'signature_url', 'qr_data',
      'custom_field_1_label', 'custom_field_1_value', 'custom_field_2_label', 'custom_field_2_value',
      'custom_field_3_label', 'custom_field_3_value', 'status', 'notes',
    ];

    const sets = [];
    const params = [];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        sets.push(`\`${key}\` = ?`);
        params.push(req.body[key]);
      }
    }
    if (sets.length === 0) {
      return res.status(400).json({ success: false, message: 'No fields to update' });
    }

    params.push(id);
    const [result] = await db.promise().query(`UPDATE id_card_persons SET ${sets.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'ID card person not found' });
    }

    const [updated] = await db.promise().query('SELECT * FROM id_card_persons WHERE id = ? LIMIT 1', [id]);
    return res.status(200).json({ success: true, message: 'ID card person updated', data: updated[0] });
  } catch (error) {
    console.error('Error updating id_card_person:', error);
    return res.status(500).json({ success: false, message: 'Failed to update ID card person' });
  }
};

const remove = async (req, res) => {
  try {
    await ensureIdCardTables();
    const { id } = req.params;
    const [result] = await db.promise().query('DELETE FROM id_card_persons WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'ID card person not found' });
    }
    return res.status(200).json({ success: true, message: 'ID card person deleted' });
  } catch (error) {
    console.error('Error deleting id_card_person:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete ID card person' });
  }
};

const getTemplates = async (req, res) => {
  try {
    await ensureIdCardTables();
    const [rows] = await db.promise().query('SELECT * FROM id_card_templates ORDER BY id DESC');
    const parsed = rows.map((r) => ({
      ...r,
      config: typeof r.config === 'string' ? JSON.parse(r.config) : r.config,
    }));
    return res.status(200).json({ success: true, data: parsed });
  } catch (error) {
    console.error('Error fetching id_card_templates:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch templates' });
  }
};

const saveTemplate = async (req, res) => {
  try {
    await ensureIdCardTables();
    const { template_name, config } = req.body || {};
    if (!template_name) {
      return res.status(400).json({ success: false, message: 'template_name is required' });
    }
    const [result] = await db.promise().query(
      'INSERT INTO id_card_templates (template_name, config) VALUES (?, ?)',
      [template_name, JSON.stringify(config || {})]
    );
    return res.status(201).json({ success: true, data: { id: result.insertId, template_name, config } });
  } catch (error) {
    console.error('Error saving template:', error);
    return res.status(500).json({ success: false, message: 'Failed to save template' });
  }
};

const updateTemplate = async (req, res) => {
  try {
    await ensureIdCardTables();
    const { id } = req.params;
    const { template_name, config } = req.body || {};
    await db.promise().query(
      'UPDATE id_card_templates SET template_name = COALESCE(?, template_name), config = COALESCE(?, config) WHERE id = ?',
      [template_name || null, config ? JSON.stringify(config) : null, id]
    );
    return res.status(200).json({ success: true, message: 'Template updated' });
  } catch (error) {
    console.error('Error updating template:', error);
    return res.status(500).json({ success: false, message: 'Failed to update template' });
  }
};

const uploadPhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No photo file uploaded' });
    }
    const photoUrl = `/uploads/id-cards/${req.file.filename}`;
    return res.status(200).json({ success: true, photo_url: photoUrl, url: photoUrl });
  } catch (error) {
    console.error('Error uploading ID card photo:', error);
    return res.status(500).json({ success: false, message: 'Failed to upload photo' });
  }
};

module.exports = {
  getAll,
  getPublicByIdNumber,
  add,
  batchAdd,
  update,
  remove,
  getTemplates,
  saveTemplate,
  updateTemplate,
  uploadPhoto,
};
