const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection } = require('./config/db');

// 导入路由
const authRoutes = require('./routes/authRoutes');
const cabinRoutes = require('./routes/cabinRoutes');
const customerRoutes = require('./routes/customerRoutes');
const staffRoutes = require('./routes/staffRoutes');
const orderRoutes = require('./routes/orderRoutes');
const noticeRoutes = require('./routes/noticeRoutes');

const app = express();

// 中间件
app.use(cors());
app.use(express.json());

// 路由
app.use('/api/auth', authRoutes);
app.use('/api/cabins', cabinRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/notices', noticeRoutes);

// 健康检查
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: '服务正常运行' });
});

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({ error: '服务器内部错误', message: err.message });
});

// 启动服务器
const PORT = process.env.PORT || 3001;

async function startServer() {
    // 测试数据库连接
    const dbConnected = await testConnection();
    if (!dbConnected) {
        console.warn('警告: 数据库连接失败，请检查配置');
    }

    app.listen(PORT, () => {
        console.log(`服务器运行在 http://localhost:${PORT}`);
    });
}

startServer();
