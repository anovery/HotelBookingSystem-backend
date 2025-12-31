/**
 * Dynamic Demo Data Generator
 * Generates demo data based on current date for better testing
 * Also saves the generated SQL to sql/generated_demo_data.sql
 */

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Helper function to format date for MySQL
function formatDate(date) {
    return date.toISOString().slice(0, 19).replace('T', ' ');
}

// Helper function to add days to a date
function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

// Set time to 12:00 (standard check-in/out time)
function setNoon(date) {
    const result = new Date(date);
    result.setHours(12, 0, 0, 0);
    return result;
}

async function generateDemoData() {
    console.log('=== Demo Data Generator ===\n');

    const today = new Date();
    const todayNoon = setNoon(today);

    console.log('Current date:', today.toLocaleDateString());
    console.log('');

    const connectionConfig = {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'hotel_booking',
        multipleStatements: true,
    };

    // Generate orders with various statuses based on current date
    const orders = [
        // Past completed orders (checked-out)
        {
            staff_id: 3, cabin_id: 1, customer_id: 1,
            check_in: addDays(todayNoon, -5), check_out: addDays(todayNoon, -3),
            status: 'checked-out', remarks: '已完成订单'
        },
        {
            staff_id: 2, cabin_id: 3, customer_id: 2,
            check_in: addDays(todayNoon, -4), check_out: addDays(todayNoon, -2),
            status: 'checked-out', remarks: '已完成订单'
        },
        {
            staff_id: 3, cabin_id: 5, customer_id: 3,
            check_in: addDays(todayNoon, -3), check_out: addDays(todayNoon, -1),
            status: 'checked-out', remarks: '已完成订单'
        },

        // Currently checked-in (staying now)
        {
            staff_id: 3, cabin_id: 2, customer_id: 4,
            check_in: addDays(todayNoon, -1), check_out: addDays(todayNoon, 1),
            status: 'checked-in', remarks: '在住客人-明天退房'
        },
        {
            staff_id: 8, cabin_id: 6, customer_id: 5,
            check_in: addDays(todayNoon, -2), check_out: addDays(todayNoon, 2),
            status: 'checked-in', remarks: '在住客人-长住'
        },
        {
            staff_id: 3, cabin_id: 11, customer_id: 6,
            check_in: todayNoon, check_out: addDays(todayNoon, 3),
            status: 'checked-in', remarks: '今日入住'
        },

        // Today check-in (reserved, waiting)
        {
            staff_id: null, cabin_id: 7, customer_id: 7,
            check_in: todayNoon, check_out: addDays(todayNoon, 2),
            status: 'reserved', remarks: '今日待入住'
        },
        {
            staff_id: null, cabin_id: 9, customer_id: 8,
            check_in: todayNoon, check_out: addDays(todayNoon, 1),
            status: 'reserved', remarks: '今日待入住-单晚'
        },

        // Future reservations
        {
            staff_id: null, cabin_id: 1, customer_id: 9,
            check_in: addDays(todayNoon, 2), check_out: addDays(todayNoon, 4),
            status: 'reserved', remarks: '未来预订'
        },
        {
            staff_id: null, cabin_id: 10, customer_id: 10,
            check_in: addDays(todayNoon, 3), check_out: addDays(todayNoon, 5),
            status: 'reserved', remarks: '未来预订-周末'
        },
        {
            staff_id: null, cabin_id: 12, customer_id: 1,
            check_in: addDays(todayNoon, 5), check_out: addDays(todayNoon, 7),
            status: 'reserved', remarks: '未来预订-回头客'
        },

        // Cancelled order
        {
            staff_id: null, cabin_id: 8, customer_id: 3,
            check_in: addDays(todayNoon, 1), check_out: addDays(todayNoon, 2),
            status: 'cancelled', remarks: '客户取消'
        },
    ];

    // Build SQL statements
    let sqlStatements = [];
    sqlStatements.push('-- =============================================');
    sqlStatements.push('-- Generated Demo Data');
    sqlStatements.push('-- Generated at: ' + today.toISOString());
    sqlStatements.push('-- =============================================');
    sqlStatements.push('');
    sqlStatements.push('SET FOREIGN_KEY_CHECKS = 0;');
    sqlStatements.push('');
    sqlStatements.push('-- Clear existing orders');
    sqlStatements.push('DELETE FROM Orders;');
    sqlStatements.push('UPDATE Cabins SET Is_Booked = 0;');
    sqlStatements.push('');
    sqlStatements.push('-- Insert demo orders');

    const orderInserts = [];
    const cabinUpdates = new Set();

    for (const order of orders) {
        const checkInDays = Math.ceil((order.check_out - order.check_in) / (1000 * 60 * 60 * 24));
        const price = checkInDays * (200 + Math.floor(Math.random() * 100));
        const guestCount = Math.floor(Math.random() * 3) + 1;

        const staffIdStr = order.staff_id === null ? 'NULL' : order.staff_id;

        orderInserts.push(
            `(${staffIdStr}, ${order.cabin_id}, ${order.customer_id}, NOW(), ${guestCount}, ` +
            `'${formatDate(order.check_in)}', '${formatDate(order.check_out)}', ` +
            `${price}, ${checkInDays}, '${order.status}', '${order.remarks}')`
        );

        if (['reserved', 'checked-in'].includes(order.status)) {
            cabinUpdates.add(order.cabin_id);
        }
    }

    sqlStatements.push('INSERT INTO Orders (Staff_ID, Cabin_ID, Customer_ID, Order_Time, Guest_Count,');
    sqlStatements.push('  Earliest_Check_in_time, Latest_Check_Out_time, Price, Check_in_days, Order_Status, Remarks)');
    sqlStatements.push('VALUES');
    sqlStatements.push(orderInserts.join(',\n'));
    sqlStatements.push(';');
    sqlStatements.push('');

    sqlStatements.push('-- Update cabin booked status');
    for (const cabinId of cabinUpdates) {
        sqlStatements.push(`UPDATE Cabins SET Is_Booked = 1 WHERE Cabin_ID = ${cabinId};`);
    }
    sqlStatements.push('');
    sqlStatements.push('SET FOREIGN_KEY_CHECKS = 1;');

    const sqlContent = sqlStatements.join('\n');

    // Save SQL to file
    const sqlFilePath = path.join(__dirname, '..', 'sql', 'generated_demo_data.sql');
    fs.writeFileSync(sqlFilePath, sqlContent, 'utf8');
    console.log('SQL saved to: sql/generated_demo_data.sql\n');

    // Execute in database
    let connection;
    try {
        connection = await mysql.createConnection(connectionConfig);
        console.log('Connected to database\n');

        console.log('Executing SQL...');
        await connection.query('SET FOREIGN_KEY_CHECKS = 0');
        await connection.query('DELETE FROM Orders');
        await connection.query('UPDATE Cabins SET Is_Booked = 0');

        for (const order of orders) {
            const checkInDays = Math.ceil((order.check_out - order.check_in) / (1000 * 60 * 60 * 24));
            const price = checkInDays * (200 + Math.floor(Math.random() * 100));

            await connection.query(`
        INSERT INTO Orders (Staff_ID, Cabin_ID, Customer_ID, Order_Time, Guest_Count, 
          Earliest_Check_in_time, Latest_Check_Out_time, Price, Check_in_days, Order_Status, Remarks)
        VALUES (?, ?, ?, NOW(), ?, ?, ?, ?, ?, ?, ?)
      `, [
                order.staff_id, order.cabin_id, order.customer_id,
                Math.floor(Math.random() * 3) + 1,
                formatDate(order.check_in), formatDate(order.check_out),
                price, checkInDays, order.status, order.remarks
            ]);

            if (['reserved', 'checked-in'].includes(order.status)) {
                await connection.query('UPDATE Cabins SET Is_Booked = 1 WHERE Cabin_ID = ?', [order.cabin_id]);
            }
        }

        await connection.query('SET FOREIGN_KEY_CHECKS = 1');

        // Display summary
        console.log('\nGenerated orders summary:\n');

        const [checkedOut] = await connection.query("SELECT COUNT(*) as count FROM Orders WHERE Order_Status = 'checked-out'");
        const [checkedIn] = await connection.query("SELECT COUNT(*) as count FROM Orders WHERE Order_Status = 'checked-in'");
        const [reserved] = await connection.query("SELECT COUNT(*) as count FROM Orders WHERE Order_Status = 'reserved'");
        const [cancelled] = await connection.query("SELECT COUNT(*) as count FROM Orders WHERE Order_Status = 'cancelled'");

        console.log('  - checked-out (past):     ', checkedOut[0].count);
        console.log('  - checked-in (current):   ', checkedIn[0].count);
        console.log('  - reserved (future):      ', reserved[0].count);
        console.log('  - cancelled:              ', cancelled[0].count);

        const [todayCheckins] = await connection.query(`
      SELECT COUNT(*) as count FROM Orders 
      WHERE DATE(Earliest_Check_in_time) = CURDATE() 
      AND Order_Status IN ('reserved', 'checked-in')
    `);
        const [todayCheckouts] = await connection.query(`
      SELECT COUNT(*) as count FROM Orders 
      WHERE DATE(Latest_Check_Out_time) = CURDATE() 
      AND Order_Status = 'checked-in'
    `);

        console.log('\nToday\'s activity:');
        console.log('  - Pending check-ins:      ', todayCheckins[0].count);
        console.log('  - Pending check-outs:     ', todayCheckouts[0].count);

        console.log('\n=== Demo Data Generation Complete ===\n');

    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

generateDemoData();
