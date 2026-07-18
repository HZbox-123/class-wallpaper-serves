/**
 * Class Wallpaper - 配置入口
 * 加载 .env 环境变量，导出统一配置对象
 */

const dotenv = require('dotenv');
const path = require('path');

// 加载 .env 文件（优先加载环境变量中指定的路径，默认项目根目录）
const envPath = path.resolve(__dirname, '../../.env');
dotenv.config({ path: envPath });

const config = {
  // 运行环境
  env: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') === 'development',
  isProd: process.env.NODE_ENV === 'production',

  // 服务端口
  port: parseInt(process.env.PORT, 10) || 3000,

  // 数据库配置
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'class_wallpaper',
  },

  // JWT 配置
  jwt: {
    secret: process.env.JWT_SECRET || 'class-wallpaper-default-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  // 腾讯云 COS 配置
  cos: {
    secretId: process.env.COS_SECRET_ID || '',
    secretKey: process.env.COS_SECRET_KEY || '',
    bucket: process.env.COS_BUCKET || '',
    region: process.env.COS_REGION || 'ap-guangzhou',
    baseUrl: process.env.COS_BASE_URL || '',
  },

  // 日志配置
  log: {
    level: process.env.LOG_LEVEL || 'debug',
    dir: process.env.LOG_DIR || path.resolve(__dirname, '../logs'),
  },

  // Agent 守护进程配置
  agent: {
    secret: process.env.AGENT_SECRET || 'class-wallpaper-agent-default-secret',
  },
};

module.exports = config;
