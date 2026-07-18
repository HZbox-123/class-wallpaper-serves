/**
 * Class Wallpaper - HTTP 请求日志中间件
 * 记录每个请求的详细信息：方法、URL、状态码、耗时
 */

const { logger, getRequestContext } = require('../utils/logger');

/**
 * 请求日志中间件
 */
function requestLogger(req, res, next) {
  // 记录请求开始时间
  const start = Date.now();

  // 为请求分配一个简易 ID（基于时间戳 + 随机数）
  req.id = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

  // 响应结束时记录日志
  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 500 ? 'error'
      : res.statusCode >= 400 ? 'warn'
        : 'info';

    const ctx = getRequestContext(req);
    logger.log(level, `${ctx.method} ${ctx.url} -> ${res.statusCode} (${duration}ms)`, {
      statusCode: res.statusCode,
      duration,
    });
  });

  next();
}

module.exports = requestLogger;
