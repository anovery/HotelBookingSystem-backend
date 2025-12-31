const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');

// GET /api/staff - 获取所有员工
router.get('/', staffController.getAllStaff);

// POST /api/staff - 创建员工
router.post('/', staffController.createStaff);

// PUT /api/staff/:id - 更新员工
router.put('/:id', staffController.updateStaff);

// DELETE /api/staff/:id - 删除员工
router.delete('/:id', staffController.deleteStaff);

module.exports = router;
