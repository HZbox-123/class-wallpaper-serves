/**
 * Class Wallpaper Agent - API 通信模块
 * 封装与后端 API 的 HTTP 通信，支持自动认证 Token 管理
 *
 * 流程：
 *   1. 启动时用预设 secret 调用 POST /api/agent/auth 获取 JWT
 *   2. 缓存 Token 到内存 + 文件（重启后可复用）
 *   3. 401 时自动重新认证
 */

const axios = require('axios');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { logger } = require('./logger');

// Token 缓存文件路径
const TOKEN_CACHE_PATH = path.resolve(__dirname, '../.token_cache');

// API 基础地址
const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000/api';
const AGENT_SECRET = process.env.AGENT_SECRET || '';
const DEVICE_NAME = process.env.DEVICE_NAME || 'unknown-pc';

// 最大重试次数
const MAX_RETRIES = 3;

class ApiClient {
  constructor() {
    this.token = null;
    this.client = axios.create({
      baseURL: BASE_URL,
      timeout: 15000,
      headers: { 'Content-Type': 'application/json' },
    });

    // 响应拦截器：401 时自动重试认证（排除认证请求本身，避免死循环）
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // 认证请求本身的 401 不重试
        if (originalRequest._isAuthRequest) {
          return Promise.reject(error);
        }

        // 其他请求 401 时尝试重新认证
        if (error.response?.status === 401 && !originalRequest._isRetry) {
          originalRequest._isRetry = true;

          logger.warn('Token 失效，正在重新认证...');
          const success = await this.authenticate();

          if (success) {
            originalRequest.headers.Authorization = `Bearer ${this.token}`;
            return this.client(originalRequest);
          }
        }

        return Promise.reject(error);
      },
    );

    // 启动时尝试加载缓存的 Token
    this.loadTokenCache();
  }

  /**
   * 加载缓存的 Token
   */
  loadTokenCache() {
    try {
      if (fs.existsSync(TOKEN_CACHE_PATH)) {
        const data = JSON.parse(fs.readFileSync(TOKEN_CACHE_PATH, 'utf8'));
        if (data.token && data.expiresAt > Date.now()) {
          this.token = data.token;
          logger.info('已加载缓存的认证 Token');
        } else {
          logger.info('缓存 Token 已过期');
          fs.unlinkSync(TOKEN_CACHE_PATH);
        }
      }
    } catch (err) {
      logger.warn(`加载缓存 Token 失败: ${err.message}`);
    }
  }

  /**
   * 保存 Token 到缓存文件
   */
  saveTokenCache() {
    try {
      const data = {
        token: this.token,
        // Token 有效期 30 天，缓存 25 天后过期
        expiresAt: Date.now() + 25 * 24 * 60 * 60 * 1000,
      };
      fs.writeFileSync(TOKEN_CACHE_PATH, JSON.stringify(data), 'utf8');
    } catch (err) {
      logger.warn(`保存缓存 Token 失败: ${err.message}`);
    }
  }

  /**
   * 与后端认证
   * @returns {Promise<boolean>}
   */
  async authenticate() {
    if (!AGENT_SECRET) {
      logger.error('未配置 AGENT_SECRET，请在 .env 中设置');
      return false;
    }

    try {
      const res = await this.client.post('/agent/auth', {
        secret: AGENT_SECRET,
        deviceName: DEVICE_NAME,
      }, {
        // 标记为认证请求，跳过 401 重试拦截器
        _isAuthRequest: true,
      });

      this.token = res.data.data.token;
      this.saveTokenCache();
      logger.info('Agent 认证成功，已获取 Token');
      return true;
    } catch (err) {
      logger.error(`Agent 认证失败: ${err.message}`);
      return false;
    }
  }

  /**
   * 发送请求（自动注入 Token）
   * @param {string} method - HTTP 方法
   * @param {string} url - 请求路径
   * @param {Object} [data] - 请求体
   * @param {Object} [params] - URL 参数
   * @param {number} [retryCount] - 当前重试次数
   * @returns {Promise<Object>} 响应数据
   */
  async request(method, url, data = null, params = null, retryCount = 0) {
    // 确保有 Token
    if (!this.token) {
      const ok = await this.authenticate();
      if (!ok) {
        throw new Error('认证失败，无法发送请求');
      }
    }

    try {
      const config = {
        method,
        url,
        headers: { Authorization: `Bearer ${this.token}` },
      };
      if (data) config.data = data;
      if (params) config.params = params;

      const res = await this.client(config);
      return res.data;
    } catch (err) {
      // 网络错误时重试
      if (retryCount < MAX_RETRIES && !err.response) {
        const delay = Math.pow(2, retryCount) * 1000; // 退避: 1s, 2s, 4s
        logger.warn(`请求失败，${delay / 1000}秒后重试 (${retryCount + 1}/${MAX_RETRIES}): ${url}`);
        await new Promise((r) => setTimeout(r, delay));
        return this.request(method, url, data, params, retryCount + 1);
      }
      throw err;
    }
  }

  /**
   * 获取当前壁纸
   * @returns {Promise<Object|null>}
   */
  async fetchCurrentWallpaper() {
    try {
      const res = await this.request('GET', '/agent/wallpaper/current');
      return res.data;
    } catch (err) {
      logger.error(`获取当前壁纸失败: ${err.message}`);
      return null;
    }
  }

  /**
   * 上报切换结果
   * @param {Object} data - { wallpaperId, result, errorMessage }
   * @returns {Promise<boolean>}
   */
  async reportSwitchResult(data) {
    try {
      await this.request('POST', '/agent/wallpaper/switch-result', {
        wallpaperId: data.wallpaperId,
        result: data.result,
        deviceName: DEVICE_NAME,
        errorMessage: data.errorMessage || null,
      });
      return true;
    } catch (err) {
      logger.error(`上报切换结果失败: ${err.message}`);
      return false;
    }
  }
}

// 导出单例
module.exports = new ApiClient();
