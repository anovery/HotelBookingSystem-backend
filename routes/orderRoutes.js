const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');

// GET /api/orders - 获取所有订单
router.get('/', orderController.getAllOrders);

// GET /api/orders/customer/:customerId - 获取客户订单
router.get('/customer/:customerId', orderController.getOrdersByCustomer);

// POST /api/orders - 创建订单
router.post('/', orderController.createOrder);

// PUT /api/orders/:id/status - 更新订单状态
router.put('/:id/status', orderController.updateOrderStatus);

// DELETE /api/orders/:id - 删除订单
router.delete('/:id', orderController.deleteOrder);

module.exports = router;
