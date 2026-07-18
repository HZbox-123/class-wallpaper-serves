/**
 * Class Wallpaper - 全局异常处理中间件
 * 捕获所有未被处理的异常，返回统一格式的错误响应
 */

const { logger } = require('../utils/logger');
const config = require('../config');

/**
 * 自定义业务异常类
 */
class AppError extends Error {
  /**
   * @param {string} message - 错误消息
   * @param {number} statusCode - HTTP 状态码
   * @param {*} details - 错误详细信息
   */
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true; // 标记为已知的业务异常
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * 全局异常处理中间件（4 个参数是 Express 识别异常中间件的方式）
 */
function errorHandler(err, req, res, _next) {
  // 记录错误日志
  logger.error(`[${req.method}] ${req.originalUrl} -> ${err.message}`, {
    error: err.stack,
    requestBody: req.body,
    requestQuery: req.query,
  });

  // 已知业务异常
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      code: err.statusCode,
      message: err.message,
      errors: err.details || null,
    });
  }

  // JWT 验证异常
  if (err.name === 'UnauthorizedError' || err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      code: 401,
      message: '认证失败，请重新登录',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      code: 401,
      message: '登录已过期，请重新登录',
    });
  }

  // 请求实体过大
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      code: 413,
      message: '上传文件过大',
    });
  }

  // 参数解析错误（如 JSON 格式错误）
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      code: 400,
      message: '请求参数格式错误',
    });
  }

  // 未知异常（生产环境不暴露细节）
  const statusCode = err.statusCode || 500;
  const message = config.isProd ? '服务器内部错误' : err.message;

  return res.status(statusCode).json({
    code: statusCode,
    message,
    ...(config.isDev ? { stack: err.stack } : {}),
  });
}

module.exports = { errorHandler, AppError };
