/**
 * Class Wallpaper - 壁纸路由
 */

const { Router } = require('express');
const WallpaperController = require('../controllers/wallpaperController');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { uploadSingle } = require('../middleware/upload');

const router = Router();

// 所有壁纸接口需登录
router.use(authenticate);

// 壁纸列表
router.get('/', WallpaperController.list);

// 壁纸统计（需管理员）
router.get('/stats', requireAdmin, WallpaperController.stats);

// 壁纸详情
router.get('/:id', WallpaperController.detail);

// 上传壁纸（需要处理 multipart 文件）
router.post('/', uploadSingle, WallpaperController.upload);

// 更新壁纸
router.put('/:id', WallpaperController.update);

// 审核壁纸（需管理员）
router.patch('/:id/review', requireAdmin, WallpaperController.review);

// 删除壁纸
router.delete('/:id', WallpaperController.delete);

module.exports = router;
