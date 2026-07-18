/**
 * Class Wallpaper - 日志工具
 * 基于 winston 的日志系统，支持控制台输出和每日轮转文件
 */

const winston = require('winston');
const path = require('path');
const DailyRotateFile = require('winston-daily-rotate-file');
const config = require('../config');

// 定义日志级别
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// 定义日志颜色
winston.addColors({
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
});

/**
 * 创建日志记录器
 */
const logger = winston.createLogger({
  level: config.log.level,
  levels,
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  transports: [
    // 控制台输出（带颜色格式化）
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
          return `${timestamp} [${level}]: ${message}${metaStr}`;
        }),
      ),
    }),

    // 错误日志文件（每日轮转）
    new DailyRotateFile({
      filename: path.join(config.log.dir, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxFiles: '30d',
      handleExceptions: true,
    }),

    // 综合日志文件（每日轮转）
    new DailyRotateFile({
      filename: path.join(config.log.dir, 'combined-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '14d',
    }),
  ],
  exitOnError: false,
});

/**
 * 根据请求对象生成日志上下文
 * @param {Object} req - Express 请求对象
 * @returns {Object} 日志上下文
 */
function getRequestContext(req) {
  return {
    requestId: req.id || '-',
    method: req.method,
    url: req.originalUrl || req.url,
    ip: req.ip || req.connection?.remoteAddress || '-',
    userId: req.user?.id || '-',
  };
}

module.exports = { logger, getRequestContext };
