const con = require('../models/db');

const DEFAULT_HERO_SLIDES = [
  {
    title: 'Modern Salon & Styling Studio',
    image_url:
      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1600&q=80',
    is_active: 1,
    sort_order: 1,
  },
  {
    title: 'Luxury Spa & Relaxation Lounge',
    image_url:
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1600&q=80',
    is_active: 1,
    sort_order: 2,
  },
  {
    title: 'Precision Hair & Beauty Care',
    image_url:
      'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1600&q=80',
    is_active: 1,
    sort_order: 3,
  },
];

let schemaReady = false;
const ensureHeroTable = async () => {
  if (schemaReady) return;
  const db = con.promise();
  await db.query(`
    CREATE TABLE IF NOT EXISTS homepage_hero_banners (
      id INT PRIMARY KEY AUTO_INCREMENT,
      title VARCHAR(180) NOT NULL DEFAULT 'Salon Hero Photo',
      image_url TEXT NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 1,
      created_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [rows] = await db.query('SELECT id FROM homepage_hero_banners LIMIT 1');
  if (!rows || rows.length === 0) {
    for (const slide of DEFAULT_HERO_SLIDES) {
      await db.query(
        'INSERT INTO homepage_hero_banners (title, image_url, is_active, sort_order) VALUES (?, ?, ?, ?)',
        [slide.title, slide.image_url, slide.is_active, slide.sort_order]
      );
    }
  }
  schemaReady = true;
};

const getPublicHeroBanners = async (req, res) => {
  try {
    await ensureHeroTable();
    const [rows] = await con
      .promise()
      .query(
        'SELECT id, title, image_url, sort_order FROM homepage_hero_banners WHERE is_active = 1 ORDER BY sort_order ASC, id DESC'
      );

    return res.status(200).json({
      success: true,
      data: rows && rows.length > 0 ? rows : DEFAULT_HERO_SLIDES,
    });
  } catch (error) {
    console.error('Error fetching public hero banners:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load homepage hero banners',
      error: error.message,
    });
  }
};

const listAllHeroBanners = async (req, res) => {
  try {
    await ensureHeroTable();
    const [rows] = await con
      .promise()
      .query(
        'SELECT id, title, image_url, is_active, sort_order, created_at, updated_at FROM homepage_hero_banners ORDER BY sort_order ASC, id DESC'
      );
    return res.status(200).json({
      success: true,
      data: (rows || []).map((r) => ({ ...r, is_active: Boolean(r.is_active) })),
    });
  } catch (error) {
    console.error('Error listing hero banners:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to list homepage hero banners',
      error: error.message,
    });
  }
};

const createHeroBanner = async (req, res) => {
  try {
    await ensureHeroTable();
    const title = String(req.body?.title || '').trim() || 'Salon Hero Photo';
    const image_url = String(req.body?.image_url || '').trim();
    const is_active = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : 1;
    const sort_order = Number(req.body?.sort_order) || 1;

    if (!image_url) {
      return res.status(400).json({ success: false, message: 'Image URL is required' });
    }

    const [result] = await con
      .promise()
      .query(
        'INSERT INTO homepage_hero_banners (title, image_url, is_active, sort_order, created_by) VALUES (?, ?, ?, ?, ?)',
        [title, image_url, is_active, sort_order, req.user?.user_id || null]
      );

    return res.status(201).json({
      success: true,
      message: 'Homepage background photo added successfully!',
      data: { id: result.insertId, title, image_url, is_active: Boolean(is_active), sort_order },
    });
  } catch (error) {
    console.error('Error creating hero banner:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create homepage background photo',
      error: error.message,
    });
  }
};

const updateHeroBanner = async (req, res) => {
  try {
    await ensureHeroTable();
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid banner ID' });
    }

    const title = String(req.body?.title || '').trim() || 'Salon Hero Photo';
    const image_url = String(req.body?.image_url || '').trim();
    const is_active = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : 1;
    const sort_order = Number(req.body?.sort_order) || 1;

    if (!image_url) {
      return res.status(400).json({ success: false, message: 'Image URL is required' });
    }

    await con
      .promise()
      .query(
        'UPDATE homepage_hero_banners SET title = ?, image_url = ?, is_active = ?, sort_order = ? WHERE id = ?',
        [title, image_url, is_active, sort_order, id]
      );

    return res.status(200).json({
      success: true,
      message: 'Homepage background photo updated successfully!',
    });
  } catch (error) {
    console.error('Error updating hero banner:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update homepage background photo',
      error: error.message,
    });
  }
};

const deleteHeroBanner = async (req, res) => {
  try {
    await ensureHeroTable();
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid banner ID' });
    }
    await con.promise().query('DELETE FROM homepage_hero_banners WHERE id = ?', [id]);
    return res.status(200).json({
      success: true,
      message: 'Homepage background photo deleted successfully!',
    });
  } catch (error) {
    console.error('Error deleting hero banner:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete homepage background photo',
      error: error.message,
    });
  }
};

const uploadHeroImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }
    return res.status(200).json({
      success: true,
      url: `/uploads/hero/${req.file.filename}`,
    });
  } catch (error) {
    console.error('Error uploading hero image:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to upload image',
      error: error.message,
    });
  }
};

module.exports = {
  getPublicHeroBanners,
  listAllHeroBanners,
  createHeroBanner,
  updateHeroBanner,
  deleteHeroBanner,
  uploadHeroImage,
  DEFAULT_HERO_SLIDES,
};
