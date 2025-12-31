const { pool } = require('../config/db');

// 获取所有公告
exports.getAllNotices = async (req, res) => {
    try {
        const [rows] = await pool.query(`
      SELECT 
        Notice_ID as id,
        Staff_ID as staff_id,
        Title as title,
        Context as context,
        Publish_time as publish_time,
        End_time as end_time,
        Notice_Status as status
      FROM Notices
      ORDER BY Publish_time DESC
    `);
        res.json(rows);
    } catch (error) {
        console.error('获取公告列表错误:', error);
        res.status(500).json({ error: '获取公告列表失败', message: error.message });
    }
};

// 获取有效公告（发布中）
exports.getActiveNotices = async (req, res) => {
    try {
        const [rows] = await pool.query(`
      SELECT 
        Notice_ID as id,
        Staff_ID as staff_id,
        Title as title,
        Context as context,
        Publish_time as publish_time,
        End_time as end_time,
        Notice_Status as status
      FROM Notices
      WHERE Notice_Status = 'active' AND End_time > NOW()
      ORDER BY Publish_time DESC
    `);
        res.json(rows);
    } catch (error) {
        console.error('获取有效公告错误:', error);
        res.status(500).json({ error: '获取有效公告失败', message: error.message });
    }
};

// 创建公告
exports.createNotice = async (req, res) => {
    try {
        const { staff_id, title, context, end_time, status } = req.body;
        const [result] = await pool.query(
            'INSERT INTO Notices (Staff_ID, Title, Context, Publish_time, End_time, Notice_Status) VALUES (?, ?, ?, NOW(), ?, ?)',
            [staff_id, title, context, end_time, status || 'active']
        );
        res.status(201).json({
            id: result.insertId,
            staff_id,
            title,
            context,
            publish_time: new Date().toISOString(),
            end_time,
            status: status || 'active'
        });
    } catch (error) {
        console.error('创建公告错误:', error);
        res.status(500).json({ error: '创建公告失败', message: error.message });
    }
};

// 更新公告
exports.updateNotice = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, context, end_time, status } = req.body;

        await pool.query(
            'UPDATE Notices SET Title = ?, Context = ?, End_time = ?, Notice_Status = ? WHERE Notice_ID = ?',
            [title, context, end_time, status, id]
        );

        res.json({ id: parseInt(id), ...req.body });
    } catch (error) {
        console.error('更新公告错误:', error);
        res.status(500).json({ error: '更新公告失败', message: error.message });
    }
};

// 删除公告
exports.deleteNotice = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM Notices WHERE Notice_ID = ?', [id]);
        res.json({ success: true, id: parseInt(id) });
    } catch (error) {
        console.error('删除公告错误:', error);
        res.status(500).json({ error: '删除公告失败', message: error.message });
    }
};
