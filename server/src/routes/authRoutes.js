/**
 * Class Wallpaper - 认证路由
 * 注册、登录、获取用户信息
 */

const { Router } = require('express');
const AuthController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

const router = Router();

// 用户注册（公开）
router.post('/register', AuthController.register);

// 用户登录（公开）
router.post('/login', AuthController.login);

// 获取当前用户信息（需登录）
router.get('/userinfo', authenticate, AuthController.getUserInfo);

module.exports = router;
