const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function run() {
    console.log('====================================================');
    console.log(' Starting AMS 003 Salon Enterprise Modules Migration');
    console.log('====================================================');

    const dbConfig = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'db_barber',
        multipleStatements: true
    };

    console.log(`Connecting to database ${dbConfig.database}...`);
    const connection = await mysql.createConnection(dbConfig);
    console.log('Connected successfully.');

    try {
        const sqlPath = path.join(__dirname, '003_salon_enterprise_modules.sql');
        const sqlContent = fs.readFileSync(sqlPath, 'utf8');
        await connection.query(sqlContent);
        console.log('003_salon_enterprise_modules.sql executed successfully.');

        // Verify newly created tables
        const [tables] = await connection.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = ? 
              AND table_name IN ('pos_orders', 'pos_order_items', 'notification_logs', 'marketing_campaigns', 'blog_posts')
        `, [dbConfig.database]);

        console.log('\nVerified tables created:');
        tables.forEach(t => console.log(` - ${t.TABLE_NAME || t.table_name}`));

        console.log('\nMigration completed successfully with 0 errors.');
    } catch (err) {
        console.error('Migration failed:', err);
        process.exitCode = 1;
    } finally {
        await connection.end();
    }
}

run();
