const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// POST /api/auth/login - 用户登录
router.post('/login', authController.login);

module.exports = router;
