/**
 * Class Wallpaper - 切换记录路由
 */

const { Router } = require('express');
const SwitchLogController = require('../controllers/switchLogController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = Router();

// 仅管理员可查看切换记录
router.use(authenticate, requireAdmin);

// 切换记录列表
router.get('/', SwitchLogController.list);

// 切换统计
router.get('/stats', SwitchLogController.stats);

module.exports = router;
