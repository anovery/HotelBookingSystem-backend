const { pool } = require('../config/db');

// 获取所有客户
exports.getAllCustomers = async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT Customer_ID as id, Customer_Name as name, Email as email, Password as password, ID_Card as id_card, Phone_Number as phone, Gender as gender, Check_in_Count as check_in_count, Total_Amount as total_amount FROM Customers'
        );
        res.json(rows);
    } catch (error) {
        console.error('获取客户列表错误:', error);
        res.status(500).json({ error: '获取客户列表失败', message: error.message });
    }
};

// 创建客户
exports.createCustomer = async (req, res) => {
    try {
        const { name, email, password, id_card, phone, gender } = req.body;
        const [result] = await pool.query(
            'INSERT INTO Customers (Customer_Name, Email, Password, ID_Card, Phone_Number, Gender, Check_in_Count, Total_Amount) VALUES (?, ?, ?, ?, ?, ?, 0, 0)',
            [name, email, password, id_card, phone, gender]
        );
        res.status(201).json({
            id: result.insertId,
            name,
            email,
            id_card,
            phone,
            gender,
            check_in_count: 0,
            total_amount: 0
        });
    } catch (error) {
        console.error('创建客户错误:', error);
        res.status(500).json({ error: '创建客户失败', message: error.message });
    }
};

// 更新客户
exports.updateCustomer = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone, gender } = req.body;

        await pool.query(
            'UPDATE Customers SET Customer_Name = ?, Email = ?, Phone_Number = ?, Gender = ? WHERE Customer_ID = ?',
            [name, email, phone, gender, id]
        );

        res.json({ id: parseInt(id), ...req.body });
    } catch (error) {
        console.error('更新客户错误:', error);
        res.status(500).json({ error: '更新客户失败', message: error.message });
    }
};
