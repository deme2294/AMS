const con = require('../models/db');

const DEFAULT_GALLERY_ITEMS = [
  {
    title: 'Effortless Transformation',
    category: 'Hair Styling',
    caption: 'Natural movement, luminous curls, and bespoke salon styling.',
    image_url:
      'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=1200&q=80',
    layout_size: 'featured_tall',
    badge_label: null,
    is_active: 1,
    sort_order: 1,
  },
  {
    title: 'Sharp, Clean Cut',
    category: 'Hair Styling',
    caption: 'Precision layering and effortless movement crafted for every texture.',
    image_url:
      'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: 1,
    sort_order: 2,
  },
  {
    title: 'Bold Expression',
    category: 'Braids & Texture',
    caption: 'Intentional artistry and protective styling with a luminous finish.',
    image_url:
      'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: 1,
    sort_order: 3,
  },
  {
    title: 'Modern Flow',
    category: 'Braids & Texture',
    caption: 'Signature textured waves and modern salon artistry built for confidence.',
    image_url:
      'https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=1400&q=80',
    layout_size: 'trend_wide',
    badge_label: 'TREND',
    is_active: 1,
    sort_order: 4,
  },
  {
    title: 'Luminous Spa Ritual',
    category: 'Spa & Facials',
    caption: 'Restorative facials and botanical hydration in a serene sanctuary.',
    image_url:
      'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: 1,
    sort_order: 5,
  },
  {
    title: 'Luxury Nail Artistry',
    category: 'Pedicure & Manicure',
    caption: 'Delicate gel sculpting and glossy finishes tailored to your style.',
    image_url:
      'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: 1,
    sort_order: 6,
  },
  {
    title: 'Bridal & Glam Radiance',
    category: 'Bridal & Makeup',
    caption: 'Soft-focus editorial glow designed to last from prep to celebration.',
    image_url:
      'https://images.unsplash.com/photo-1522337094846-8a818192de1f?auto=format&fit=crop&w=1000&q=80',
    layout_size: 'standard',
    badge_label: null,
    is_active: 1,
    sort_order: 7,
  },
];

let schemaReady = false;
const ensureGalleryTable = async () => {
  if (schemaReady) return;
  const db = con.promise();
  await db.query(`
    CREATE TABLE IF NOT EXISTS gallery_items (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(180) NOT NULL,
      category VARCHAR(100) NOT NULL DEFAULT 'Salon & Spa',
      caption TEXT NULL,
      image_url TEXT NOT NULL,
      layout_size VARCHAR(40) NOT NULL DEFAULT 'standard',
      badge_label VARCHAR(50) NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 1,
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  for (const sql of [
    "ALTER TABLE gallery_items ADD COLUMN IF NOT EXISTS layout_size VARCHAR(40) NOT NULL DEFAULT 'standard'",
    'ALTER TABLE gallery_items ADD COLUMN IF NOT EXISTS badge_label VARCHAR(50) NULL',
  ]) {
    try {
      await db.query(sql);
    } catch {
      // ignore if already exists
    }
  }

  const [rows] = await db.query('SELECT id FROM gallery_items LIMIT 1');
  if (!rows || rows.length === 0) {
    for (const item of DEFAULT_GALLERY_ITEMS) {
      await db.query(
        'INSERT INTO gallery_items (title, category, caption, image_url, layout_size, badge_label, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          item.title,
          item.category,
          item.caption,
          item.image_url,
          item.layout_size,
          item.badge_label,
          item.is_active,
          item.sort_order,
        ]
      );
    }
  }
  schemaReady = true;
};

const getPublicGallery = async (req, res) => {
  try {
    await ensureGalleryTable();
    const [rows] = await con
      .promise()
      .query(
        'SELECT id, title, category, caption, image_url, layout_size, badge_label, sort_order, created_at FROM gallery_items WHERE is_active = 1 ORDER BY sort_order ASC, id DESC'
      );

    return res.status(200).json({
      success: true,
      data: rows && rows.length > 0 ? rows : DEFAULT_GALLERY_ITEMS,
    });
  } catch (error) {
    console.error('Error fetching public gallery:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load gallery',
      error: error.message,
    });
  }
};

const listAllGallery = async (req, res) => {
  try {
    await ensureGalleryTable();
    const [rows] = await con
      .promise()
      .query(
        'SELECT id, title, category, caption, image_url, layout_size, badge_label, is_active, sort_order, created_at, updated_at FROM gallery_items ORDER BY sort_order ASC, id DESC'
      );
    return res.status(200).json({
      success: true,
      data: (rows || []).map((r) => ({ ...r, is_active: Boolean(r.is_active) })),
    });
  } catch (error) {
    console.error('Error listing gallery items:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to list gallery items',
      error: error.message,
    });
  }
};

const createGalleryItem = async (req, res) => {
  try {
    await ensureGalleryTable();
    const title = String(req.body?.title || '').trim();
    const category = String(req.body?.category || 'Salon & Spa').trim() || 'Salon & Spa';
    const caption = req.body?.caption ? String(req.body.caption).trim() : null;
    const image_url = String(req.body?.image_url || '').trim();
    const layout_size = String(req.body?.layout_size || 'standard').trim() || 'standard';
    const badge_label = req.body?.badge_label ? String(req.body.badge_label).trim() : null;
    const is_active = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : 1;
    const sort_order = Number(req.body?.sort_order) || 1;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }
    if (!image_url) {
      return res.status(400).json({ success: false, message: 'Image URL is required' });
    }

    const [result] = await con
      .promise()
      .query(
        'INSERT INTO gallery_items (title, category, caption, image_url, layout_size, badge_label, is_active, sort_order, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [title, category, caption, image_url, layout_size, badge_label, is_active, sort_order, req.user?.user_id || null]
      );

    return res.status(201).json({
      success: true,
      message: 'Gallery item posted successfully!',
      data: {
        id: result.insertId,
        title,
        category,
        caption,
        image_url,
        layout_size,
        badge_label,
        is_active: Boolean(is_active),
        sort_order,
      },
    });
  } catch (error) {
    console.error('Error creating gallery item:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create gallery item',
      error: error.message,
    });
  }
};

const updateGalleryItem = async (req, res) => {
  try {
    await ensureGalleryTable();
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid gallery item ID' });
    }

    const title = String(req.body?.title || '').trim();
    const category = String(req.body?.category || 'Salon & Spa').trim() || 'Salon & Spa';
    const caption = req.body?.caption ? String(req.body.caption).trim() : null;
    const image_url = String(req.body?.image_url || '').trim();
    const layout_size = String(req.body?.layout_size || 'standard').trim() || 'standard';
    const badge_label = req.body?.badge_label ? String(req.body.badge_label).trim() : null;
    const is_active = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : 1;
    const sort_order = Number(req.body?.sort_order) || 1;

    if (!title || !image_url) {
      return res.status(400).json({ success: false, message: 'Title and Image URL are required' });
    }

    await con
      .promise()
      .query(
        'UPDATE gallery_items SET title = ?, category = ?, caption = ?, image_url = ?, layout_size = ?, badge_label = ?, is_active = ?, sort_order = ? WHERE id = ?',
        [title, category, caption, image_url, layout_size, badge_label, is_active, sort_order, id]
      );

    return res.status(200).json({
      success: true,
      message: 'Gallery item updated successfully!',
    });
  } catch (error) {
    console.error('Error updating gallery item:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update gallery item',
      error: error.message,
    });
  }
};

const deleteGalleryItem = async (req, res) => {
  try {
    await ensureGalleryTable();
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid gallery item ID' });
    }

    await con.promise().query('DELETE FROM gallery_items WHERE id = ?', [id]);
    return res.status(200).json({
      success: true,
      message: 'Gallery item deleted successfully!',
    });
  } catch (error) {
    console.error('Error deleting gallery item:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete gallery item',
      error: error.message,
    });
  }
};

const uploadGalleryImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }
    return res.status(200).json({
      success: true,
      url: `/uploads/gallery/${req.file.filename}`,
    });
  } catch (error) {
    console.error('Error uploading gallery image:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to upload image',
      error: error.message,
    });
  }
};

module.exports = {
  getPublicGallery,
  listAllGallery,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
  uploadGalleryImage,
  DEFAULT_GALLERY_ITEMS,
};
