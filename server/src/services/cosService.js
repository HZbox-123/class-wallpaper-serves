/**
 * Class Wallpaper - 腾讯云 COS 上传服务
 * 封装图片文件上传到对象存储的逻辑
 */

const COS = require('cos-nodejs-sdk-v5');
const path = require('path');
const config = require('../config');
const { logger } = require('../utils/logger');
const { AppError } = require('../middleware/errorHandler');

// 允许的图片 MIME 类型
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * 生成唯一文件名
 * @param {string} originalName - 原始文件名
 * @returns {string} 唯一文件名
 */
function generateFileName(originalName) {
  const ext = path.extname(originalName) || '.jpg';
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `wallpapers/${timestamp}-${random}${ext}`;
}

/**
 * 校验文件
 * @param {Object} file - multer 文件对象
 * @throws {AppError}
 */
function validateFile(file) {
  if (!file) {
    throw new AppError('请选择要上传的文件', 400);
  }

  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    throw new AppError(`不支持的文件类型: ${file.mimetype}，仅支持 JPEG/PNG/GIF/WebP/BMP`, 400);
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new AppError(`文件大小超过限制 (最大 ${MAX_FILE_SIZE / 1024 / 1024}MB)`, 413);
  }
}

class CosService {
  constructor() {
    this.cos = null;
    this.bucket = config.cos.bucket;
    this.region = config.cos.region;
    this.baseUrl = config.cos.baseUrl;
  }

  /**
   * 获取 COS 客户端实例（懒加载）
   * @returns {COS}
   */
  getClient() {
    if (!this.cos) {
      const { secretId, secretKey } = config.cos;
      if (!secretId || !secretKey) {
        throw new AppError('COS 未配置（缺少 SecretId 或 SecretKey）', 500);
      }
      this.cos = new COS({
        SecretId: secretId,
        SecretKey: secretKey,
      });
    }
    return this.cos;
  }

  /**
   * 上传文件到 COS
   * @param {Object} file - multer 解析后的文件对象 { buffer, originalname, mimetype, size }
   * @returns {Promise<Object>} { url, key, size, width, height }
   */
  async uploadFile(file) {
    validateFile(file);

    const client = this.getClient();
    const key = generateFileName(file.originalname);

    try {
      logger.info(`开始上传文件到 COS: ${key} (${(file.size / 1024).toFixed(1)}KB)`);

      const result = await new Promise((resolve, reject) => {
        client.putObject(
          {
            Bucket: this.bucket,
            Region: this.region,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype,
            // 设置 CDN 缓存时间（7天）
            CacheControl: 'max-age=604800',
          },
          (err, data) => {
            if (err) {
              reject(err);
            } else {
              resolve(data);
            }
          },
        );
      });

      // 构造文件 URL（优先使用配置的 baseUrl，否则用 COS 默认域名）
      const url = this.baseUrl
        ? `${this.baseUrl}/${key}`
        : `https://${this.bucket}.cos.${this.region}.myqcloud.com/${key}`;

      logger.info(`文件上传成功: ${url}`);

      return {
        url,
        key,
        size: file.size,
      };
    } catch (err) {
      logger.error(`COS 上传失败: ${err.message}`, { stack: err.stack });
      throw new AppError('文件上传失败，请稍后重试', 500);
    }
  }

  /**
   * 从 COS 删除文件
   * @param {string} key - COS 对象 Key
   * @returns {Promise<boolean>}
   */
  async deleteFile(key) {
    if (!key) return false;

    const client = this.getClient();

    try {
      await new Promise((resolve, reject) => {
        client.deleteObject(
          {
            Bucket: this.bucket,
            Region: this.region,
            Key: key,
          },
          (err, data) => {
            if (err) {
              reject(err);
            } else {
              resolve(data);
            }
          },
        );
      });

      logger.info(`COS 文件已删除: ${key}`);
      return true;
    } catch (err) {
      logger.warn(`COS 文件删除失败: ${key} - ${err.message}`);
      return false;
    }
  }
}

// 导出单例
module.exports = new CosService();
