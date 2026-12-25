require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const tidbPool = require('../models/db');
const { ensureCategoryImageColumns } = require('../utils/categoryImageHelper');

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

function resolveLocalUploadToDataUrl(imgPath) {
  if (!imgPath) return null;
  if (imgPath.startsWith('data:') || imgPath.startsWith('http://') || imgPath.startsWith('https://')) {
    return imgPath;
  }
  const relPath = imgPath.replace(/^\/+/, '');
  const fullPath = path.resolve(__dirname, '..', relPath);
  if (!fs.existsSync(fullPath)) return imgPath;
  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME_BY_EXT[ext] || 'image/jpeg';
  return `data:${mime};base64,${fs.readFileSync(fullPath).toString('base64')}`;
}

async function syncLocalMySqlCategoriesToTiDB() {
  let localConn = null;
  try {
    localConn = await mysql.createConnection({
      host: process.env.LOCAL_DB_HOST || 'localhost',
      port: Number(process.env.LOCAL_DB_PORT || 3306),
      user: process.env.LOCAL_DB_USER || 'root',
      password: process.env.LOCAL_DB_PASSWORD || '',
      database: process.env.LOCAL_DB_NAME || 'db_barber',
    });
  } catch (err) {
    console.log(`ℹ️ Local MySQL not reachable (${err.message}). Skipping local MySQL -> TiDB copy.`);
    return 0;
  }

  let copied = 0;
  try {
    const [localCategories] = await localConn.query('SELECT * FROM service_categories ORDER BY id ASC');
    for (const cat of localCategories) {
      const rawImg = cat.category_image || cat.image || cat.image_url || cat.banner_image || null;
      const dataUrlImg = resolveLocalUploadToDataUrl(rawImg);
      const bannerImg = resolveLocalUploadToDataUrl(cat.banner_image) || dataUrlImg;

      const [existing] = await tidbPool.promise().query(
        'SELECT id FROM service_categories WHERE category_name = ?',
        [cat.category_name]
      );

      if (existing.length > 0) {
        await tidbPool.promise().query(
          `UPDATE service_categories
           SET description = COALESCE(?, description),
               image = COALESCE(?, image),
               image_url = COALESCE(?, image_url),
               category_image = COALESCE(?, category_image),
               banner_image = COALESCE(?, banner_image),
               icon = COALESCE(?, icon),
               category_icon = COALESCE(?, category_icon),
               color = COALESCE(?, color),
               sort_order = COALESCE(?, sort_order),
               display_order = COALESCE(?, display_order),
               status = COALESCE(?, status),
               updated_at = NOW()
           WHERE id = ?`,
          [
            cat.description,
            dataUrlImg,
            dataUrlImg,
            dataUrlImg,
            bannerImg,
            cat.icon || cat.category_icon,
            cat.category_icon || cat.icon,
            cat.color,
            cat.sort_order ?? cat.display_order ?? 0,
            cat.display_order ?? cat.sort_order ?? 0,
            cat.status || 'active',
            existing[0].id,
          ]
        );
      } else {
        await tidbPool.promise().query(
          `INSERT INTO service_categories
           (category_name, description, image, image_url, category_image, banner_image, icon, category_icon, color, sort_order, display_order, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
          [
            cat.category_name,
            cat.description || null,
            dataUrlImg,
            dataUrlImg,
            dataUrlImg,
            bannerImg,
            cat.icon || cat.category_icon || 'fa-solid fa-spa',
            cat.category_icon || cat.icon || 'fa-solid fa-spa',
            cat.color || '#7C3AED',
            cat.sort_order ?? cat.display_order ?? 0,
            cat.display_order ?? cat.sort_order ?? 0,
            cat.status || 'active',
          ]
        );
      }
      copied++;
      console.log(`✅ Synced local category -> TiDB: ${cat.category_name}`);
    }
  } finally {
    await localConn.end();
  }
  return copied;
}

async function main() {
  await ensureCategoryImageColumns(tidbPool);

  const copiedCount = await syncLocalMySqlCategoriesToTiDB();

  // Also ensure any existing TiDB category rows with /uploads/... paths are converted to Data URLs
  const [tidbCategories] = await tidbPool.promise().query(
    'SELECT id, category_name, image, image_url, category_image, banner_image FROM service_categories'
  );
  let convertedCount = 0;
  for (const row of tidbCategories) {
    const candidate = row.category_image || row.image || row.image_url || row.banner_image;
    if (!candidate || candidate.startsWith('data:') || candidate.startsWith('http')) continue;
    const dataUrl = resolveLocalUploadToDataUrl(candidate);
    if (dataUrl && dataUrl.startsWith('data:')) {
      await tidbPool.promise().query(
        `UPDATE service_categories
         SET image = ?, image_url = ?, category_image = ?, banner_image = ?
         WHERE id = ?`,
        [dataUrl, dataUrl, dataUrl, dataUrl, row.id]
      );
      convertedCount++;
      console.log(`✅ Converted image to Data URL for TiDB category #${row.id}: ${row.category_name}`);
    }
  }

  console.log(`\n🎉 Sync complete! Local categories synced: ${copiedCount}, TiDB images converted: ${convertedCount}`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Sync failed:', err.message);
  process.exit(1);
});
