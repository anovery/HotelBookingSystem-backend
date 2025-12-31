const express = require('express');
const router = express.Router();
const cabinController = require('../controllers/cabinController');

// GET /api/cabins - 获取所有房间
router.get('/', cabinController.getAllCabins);

// POST /api/cabins - 创建房间
router.post('/', cabinController.createCabin);

// PUT /api/cabins/:id - 更新房间
router.put('/:id', cabinController.updateCabin);

// DELETE /api/cabins/:id - 删除房间
router.delete('/:id', cabinController.deleteCabin);

module.exports = router;
