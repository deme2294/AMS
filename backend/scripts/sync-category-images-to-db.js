require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const db = require('../models/db');
const { ensureCategoryImageColumns } = require('../utils/categoryImageHelper');

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

async function syncCategoryImages() {
  await ensureCategoryImageColumns(db);
  const [rows] = await db.promise().query(
    'SELECT id, category_name, image, image_url, category_image, banner_image FROM service_categories'
  );

  let updatedCount = 0;
  for (const row of rows) {
    const candidate = row.category_image || row.image || row.image_url || row.banner_image;
    if (!candidate || candidate.startsWith('data:') || candidate.startsWith('http')) {
      continue;
    }

    const relPath = candidate.replace(/^\/+/, '');
    const fullPath = path.resolve(__dirname, '..', relPath);
    if (!fs.existsSync(fullPath)) {
      console.warn(`⚠️ Missing local file for category #${row.id} (${row.category_name}): ${fullPath}`);
      continue;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_BY_EXT[ext] || 'image/jpeg';
    const dataUrl = `data:${mime};base64,${fs.readFileSync(fullPath).toString('base64')}`;

    await db.promise().query(
      `UPDATE service_categories
       SET image = ?, image_url = ?, category_image = ?, banner_image = ?
       WHERE id = ?`,
      [dataUrl, dataUrl, dataUrl, dataUrl, row.id]
    );
    await db.promise().query(
      `UPDATE services SET service_image = ? WHERE category_id = ? AND service_image = ?`,
      [dataUrl, row.id, candidate]
    );
    updatedCount++;
    console.log(`✅ Synced image to DB for category #${row.id}: ${row.category_name}`);
  }

  // Also sync services.service_image and services.banner_image
  const [services] = await db.promise().query(
    'SELECT id, service_name, service_image, banner_image FROM services'
  );
  let syncedServices = 0;
  for (const svc of services) {
    let nextServiceImg = svc.service_image;
    let nextBannerImg = svc.banner_image;
    let changed = false;

    for (const [field, val] of [['service_image', svc.service_image], ['banner_image', svc.banner_image]]) {
      if (val && !val.startsWith('data:') && !val.startsWith('http')) {
        const relPath = val.replace(/^\/+/, '');
        const fullPath = path.resolve(__dirname, '..', relPath);
        if (fs.existsSync(fullPath)) {
          const ext = path.extname(fullPath).toLowerCase();
          const mime = MIME_BY_EXT[ext] || 'image/jpeg';
          const dataUrl = `data:${mime};base64,${fs.readFileSync(fullPath).toString('base64')}`;
          if (field === 'service_image') nextServiceImg = dataUrl;
          else nextBannerImg = dataUrl;
          changed = true;
        }
      }
    }

    if (changed) {
      await db.promise().query(
        'UPDATE services SET service_image = ?, banner_image = ? WHERE id = ?',
        [nextServiceImg, nextBannerImg, svc.id]
      );
      syncedServices++;
      console.log(`✅ Synced image to DB for service #${svc.id}: ${svc.service_name}`);
    }
  }

  console.log(`\nDone! Synced ${updatedCount} category image(s) and ${syncedServices} service image(s) to database.`);
  process.exit(0);
}

syncCategoryImages().catch((err) => {
  console.error('❌ Sync failed:', err.message);
  process.exit(1);
});
