/**
 * AMS Enterprise Multi-Branch Safe Migration Runner
 * 
 * Safely executes:
 * 1. Creates new enterprise tables: branches, employee_branch_assignments, branch_services,
 *    inventory_categories, inventory_items, branch_inventory, inventory_transactions,
 *    service_material_requirements, payments, barber_commissions, employee_shifts,
 *    employee_attendance, customer_memberships, loyalty_transactions.
 * 2. Seeds default branches, inventory categories, and stock items.
 * 3. Adds branch_id to existing core tables:
 *    - service_bookings
 *    - queues
 *    - availability_slots
 *    - users
 *    - employees
 * 4. Backfills existing NULL/0 branch_id to 1 (Main Branch HQ).
 * 5. Assigns existing employees to Branch 1 (Main Branch) by default.
 */

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function run() {
    console.log('====================================================');
    console.log(' Starting AMS Enterprise Multi-Branch Migration');
    console.log('====================================================');

    const dbConfig = {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'db_barber',
        multipleStatements: true
    };

    console.log(`Connecting to MySQL database: ${dbConfig.database} on ${dbConfig.host}...`);
    const connection = await mysql.createConnection(dbConfig);
    console.log(' Connected successfully.\n');

    try {
        // Step 1: Run 002_enterprise_multi_branch.sql
        console.log('[Step 1/5] Executing 002_enterprise_multi_branch.sql...');
        const sqlPath = path.join(__dirname, '002_enterprise_multi_branch.sql');
        const sqlContent = fs.readFileSync(sqlPath, 'utf8');
        await connection.query(sqlContent);
        console.log(' Enterprise tables and initial seeds created successfully.\n');

        // Step 2: Helper to add branch_id column safely if not exists
        console.log('[Step 2/5] Checking and adding branch_id to existing core tables...');
        const tablesToAlter = [
            { table: 'service_bookings', col: 'branch_id', def: 'INT(11) DEFAULT 1' },
            { table: 'queues', col: 'branch_id', def: 'INT(11) DEFAULT 1' },
            { table: 'availability_slots', col: 'branch_id', def: 'INT(11) DEFAULT 1' },
            { table: 'employees', col: 'branch_id', def: 'INT(11) DEFAULT 1' },
            { table: 'users', col: 'branch_id', def: 'INT(11) DEFAULT 1' },
        ];

        for (const item of tablesToAlter) {
            const [cols] = await connection.query(
                `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
                [dbConfig.database, item.table, item.col]
            );

            if (cols.length === 0) {
                console.log(` Adding ${item.col} column to table ${item.table}...`);
                await connection.query(`ALTER TABLE \`${item.table}\` ADD COLUMN \`${item.col}\` ${item.def}`);
                console.log(`  Added ${item.col} to ${item.table}.`);
            } else {
                console.log(` Column ${item.col} already exists in ${item.table}.`);
            }
        }
        console.log('');

        // Step 3: Backfill NULL / 0 branch_id to 1
        console.log('[Step 3/5] Backfilling branch_id = 1 (Main Branch HQ) for existing records...');
        for (const item of tablesToAlter) {
            const [res] = await connection.query(
                `UPDATE \`${item.table}\` SET \`${item.col}\` = 1 WHERE \`${item.col}\` IS NULL OR \`${item.col}\` = 0`
            );
            console.log(` Table ${item.table}: updated ${res.affectedRows || 0} rows to branch_id = 1.`);
        }
        console.log('');

        // Step 4: Ensure all existing employees have employee_branch_assignments
        console.log('[Step 4/5] Syncing employee branch assignments...');
        const [employees] = await connection.query('SELECT employee_id FROM employees');
        let assignedCount = 0;
        for (const emp of employees) {
            const [existing] = await connection.query(
                'SELECT id FROM employee_branch_assignments WHERE employee_id = ? AND branch_id = 1',
                [emp.employee_id]
            );
            if (existing.length === 0) {
                await connection.query(
                    'INSERT INTO employee_branch_assignments (employee_id, branch_id, is_primary, commission_rate) VALUES (?, 1, 1, 15.00)',
                    [emp.employee_id]
                );
                assignedCount++;
            }
        }
        console.log(` Assigned ${assignedCount} employees to Main Branch (HQ).\n`);

        // Step 5: Seed initial branch inventory stock for Branches 1, 2, 3
        console.log('[Step 5/5] Initializing stock levels in branch_inventory...');
        const [items] = await connection.query('SELECT id FROM inventory_items');
        const [branches] = await connection.query('SELECT id FROM branches');
        let stockSeeded = 0;

        for (const branch of branches) {
            for (const itm of items) {
                const [exist] = await connection.query(
                    'SELECT id FROM branch_inventory WHERE branch_id = ? AND item_id = ?',
                    [branch.id, itm.id]
                );
                if (exist.length === 0) {
                    const initialQty = branch.id === 1 ? 50 : 25;
                    await connection.query(
                        'INSERT INTO branch_inventory (branch_id, item_id, quantity, reorder_level) VALUES (?, ?, ?, 5.00)',
                        [branch.id, itm.id, initialQty]
                    );
                    stockSeeded++;
                }
            }
        }
        console.log(` Seeded ${stockSeeded} stock records across branches.\n`);

        console.log('====================================================');
        console.log(' AMS Enterprise Multi-Branch Migration COMPLETED SUCCESSFULLY!');
        console.log('====================================================');
    } catch (err) {
        console.error('Migration failed with error:', err);
        process.exitCode = 1;
    } finally {
        await connection.end();
    }
}

run();
