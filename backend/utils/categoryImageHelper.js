const fs = require('fs');

let columnsEnsured = false;

/**
 * Ensures image columns on service_categories and services can store Data URLs
 * so uploaded category images persist across local and deployed (Render/Vercel) environments.
 */
async function ensureCategoryImageColumns(db) {
  if (columnsEnsured) return;
  const statements = [
    'ALTER TABLE service_categories MODIFY COLUMN image LONGTEXT NULL',
    'ALTER TABLE service_categories MODIFY COLUMN image_url LONGTEXT NULL',
    'ALTER TABLE service_categories MODIFY COLUMN category_image LONGTEXT NULL',
    'ALTER TABLE service_categories MODIFY COLUMN banner_image LONGTEXT NULL',
    'ALTER TABLE services MODIFY COLUMN service_image LONGTEXT NULL',
    'ALTER TABLE services MODIFY COLUMN banner_image LONGTEXT NULL',
    'ALTER TABLE service_packages MODIFY COLUMN package_image LONGTEXT NULL',
  ];

  for (const sql of statements) {
    try {
      await db.promise().query(sql);
    } catch (err) {
      // Ignore if column doesn't exist in a partial schema; log only unexpected issues
      if (!String(err.message || '').includes('Unknown column')) {
        console.warn('[categoryImageHelper] Column alter warning:', err.message);
      }
    }
  }
  columnsEnsured = true;
}

/**
 * Converts a multer uploaded file (disk or memory) to a base64 Data URL.
 */
function fileToDataUrl(file) {
  if (!file) return null;
  try {
    const buffer = file.buffer || (file.path && fs.existsSync(file.path) ? fs.readFileSync(file.path) : null);
    if (!buffer) return null;
    const mime = file.mimetype || 'image/jpeg';
    return `data:${mime};base64,${buffer.toString('base64')}`;
  } catch (err) {
    console.warn('[categoryImageHelper] Failed to encode uploaded file:', err.message);
    return null;
  }
}

module.exports = {
  ensureCategoryImageColumns,
  fileToDataUrl,
};
