const con = require('../models/db');

const DEFAULT_ABOUT_US = {
  hero: {
    title_prefix: 'Excellence as a',
    title_accent: 'New Standard.',
    intro_note:
      'Salon Management System unites luxury hair styling, rejuvenating spa rituals, skincare, and precision grooming in one welcoming sanctuary.',
    lead_paragraph:
      'Born from a simple idea that beauty & self-care should be intentional and not rushed, our salon is the culmination of over 10 years of industry experience.',
    body_paragraph:
      'What began as a deep passion for self-expression and refined artistry has grown into a premier destination where international standards of luxury meet effortless digital booking and personalized care for every guest.',
    hero_image:
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80',
  },
  core_values: [
    {
      id: 'val-1',
      title: 'Process Driven Excellence',
      description:
        'Great results start with the right process, from personalized consultation to flawless execution.',
      highlighted: false,
    },
    {
      id: 'val-2',
      title: 'Intentional Detail',
      description:
        'Every style, facial treatment, and finish is intentional because details define the final outcome.',
      highlighted: false,
    },
    {
      id: 'val-3',
      title: 'Spa & Wellness Harmony',
      description:
        'We blend modern beauty artistry with restorative spa rituals for complete calm and relaxation.',
      highlighted: false,
    },
    {
      id: 'val-4',
      title: 'Holistic Confidence',
      description:
        'Confidence is the ultimate goal, achieved by elevating natural beauty while maintaining hair and skin health.',
      highlighted: false,
    },
    {
      id: 'val-5',
      title: 'Commitment to Quality',
      description:
        'We believe true beauty is achieved through patience, expertise, and a commitment to excellence from prep to perfection.',
      highlighted: true,
    },
  ],
  journey_milestones: [
    {
      id: 'ms-1',
      year: '2011',
      title: 'The Vision',
      description:
        'We embarked on a mission to redefine the salon and spa experience, blending artistry with an intentional, unhurried approach to beauty and wellness.',
      images: [
        'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=900&q=80',
      ],
    },
    {
      id: 'ms-2',
      year: '2014',
      title: 'Expanding the Craft',
      description:
        'Building on a growing reputation for excellence, we expanded our studio with dedicated spa suites, bridal styling rooms, and nail artistry stations.',
      images: [
        'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=900&q=80',
      ],
    },
    {
      id: 'ms-3',
      year: '2018',
      title: 'Global Standards',
      description:
        'Drawing on years of international training and modern salon techniques, we established a recognized benchmark for luxury beauty, facials, and grooming.',
      images: [
        'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80',
      ],
    },
    {
      id: 'ms-4',
      year: '2021',
      title: 'Innovation & Education',
      description:
        'We launched our specialized training and digital queue platform, empowering our stylists and spa therapists to deliver seamless, punctual care.',
      images: [
        'https://images.unsplash.com/photo-1522337094846-8a818192de1f?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=900&q=80',
      ],
    },
    {
      id: 'ms-5',
      year: '2025',
      title: 'From Prep to Perfection',
      description:
        'Today, we continue our legacy of excellence with a refreshed sanctuary and smart online booking, ensuring every guest leaves feeling effortlessly radiant.',
      images: [
        'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&w=900&q=80',
      ],
    },
  ],
  our_space: {
    title: 'Our Space',
    paragraph_1:
      'Salon Management System powers a refined beauty destination where luxury meets comfort. Designed to feel elevated yet welcoming, our space is a sanctuary where clients can escape the rush of everyday life to unwind, recharge, and feel fully restored.',
    paragraph_2:
      'Every corner of our salon reflects our commitment to excellence, hygiene, and high-end aesthetics.',
    images: [
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  awards: [
    { id: 'aw-1', title: 'Best Beauty & Spa Salon', year: '2023' },
    { id: 'aw-2', title: 'Excellence in Service', year: '2021' },
    { id: 'aw-3', title: 'Innovation Award', year: '2024' },
    { id: 'aw-4', title: 'Top Rated 5/5', year: '2025' },
  ],
};

let schemaReady = false;
const ensureAboutUsTable = async () => {
  if (schemaReady) return;
  const db = con.promise();
  await db.query(`
    CREATE TABLE IF NOT EXISTS site_about_us (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(180) NOT NULL DEFAULT 'Salon Management System - Main',
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      content_json LONGTEXT NOT NULL,
      created_by INT NULL,
      updated_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Ensure new columns exist if table was created earlier
  const alterQueries = [
    "ALTER TABLE site_about_us ADD COLUMN IF NOT EXISTS title VARCHAR(180) NOT NULL DEFAULT 'Salon Management System - Main'",
    'ALTER TABLE site_about_us ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1',
    'ALTER TABLE site_about_us ADD COLUMN IF NOT EXISTS created_by INT NULL',
    'ALTER TABLE site_about_us ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
  ];
  for (const sql of alterQueries) {
    try {
      await db.query(sql);
    } catch {
      // Ignore if already exists on older MySQL versions
    }
  }

  const [rows] = await db.query('SELECT id FROM site_about_us LIMIT 1');
  if (!rows || rows.length === 0) {
    await db.query(
      'INSERT INTO site_about_us (title, is_active, content_json) VALUES (?, 1, ?)',
      ['Salon Management System — Main Profile', JSON.stringify(DEFAULT_ABOUT_US)]
    );
  }
  schemaReady = true;
};

const parseRow = (row) => {
  let content = DEFAULT_ABOUT_US;
  if (row?.content_json) {
    try {
      content = JSON.parse(row.content_json);
    } catch {
      content = DEFAULT_ABOUT_US;
    }
  }
  return {
    id: row.id,
    title: row.title || 'Salon Management System',
    is_active: Boolean(row.is_active),
    content,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

const getPublicAboutUs = async (req, res) => {
  try {
    await ensureAboutUsTable();
    const [rows] = await con
      .promise()
      .query(
        'SELECT id, title, is_active, content_json, created_at, updated_at FROM site_about_us ORDER BY is_active DESC, updated_at DESC, id ASC LIMIT 1'
      );

    const parsed = rows && rows.length > 0 ? parseRow(rows[0]) : { content: DEFAULT_ABOUT_US };
    return res.status(200).json({
      success: true,
      data: parsed.content,
      profile_id: parsed.id || null,
      title: parsed.title || 'Salon Management System',
      updated_at: parsed.updated_at || null,
    });
  } catch (error) {
    console.error('Error fetching About Us content:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load About Us content',
      error: error.message,
    });
  }
};

const listAllAboutUs = async (req, res) => {
  try {
    await ensureAboutUsTable();
    const [rows] = await con
      .promise()
      .query(
        'SELECT id, title, is_active, content_json, created_at, updated_at FROM site_about_us ORDER BY is_active DESC, updated_at DESC, id DESC'
      );

    return res.status(200).json({
      success: true,
      data: (rows || []).map(parseRow),
    });
  } catch (error) {
    console.error('Error listing About Us profiles:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to list About Us profiles',
      error: error.message,
    });
  }
};

const createAboutUs = async (req, res) => {
  try {
    await ensureAboutUsTable();
    const title = String(req.body?.title || '').trim() || 'New Salon About Us';
    const isActive = req.body?.is_active !== undefined ? Boolean(req.body.is_active) : true;
    const payload = req.body?.content || DEFAULT_ABOUT_US;

    if (!payload || typeof payload !== 'object' || !payload.hero) {
      return res.status(400).json({
        success: false,
        message: 'Invalid About Us content payload',
      });
    }

    const db = con.promise();
    if (isActive) {
      await db.query('UPDATE site_about_us SET is_active = 0');
    }

    const userId = req.user?.user_id || null;
    const [result] = await db.query(
      'INSERT INTO site_about_us (title, is_active, content_json, created_by, updated_by) VALUES (?, ?, ?, ?, ?)',
      [title, isActive ? 1 : 0, JSON.stringify(payload), userId, userId]
    );

    return res.status(201).json({
      success: true,
      message: 'New About Us profile created successfully!',
      data: {
        id: result.insertId,
        title,
        is_active: isActive,
        content: payload,
      },
    });
  } catch (error) {
    console.error('Error creating About Us profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create About Us profile',
      error: error.message,
    });
  }
};

const updateAboutUs = async (req, res) => {
  try {
    await ensureAboutUsTable();
    const targetId = req.params?.id ? Number(req.params.id) : null;
    const title = req.body?.title !== undefined ? String(req.body.title).trim() : undefined;
    const isActive = req.body?.is_active !== undefined ? Boolean(req.body.is_active) : undefined;
    const payload = req.body?.content || req.body;

    if (!payload || typeof payload !== 'object' || !payload.hero) {
      return res.status(400).json({
        success: false,
        message: 'Invalid About Us content payload',
      });
    }

    const db = con.promise();
    let rowId = targetId;
    if (!rowId) {
      const [rows] = await db.query('SELECT id FROM site_about_us ORDER BY is_active DESC, id ASC LIMIT 1');
      rowId = rows?.[0]?.id || null;
    }

    if (isActive) {
      await db.query('UPDATE site_about_us SET is_active = 0');
    }

    const updatedBy = req.user?.user_id || null;
    const serialized = JSON.stringify(payload);

    if (rowId) {
      const fields = ['content_json = ?', 'updated_by = ?'];
      const vals = [serialized, updatedBy];
      if (title) {
        fields.push('title = ?');
        vals.push(title);
      }
      if (isActive !== undefined) {
        fields.push('is_active = ?');
        vals.push(isActive ? 1 : 0);
      }
      vals.push(rowId);
      await db.query(`UPDATE site_about_us SET ${fields.join(', ')} WHERE id = ?`, vals);
    } else {
      const [ins] = await db.query(
        'INSERT INTO site_about_us (title, is_active, content_json, created_by, updated_by) VALUES (?, ?, ?, ?, ?)',
        [title || 'Salon Management System', isActive !== undefined ? (isActive ? 1 : 0) : 1, serialized, updatedBy, updatedBy]
      );
      rowId = ins.insertId;
    }

    return res.status(200).json({
      success: true,
      message: 'About Us content updated successfully!',
      data: { id: rowId, title, is_active: isActive, content: payload },
    });
  } catch (error) {
    console.error('Error updating About Us content:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update About Us content',
      error: error.message,
    });
  }
};

const activateAboutUs = async (req, res) => {
  try {
    await ensureAboutUsTable();
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid About Us ID' });
    }
    const db = con.promise();
    await db.query('UPDATE site_about_us SET is_active = 0');
    await db.query('UPDATE site_about_us SET is_active = 1, updated_by = ? WHERE id = ?', [
      req.user?.user_id || null,
      id,
    ]);
    return res.status(200).json({
      success: true,
      message: 'About Us profile published to the public page!',
    });
  } catch (error) {
    console.error('Error activating About Us profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to activate About Us profile',
      error: error.message,
    });
  }
};

const deleteAboutUs = async (req, res) => {
  try {
    await ensureAboutUsTable();
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid About Us ID' });
    }

    const db = con.promise();
    const [existing] = await db.query('SELECT is_active FROM site_about_us WHERE id = ?', [id]);
    await db.query('DELETE FROM site_about_us WHERE id = ?', [id]);

    // If the deleted one was active, promote the most recent remaining entry
    if (existing?.[0]?.is_active) {
      const [remaining] = await db.query(
        'SELECT id FROM site_about_us ORDER BY updated_at DESC, id DESC LIMIT 1'
      );
      if (remaining && remaining.length > 0) {
        await db.query('UPDATE site_about_us SET is_active = 1 WHERE id = ?', [remaining[0].id]);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'About Us profile deleted successfully!',
    });
  } catch (error) {
    console.error('Error deleting About Us profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete About Us profile',
      error: error.message,
    });
  }
};

const uploadAboutImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided',
      });
    }
    const url = `/uploads/about/${req.file.filename}`;
    return res.status(200).json({
      success: true,
      url,
    });
  } catch (error) {
    console.error('Error uploading About Us image:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to upload image',
      error: error.message,
    });
  }
};

module.exports = {
  getPublicAboutUs,
  listAllAboutUs,
  createAboutUs,
  updateAboutUs,
  activateAboutUs,
  deleteAboutUs,
  uploadAboutImage,
  DEFAULT_ABOUT_US,
};
