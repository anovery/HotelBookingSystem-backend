const { pool } = require('../config/db');

// Get all orders
exports.getAllOrders = async (req, res) => {
    try {
        const [rows] = await pool.query(`
      SELECT 
        o.Order_ID as id,
        o.Staff_ID as staff_id,
        o.Cabin_ID as cabin_id,
        o.Customer_ID as customer_id,
        o.Order_Time as order_time,
        o.Guest_Count as guest_count,
        o.Earliest_Check_in_time as earliest_check_in_time,
        o.Latest_Check_Out_time as latest_check_out_time,
        o.Price as price,
        o.Check_in_days as check_in_days,
        o.Order_Status as status,
        o.Remarks as remarks
      FROM Orders o
      ORDER BY o.Order_Time DESC
    `);
        res.json(rows);
    } catch (error) {
        console.error('Get orders error:', error);
        res.status(500).json({ error: 'Failed to get orders', message: error.message });
    }
};

// Get orders by customer
exports.getOrdersByCustomer = async (req, res) => {
    try {
        const { customerId } = req.params;
        const [rows] = await pool.query(`
      SELECT 
        o.Order_ID as id,
        o.Staff_ID as staff_id,
        o.Cabin_ID as cabin_id,
        o.Customer_ID as customer_id,
        o.Order_Time as order_time,
        o.Guest_Count as guest_count,
        o.Earliest_Check_in_time as earliest_check_in_time,
        o.Latest_Check_Out_time as latest_check_out_time,
        o.Price as price,
        o.Check_in_days as check_in_days,
        o.Order_Status as status,
        o.Remarks as remarks
      FROM Orders o
      WHERE o.Customer_ID = ?
      ORDER BY o.Order_Time DESC
    `, [customerId]);
        res.json(rows);
    } catch (error) {
        console.error('Get customer orders error:', error);
        res.status(500).json({ error: 'Failed to get customer orders', message: error.message });
    }
};

// Create order using stored procedure
exports.createOrder = async (req, res) => {
    try {
        const { cabin_id, customer_id, guest_count, earliest_check_in_time, latest_check_out_time, price, check_in_days, remarks } = req.body;

        // Try to call stored procedure, fallback to direct SQL if not available
        try {
            await pool.query(
                'CALL sp_create_booking(?, ?, ?, ?, ?, ?, ?, ?, @order_id, @result)',
                [cabin_id, customer_id, guest_count, earliest_check_in_time, latest_check_out_time, price, check_in_days || 1, remarks || '']
            );

            const [[output]] = await pool.query('SELECT @order_id as order_id, @result as result');

            if (output.result !== 'Success') {
                const errorMessages = {
                    'RoomNotFound': 'Room not found',
                    'RoomNotAvailable': 'Room not available',
                    'RoomBooked': 'Room already booked',
                    'Error': 'Database error'
                };
                return res.status(400).json({ error: errorMessages[output.result] || output.result });
            }

            res.status(201).json({
                id: output.order_id,
                cabin_id,
                customer_id,
                guest_count,
                earliest_check_in_time,
                latest_check_out_time,
                price,
                check_in_days,
                status: 'reserved',
                remarks,
                order_time: new Date().toISOString()
            });
        } catch (spError) {
            // Stored procedure not available, use direct SQL with transaction
            console.log('Stored procedure not available, using direct SQL');
            const connection = await pool.getConnection();
            try {
                await connection.beginTransaction();

                const [cabins] = await connection.query(
                    'SELECT Is_Available, Is_Booked FROM Cabins WHERE Cabin_ID = ? FOR UPDATE',
                    [cabin_id]
                );

                if (cabins.length === 0) {
                    await connection.rollback();
                    return res.status(404).json({ error: 'Room not found' });
                }
                if (!cabins[0].Is_Available) {
                    await connection.rollback();
                    return res.status(400).json({ error: 'Room not available' });
                }

                const [result] = await connection.query(
                    `INSERT INTO Orders (Cabin_ID, Customer_ID, Order_Time, Guest_Count, Earliest_Check_in_time, Latest_Check_Out_time, Price, Check_in_days, Order_Status, Remarks)
           VALUES (?, ?, NOW(), ?, ?, ?, ?, ?, 'reserved', ?)`,
                    [cabin_id, customer_id, guest_count, earliest_check_in_time, latest_check_out_time, price, check_in_days || 1, remarks || '']
                );

                await connection.query('UPDATE Cabins SET Is_Booked = 1 WHERE Cabin_ID = ?', [cabin_id]);
                await connection.commit();

                res.status(201).json({
                    id: result.insertId,
                    cabin_id,
                    customer_id,
                    guest_count,
                    earliest_check_in_time,
                    latest_check_out_time,
                    price,
                    check_in_days,
                    status: 'reserved',
                    remarks,
                    order_time: new Date().toISOString()
                });
            } catch (err) {
                await connection.rollback();
                throw err;
            } finally {
                connection.release();
            }
        }
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ error: 'Failed to create order', message: error.message });
    }
};

// Update order status
exports.updateOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, staff_id } = req.body;

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            // Get current order info
            const [orders] = await connection.query(
                'SELECT * FROM Orders WHERE Order_ID = ? FOR UPDATE',
                [id]
            );

            if (orders.length === 0) {
                await connection.rollback();
                return res.status(404).json({ error: 'Order not found' });
            }

            const order = orders[0];

            // Update order status
            if (staff_id) {
                await connection.query(
                    'UPDATE Orders SET Order_Status = ?, Staff_ID = ? WHERE Order_ID = ?',
                    [status, staff_id, id]
                );
            } else {
                await connection.query(
                    'UPDATE Orders SET Order_Status = ? WHERE Order_ID = ?',
                    [status, id]
                );
            }

            // Handle status-specific actions
            if (status === 'cancelled' || status === 'checked-out') {
                // Release cabin
                await connection.query(
                    'UPDATE Cabins SET Is_Booked = 0 WHERE Cabin_ID = ?',
                    [order.Cabin_ID]
                );
            }

            if (status === 'checked-out') {
                // Update customer stats
                await connection.query(
                    'UPDATE Customers SET Check_in_Count = Check_in_Count + 1, Total_Amount = Total_Amount + ? WHERE Customer_ID = ?',
                    [order.Price, order.Customer_ID]
                );
            }

            await connection.commit();
            res.json({ id: parseInt(id), status });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Update order status error:', error);
        res.status(500).json({ error: 'Failed to update order status', message: error.message });
    }
};

// Delete order
exports.deleteOrder = async (req, res) => {
    try {
        const { id } = req.params;

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const [orders] = await connection.query(
                'SELECT Cabin_ID, Order_Status FROM Orders WHERE Order_ID = ?',
                [id]
            );

            if (orders.length > 0 && !['checked-out', 'cancelled'].includes(orders[0].Order_Status)) {
                await connection.query(
                    'UPDATE Cabins SET Is_Booked = 0 WHERE Cabin_ID = ?',
                    [orders[0].Cabin_ID]
                );
            }

            await connection.query('DELETE FROM Orders WHERE Order_ID = ?', [id]);
            await connection.commit();

            res.json({ success: true, id: parseInt(id) });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Delete order error:', error);
        res.status(500).json({ error: 'Failed to delete order', message: error.message });
    }
};
