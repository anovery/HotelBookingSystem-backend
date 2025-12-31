const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function initDatabase() {
    console.log('=== Hotel Booking System Database Init ===\n');

    const connectionConfig = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true,
    };

    const dbName = process.env.DB_NAME || 'hotel_booking';
    const sqlDir = path.join(__dirname, '..', 'sql');

    let connection;

    try {
        // 1. Connect to MySQL
        console.log('1. Connecting to MySQL...');
        connection = await mysql.createConnection(connectionConfig);
        console.log('   [OK] Connected\n');

        // 2. Create database if not exists
        console.log('2. Creating database ' + dbName + '...');
        await connection.query('CREATE DATABASE IF NOT EXISTS `' + dbName + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
        console.log('   [OK] Database created\n');

        // 3. Use the database
        console.log('3. Switching to database ' + dbName + '...');
        await connection.query('USE `' + dbName + '`');
        console.log('   [OK] Switched\n');

        // 4. Execute create tables SQL
        console.log('4. Executing create_tables.sql...');
        const createTablesSql = fs.readFileSync(
            path.join(sqlDir, 'create_tables.sql'),
            'utf8'
        );
        await connection.query(createTablesSql);
        console.log('   [OK] Tables and views created\n');

        // 5. Execute advanced features SQL (triggers and stored procedures)
        console.log('5. Creating triggers and stored procedures...');
        const advancedSql = fs.readFileSync(
            path.join(sqlDir, 'advanced_features.sql'),
            'utf8'
        );

        // Split by procedure/trigger and execute separately
        const statements = advancedSql
            .split(/(?=DROP TRIGGER|DROP PROCEDURE|CREATE TRIGGER|CREATE PROCEDURE)/gi)
            .filter(s => s.trim().length > 0);

        for (const stmt of statements) {
            const trimmed = stmt.trim();
            if (trimmed.startsWith('--') || trimmed.length === 0) continue;
            try {
                await connection.query(trimmed);
            } catch (err) {
                // Ignore drop errors if object doesn't exist
                if (!err.message.includes('does not exist')) {
                    console.log('   [WARN] ' + err.message.substring(0, 50) + '...');
                }
            }
        }
        console.log('   [OK] Advanced features created\n');

        // 6. Insert example data
        console.log('6. Inserting example data...');
        const exampleDataSql = fs.readFileSync(
            path.join(sqlDir, 'example_generate.sql'),
            'utf8'
        );
        await connection.query(exampleDataSql);
        console.log('   [OK] Example data inserted\n');

        // 7. Verify data
        console.log('7. Verifying data...');
        const [staffCount] = await connection.query('SELECT COUNT(*) as count FROM Staff');
        const [cabinCount] = await connection.query('SELECT COUNT(*) as count FROM Cabins');
        const [customerCount] = await connection.query('SELECT COUNT(*) as count FROM Customers');
        const [orderCount] = await connection.query('SELECT COUNT(*) as count FROM Orders');
        const [noticeCount] = await connection.query('SELECT COUNT(*) as count FROM Notices');

        console.log('   - Staff: ' + staffCount[0].count + ' rows');
        console.log('   - Cabins: ' + cabinCount[0].count + ' rows');
        console.log('   - Customers: ' + customerCount[0].count + ' rows');
        console.log('   - Orders: ' + orderCount[0].count + ' rows');
        console.log('   - Notices: ' + noticeCount[0].count + ' rows');
        console.log('   [OK] Data verified\n');

        // 8. Verify advanced features
        console.log('8. Verifying advanced features...');
        try {
            const [procs] = await connection.query("SHOW PROCEDURE STATUS WHERE Db = ?", [dbName]);
            console.log('   - Stored procedures: ' + procs.length);
            const [triggers] = await connection.query("SHOW TRIGGERS FROM `" + dbName + "`");
            console.log('   - Triggers: ' + triggers.length);
            const [views] = await connection.query("SELECT TABLE_NAME FROM information_schema.VIEWS WHERE TABLE_SCHEMA = ?", [dbName]);
            console.log('   - Views: ' + views.length);
        } catch (err) {
            console.log('   [WARN] Could not verify advanced features');
        }
        console.log('   [OK] Verified\n');

        // 9. Create date-related views and events
        console.log('9. Creating date system features...');
        try {
            const eventsSql = fs.readFileSync(
                path.join(sqlDir, 'events.sql'),
                'utf8'
            );

            // Split and execute view/event statements
            const eventStatements = eventsSql
                .split(/(?=DROP VIEW|DROP EVENT|CREATE VIEW|CREATE EVENT)/gi)
                .filter(s => s.trim().length > 0 && !s.trim().startsWith('--'));

            for (const stmt of eventStatements) {
                const trimmed = stmt.trim();
                if (trimmed.length === 0) continue;
                try {
                    await connection.query(trimmed);
                } catch (err) {
                    if (!err.message.includes('does not exist')) {
                        console.log('   [WARN] ' + err.message.substring(0, 60) + '...');
                    }
                }
            }

            // Enable event scheduler
            try {
                await connection.query('SET GLOBAL event_scheduler = ON');
                console.log('   [OK] Event scheduler enabled');
            } catch (err) {
                console.log('   [WARN] Could not enable event scheduler - run manually: SET GLOBAL event_scheduler = ON');
            }

            console.log('   [OK] Date system features created\n');
        } catch (err) {
            console.log('   [WARN] Could not create date features: ' + err.message);
            console.log('   Run sql/events.sql in Navicat manually\n');
        }

        console.log('=== Database Init Complete ===');
        console.log('\nAvailable commands:');
        console.log('  npm start              - Start the server');
        console.log('  npm run generate-data  - Generate demo data based on current date\n');

    } catch (error) {
        console.error('\n[ERROR] Init failed: ' + error.message);
        console.error('\nPlease check:');
        console.error('  1. MySQL service is running');
        console.error('  2. .env file has correct database config');
        console.error('  3. Database user has CREATE DATABASE permission');
        console.error('\nIf triggers/procedures fail, run advanced_features.sql in Navicat manually.');
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

initDatabase();
