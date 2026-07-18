/**
 * Class Wallpaper - 切换计划路由
 */

const { Router } = require('express');
const ScheduleController = require('../controllers/scheduleController');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = Router();

// 所有切换计划接口需管理员权限
router.use(authenticate, requireAdmin);

// 计划列表
router.get('/', ScheduleController.list);

// 计划详情
router.get('/:id', ScheduleController.detail);

// 创建计划
router.post('/', ScheduleController.create);

// 更新计划
router.put('/:id', ScheduleController.update);

// 删除计划
router.delete('/:id', ScheduleController.delete);

module.exports = router;
