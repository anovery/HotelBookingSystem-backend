const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');

// GET /api/customers - 获取所有客户
router.get('/', customerController.getAllCustomers);

// POST /api/customers - 创建客户
router.post('/', customerController.createCustomer);

// PUT /api/customers/:id - 更新客户
router.put('/:id', customerController.updateCustomer);

module.exports = router;
