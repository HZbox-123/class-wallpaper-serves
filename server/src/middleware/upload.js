/**
 * Class Wallpaper - 文件上传中间件
 * 基于 multer 处理 multipart/form-data 文件上传
 * 将文件暂存在内存中（Buffer），后续由 COS 服务上传到云端
 */

const multer = require('multer');
const { AppError } = require('./errorHandler');

// 允许的 MIME 类型
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'];

// 最大文件大小（10MB）
const MAX_SIZE = 10 * 1024 * 1024;

/**
 * multer 配置 —— 内存存储
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_SIZE,
    files: 1, // 单次上传 1 个文件
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      cb(new AppError(`不支持的文件类型: ${file.mimetype}，仅支持 JPEG/PNG/GIF/WebP/BMP`, 400));
      return;
    }
    cb(null, true);
  },
});

/**
 * 单文件上传中间件（字段名: file）
 */
const uploadSingle = upload.single('file');

module.exports = { uploadSingle };
