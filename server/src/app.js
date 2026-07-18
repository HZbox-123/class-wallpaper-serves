/**
 * Class Wallpaper - Express 应用入口
 * 创建并配置 Express 应用，注册中间件和路由
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const config = require('./config');
const { logger } = require('./utils/logger');
const requestLogger = require('./middleware/logger');
const { errorHandler } = require('./middleware/errorHandler');

// =========================================
// 路由模块
// =========================================
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const wallpaperRoutes = require('./routes/wallpaperRoutes');
const agentRoutes = require('./routes/agentRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const switchLogRoutes = require('./routes/switchLogRoutes');

// =========================================
// 创建 Express 应用
// =========================================
const app = express();

// =========================================
// 基础中间件
// =========================================

// CORS 跨域配置
app.use(cors({
  origin: config.isDev ? '*' : [], // 生产环境需配置具体域名
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// 解析 JSON 请求体（限制 10MB，壁纸上传可能较大）
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 请求日志
app.use(requestLogger);

// =========================================
// 静态文件（开发环境使用）
// =========================================
app.use('/static', express.static(path.resolve(__dirname, '../public')));

// =========================================
// 健康检查
// =========================================
app.get('/api/health', (_req, res) => {
  res.json({
    code: 0,
    message: 'ok',
    data: {
      name: 'Class Wallpaper API',
      version: '1.0.0',
      env: config.env,
      timestamp: new Date().toISOString(),
    },
  });
});

// =========================================
// API 路由
// =========================================
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/wallpapers', wallpaperRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/logs', switchLogRoutes);

// =========================================
// 404 处理
// =========================================
app.use((_req, res) => {
  res.status(404).json({
    code: 404,
    message: '请求的资源不存在',
  });
});

// =========================================
// 全局异常处理（必须在路由之后注册）
// =========================================
app.use(errorHandler);

// =========================================
// 启动服务器
// =========================================
if (require.main === module) {
  // 启动后台调度器
  const schedulerService = require('./services/schedulerService');

  app.listen(config.port, () => {
    logger.info('========================================');
    logger.info(`  Class Wallpaper API 服务已启动`);
    logger.info(`  环境: ${config.env}`);
    logger.info(`  地址: http://localhost:${config.port}`);
    logger.info(`  健康检查: http://localhost:${config.port}/api/health`);
    logger.info('========================================');

    // 等待服务器启动后启动调度器
    schedulerService.start();
  });
}

// =========================================
// 导出（供 SCF Web Function 或测试使用）
// =========================================
module.exports = app;
