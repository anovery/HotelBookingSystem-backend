const express = require('express');
const router = express.Router();
const noticeController = require('../controllers/noticeController');

// GET /api/notices - 获取所有公告
router.get('/', noticeController.getAllNotices);

// GET /api/notices/active - 获取有效公告
router.get('/active', noticeController.getActiveNotices);

// POST /api/notices - 创建公告
router.post('/', noticeController.createNotice);

// PUT /api/notices/:id - 更新公告
router.put('/:id', noticeController.updateNotice);

// DELETE /api/notices/:id - 删除公告
router.delete('/:id', noticeController.deleteNotice);

module.exports = router;
