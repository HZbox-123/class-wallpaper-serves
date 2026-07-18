/**
 * Class Wallpaper - Axios HTTP 请求封装
 * 统一处理请求拦截、响应拦截、错误处理、Token 注入
 */

import axios from 'axios';
import { ElMessage } from 'element-plus';
import router from '@/router';

// 创建 Axios 实例
const request = axios.create({
  // 基础地址，优先使用环境变量，默认指向本地代理
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  // 请求超时时间（15 秒）
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// =========================================
// 请求拦截器
// =========================================
request.interceptors.request.use(
  (config) => {
    // 从 localStorage 获取 Token 并注入请求头
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// =========================================
// 响应拦截器
// =========================================
request.interceptors.response.use(
  (response) => {
    // 直接返回响应数据，使用方通过 res.code 判断业务状态
    return response.data;
  },
  (error) => {
    // 网络连接超时或无响应
    if (!error.response) {
      ElMessage.error('网络连接失败，请检查网络');
      return Promise.reject(error);
    }

    const { status, data } = error.response;

    switch (status) {
      case 400:
        ElMessage.error(data?.message || '请求参数错误');
        break;
      case 401:
        // Token 失效，清除本地登录信息并跳转登录页
        localStorage.removeItem('token');
        ElMessage.error('登录已过期，请重新登录');
        router.push({ name: 'Login' });
        break;
      case 403:
        ElMessage.error('没有权限执行此操作');
        break;
      case 404:
        ElMessage.error('请求的资源不存在');
        break;
      case 413:
        ElMessage.error('上传文件过大');
        break;
      case 500:
        ElMessage.error(data?.message || '服务器内部错误');
        break;
      default:
        ElMessage.error(data?.message || `请求失败 (${status})`);
    }

    return Promise.reject(error);
  },
);

export default request;
