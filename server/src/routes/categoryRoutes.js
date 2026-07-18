/**
 * Class Wallpaper - 分类路由
 */

const { Router } = require('express');
const CategoryController = require('../controllers/categoryController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = Router();

// 获取全部分类（需登录）
router.get('/', authenticate, CategoryController.list);

// 以下需要管理员权限
router.post('/', authenticate, requireAdmin, CategoryController.create);
router.put('/:id', authenticate, requireAdmin, CategoryController.update);
router.delete('/:id', authenticate, requireAdmin, CategoryController.delete);

module.exports = router;
