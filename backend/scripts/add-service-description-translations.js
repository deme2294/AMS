/**
 * Migration Script: Add localized description columns to services table
 * Run: node scripts/add-service-description-translations.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'db_barber',
};

const COLUMNS = [
  { name: 'description_am', after: 'description' },
  { name: 'description_om', after: 'description_am' },
  { name: 'description_ti', after: 'description_om' },
];

async function run() {
  const connection = await mysql.createConnection(config);
  console.log('✅ Connected to database:', config.database);

  try {
    for (const col of COLUMNS) {
      const [existing] = await connection.query(
        `SHOW COLUMNS FROM services LIKE ?`,
        [col.name]
      );
      if (existing.length === 0) {
        await connection.query(
          `ALTER TABLE services ADD COLUMN ${col.name} TEXT NULL AFTER ${col.after}`
        );
        console.log(`✅ Added column ${col.name} to services`);
      } else {
        console.log(`ℹ️ Column ${col.name} already exists`);
      }
    }
  } catch (err) {
    console.error('❌ Migration error:', err.message);
    process.exitCode = 1;
  } finally {
    await connection.end();
  }
}

run();
