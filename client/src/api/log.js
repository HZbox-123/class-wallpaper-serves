/**
 * Class Wallpaper - 切换记录相关 API
 */

import request from '@/utils/request';

/**
 * 获取切换记录列表
 * @param {Object} params - 分页/筛选参数
 * @returns {Promise}
 */
export function getLogList(params) {
  return request.get('/logs', { params });
}

/**
 * 获取切换统计
 * @returns {Promise}
 */
export function getLogStats() {
  return request.get('/logs/stats');
}
