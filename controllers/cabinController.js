const { pool } = require('../config/db');

// 获取所有房间
exports.getAllCabins = async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT Cabin_ID as id, Is_Booked as is_booked, Is_Available as is_available, Price as price, Type as type, Capacity as capacity, Description as description FROM Cabins'
        );
        res.json(rows);
    } catch (error) {
        console.error('获取房间列表错误:', error);
        res.status(500).json({ error: '获取房间列表失败', message: error.message });
    }
};

// 创建房间
exports.createCabin = async (req, res) => {
    try {
        const { is_available, price, type, capacity, description } = req.body;
        const [result] = await pool.query(
            'INSERT INTO Cabins (Is_Booked, Is_Available, Price, Type, Capacity, Description) VALUES (0, ?, ?, ?, ?, ?)',
            [is_available !== false ? 1 : 0, price, type, capacity, description]
        );
        res.status(201).json({
            id: result.insertId,
            is_booked: false,
            is_available: is_available !== false,
            price,
            type,
            capacity,
            description
        });
    } catch (error) {
        console.error('创建房间错误:', error);
        res.status(500).json({ error: '创建房间失败', message: error.message });
    }
};

// 更新房间
exports.updateCabin = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_booked, is_available, price, type, capacity, description } = req.body;

        await pool.query(
            'UPDATE Cabins SET Is_Booked = ?, Is_Available = ?, Price = ?, Type = ?, Capacity = ?, Description = ? WHERE Cabin_ID = ?',
            [is_booked ? 1 : 0, is_available ? 1 : 0, price, type, capacity, description, id]
        );

        res.json({ id: parseInt(id), ...req.body });
    } catch (error) {
        console.error('更新房间错误:', error);
        res.status(500).json({ error: '更新房间失败', message: error.message });
    }
};

// 删除房间
exports.deleteCabin = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM Cabins WHERE Cabin_ID = ?', [id]);
        res.json({ success: true, id: parseInt(id) });
    } catch (error) {
        console.error('删除房间错误:', error);
        res.status(500).json({ error: '删除房间失败', message: error.message });
    }
};
