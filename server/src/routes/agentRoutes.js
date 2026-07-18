/**
 * Class Wallpaper - Agent 守护进程路由
 * 供 PC 端守护进程调用的接口
 *
 * 认证方式：
 *   1. Agent 使用预设密钥调用 POST /api/agent/auth 获取 JWT Token
 *   2. 后续请求在 Authorization header 中携带 JWT Token
 */

const { Router } = require('express');
const jwt = require('jsonwebtoken');
const WallpaperController = require('../controllers/wallpaperController');
const { authenticate } = require('../middleware/auth');
const config = require('../config');
const { logger } = require('../utils/logger');
const { success, fail } = require('../utils/response');
const db = require('../config/db');

const router = Router();

/**
 * Agent 登录认证
 * POST /api/agent/auth
 * Body: { secret: string, deviceName: string }
 * 验证预设密钥，返回 JWT Token（长期有效）
 */
router.post('/auth', (req, res) => {
  const { secret, deviceName } = req.body;

  if (!secret) {
    return fail(res, '缺少 secret 参数', 400);
  }

  if (secret !== config.agent.secret) {
    logger.warn(`Agent 认证失败: 设备=${deviceName || 'unknown'}`);
    return fail(res, '密钥无效', 401);
  }

  // 签发 Agent 专用 Token（30 天有效期，减少重新认证频率）
  const token = jwt.sign(
    {
      id: 0,
      username: `agent:${deviceName || 'unknown'}`,
      role: 'admin', // Agent 拥有管理员级读取权限
      type: 'agent',
    },
    config.jwt.secret,
    { expiresIn: '30d' },
  );

  logger.info(`Agent 认证成功: 设备=${deviceName || 'unknown'}`);

  return success(res, { token }, '认证成功');
});

// 以下接口需要 JWT 认证
router.use(authenticate);

/**
 * 获取当前应使用的壁纸
 * GET /api/agent/wallpaper/current
 */
router.get('/wallpaper/current', WallpaperController.currentForAgent);

/**
 * 上报壁纸切换结果
 * POST /api/agent/wallpaper/switch-result
 * Body: { wallpaperId, result, deviceName, errorMessage }
 */
router.post('/wallpaper/switch-result', async (req, res, next) => {
  try {
    const { wallpaperId, result, deviceName, errorMessage } = req.body;

    if (!wallpaperId) {
      return fail(res, '缺少 wallpaperId', 400);
    }

    await db.insert(
      'INSERT INTO switch_logs (wallpaper_id, device_name, result, error_message) VALUES (?, ?, ?, ?)',
      [wallpaperId, deviceName || 'unknown', result || 'success', errorMessage || null],
    );

    logger.info(`Agent 切换上报: 壁纸=${wallpaperId}, 结果=${result}, 设备=${deviceName || 'unknown'}`);
    return success(res, null, '上报成功');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
