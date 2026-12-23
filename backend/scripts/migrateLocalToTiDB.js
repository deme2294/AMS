const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const LOCAL_CONFIG = {
  host: '127.0.0.1',
  port: 3306,
  user: 'root',
  password: '',
  database: 'db_barber',
  charset: 'utf8mb4',
};

const caPath = path.resolve(__dirname, '..', 'certs', 'isrgrootx1.pem');
const TIDB_CONFIG = {
  host: process.env.DB_HOST || 'gateway01.ap-northeast-1.prod.aws.tidbcloud.com',
  port: parseInt(process.env.DB_PORT || '4000', 10),
  user: process.env.DB_USER || '3WCvfBSYZwjUFig.root',
  password: process.env.DB_PASSWORD || '00UUOmRcjNt0Eutg',
  database: process.env.DB_NAME || 'db_barber',
  charset: 'utf8mb4',
  ssl: {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true,
    ...(fs.existsSync(caPath) ? { ca: fs.readFileSync(caPath) } : {}),
  },
};

const sanitizeCreateSql = (sql, { stripFk = false } = {}) => {
  let out = sql
    .replace(/CREATE TABLE /i, 'CREATE TABLE IF NOT EXISTS ')
    .replace(/utf8mb4_0900_ai_ci/gi, 'utf8mb4_general_ci')
    .replace(/utf8mb4_unicode_520_ci/gi, 'utf8mb4_general_ci')
    .replace(/\s+ROW_FORMAT=\w+/gi, '')
    .replace(/GENERATED ALWAYS AS \([^)]+\) (VIRTUAL|STORED)/gi, '');
  if (stripFk) {
    out = out.replace(/,\s*CONSTRAINT\s+`[^`]+`\s+FOREIGN KEY\s*\([^)]+\)\s+REFERENCES\s+`[^`]+`\s*\([^)]+\)(\s+ON\s+(DELETE|UPDATE)\s+(CASCADE|SET NULL|RESTRICT|NO ACTION))*/gi, '');
  }
  return out;
};

async function main() {
  let localConn;
  let tidbConn;
  try {
    console.log('🔌 Connecting to Local MySQL (127.0.0.1:3306/db_barber)...');
    localConn = await mysql.createConnection(LOCAL_CONFIG);

    console.log(`☁️ Connecting to TiDB Cloud (${TIDB_CONFIG.host}:${TIDB_CONFIG.port}/${TIDB_CONFIG.database})...`);
    const { database, ...tidbNoDb } = TIDB_CONFIG;
    const initConn = await mysql.createConnection(tidbNoDb);
    await initConn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\``);
    await initConn.end();

    tidbConn = await mysql.createConnection(TIDB_CONFIG);
    await tidbConn.query('SET FOREIGN_KEY_CHECKS = 0');

    const [tableRows] = await localConn.query('SHOW TABLES');
    const tables = tableRows.map((r) => Object.values(r)[0]);
    console.log(`📦 Found ${tables.length} tables in local db_barber.`);

    const summary = [];
    const recreateSet = new Set([
      'service_bookings',
      'availability_slots',
      'employees',
      'service_categories',
      'services',
      'booking_reviews',
      'booking_workflow_history',
      'queues',
      'service_ratings',
      'service_reviews',
    ]);

    for (const table of tables) {
      try {
        const [createRows] = await localConn.query(`SHOW CREATE TABLE \`${table}\``);
        const rawCreate = createRows[0]['Create Table'];

        if (recreateSet.has(table)) {
          await tidbConn.query(`DROP TABLE IF EXISTS \`${table}\``);
        }

        try {
          await tidbConn.query(sanitizeCreateSql(rawCreate));
        } catch (createErr) {
          if (String(createErr.message).includes('foreign key constraint')) {
            await tidbConn.query(sanitizeCreateSql(rawCreate, { stripFk: true }));
          } else {
            throw createErr;
          }
        }

        const [rows] = await localConn.query(`SELECT * FROM \`${table}\``);
        if (rows.length > 0) {
          const cols = Object.keys(rows[0]);
          const colList = cols.map((c) => `\`${c}\``).join(', ');
          const batchSize = 50;
          for (let i = 0; i < rows.length; i += batchSize) {
            const batch = rows.slice(i, i + batchSize);
            const placeholders = batch
              .map(() => `(${cols.map(() => '?').join(', ')})`)
              .join(', ');
            const values = [];
            for (const row of batch) {
              for (const c of cols) values.push(row[c]);
            }
            await tidbConn.query(
              `INSERT IGNORE INTO \`${table}\` (${colList}) VALUES ${placeholders}`,
              values
            );
          }
        }

        const [[tidbCount]] = await tidbConn.query(`SELECT COUNT(*) AS cnt FROM \`${table}\``);
        summary.push({ table, local: rows.length, tidb: tidbCount.cnt, status: 'OK' });
        console.log(`  ✅ ${table}: local=${rows.length}, tidb=${tidbCount.cnt}`);
      } catch (tableErr) {
        summary.push({ table, local: '?', tidb: '?', status: `ERR: ${tableErr.message}` });
        console.error(`  ❌ ${table}: ${tableErr.message}`);
      }
    }

    await tidbConn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('\n🎉 Migration complete! Total tables processed:', summary.length);
  } finally {
    if (localConn) await localConn.end().catch(() => {});
    if (tidbConn) await tidbConn.end().catch(() => {});
  }
}

main().catch((err) => {
  console.error('Fatal migration error:', err);
  process.exit(1);
});
