const { pool } = require('../config/db');

// 获取所有员工
exports.getAllStaff = async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT Staff_ID as id, Staff_name as name, Email as email, Password as password, Gender as gender, Department as department, Position as position, Hire_Date as hire_date, Phone_Number as phone FROM Staff'
        );
        res.json(rows);
    } catch (error) {
        console.error('获取员工列表错误:', error);
        res.status(500).json({ error: '获取员工列表失败', message: error.message });
    }
};

// 创建员工
exports.createStaff = async (req, res) => {
    try {
        const { name, email, password, gender, department, position, hire_date, phone } = req.body;
        const [result] = await pool.query(
            'INSERT INTO Staff (Staff_name, Email, Password, Gender, Department, Position, Hire_Date, Phone_Number) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [name, email, password, gender, department, position, hire_date, phone]
        );
        res.status(201).json({
            id: result.insertId,
            name,
            email,
            gender,
            department,
            position,
            hire_date,
            phone
        });
    } catch (error) {
        console.error('创建员工错误:', error);
        res.status(500).json({ error: '创建员工失败', message: error.message });
    }
};

// 更新员工
exports.updateStaff = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, gender, department, position, phone } = req.body;

        await pool.query(
            'UPDATE Staff SET Staff_name = ?, Email = ?, Gender = ?, Department = ?, Position = ?, Phone_Number = ? WHERE Staff_ID = ?',
            [name, email, gender, department, position, phone, id]
        );

        res.json({ id: parseInt(id), ...req.body });
    } catch (error) {
        console.error('更新员工错误:', error);
        res.status(500).json({ error: '更新员工失败', message: error.message });
    }
};

// 删除员工
exports.deleteStaff = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM Staff WHERE Staff_ID = ?', [id]);
        res.json({ success: true, id: parseInt(id) });
    } catch (error) {
        console.error('删除员工错误:', error);
        res.status(500).json({ error: '删除员工失败', message: error.message });
    }
};
