const { pool } = require('../config/db');

// 登录
exports.login = async (req, res) => {
    try {
        const { email, password, role } = req.body;

        if (!email || !password || !role) {
            return res.status(400).json({ error: '请提供邮箱、密码和角色' });
        }

        let user = null;
        let tableName = '';

        if (role === 'employee' || role === 'admin') {
            tableName = 'Staff';
            const [rows] = await pool.query(
                'SELECT Staff_ID as id, Staff_name as name, Email as email, Department as department, Position as position FROM Staff WHERE Email = ? AND Password = ?',
                [email, password]
            );
            if (rows.length > 0) {
                user = rows[0];
            }
        } else if (role === 'customer') {
            tableName = 'Customers';
            const [rows] = await pool.query(
                'SELECT Customer_ID as id, Customer_Name as name, Email as email, Phone_Number as phone FROM Customers WHERE Email = ? AND Password = ?',
                [email, password]
            );
            if (rows.length > 0) {
                user = rows[0];
            }
        } else {
            return res.status(400).json({ error: '无效的角色类型' });
        }

        if (!user) {
            return res.status(401).json({ error: '邮箱或密码错误' });
        }

        res.json({
            success: true,
            user: {
                ...user,
                role
            }
        });
    } catch (error) {
        console.error('登录错误:', error);
        res.status(500).json({ error: '登录失败', message: error.message });
    }
};
