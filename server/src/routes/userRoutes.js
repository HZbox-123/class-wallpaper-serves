/**
 * Class Wallpaper - 用户管理路由
 * 管理员操作用户的 CRUD 接口
 */

const { Router } = require('express');
const UserController = require('../controllers/userController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = Router();

// 所有用户管理接口都需要管理员权限
router.use(authenticate, requireAdmin);

// 获取用户列表
router.get('/', UserController.list);

// 创建用户
router.post('/', UserController.create);

// 更新用户
router.put('/:id', UserController.update);

// 删除用户
router.delete('/:id', UserController.delete);

module.exports = router;
