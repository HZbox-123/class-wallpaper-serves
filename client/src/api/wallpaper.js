/**
 * Class Wallpaper - 壁纸相关 API
 */

import request from '@/utils/request';

/**
 * 获取壁纸列表
 * @param {Object} params - 分页/筛选参数
 * @returns {Promise}
 */
export function getWallpaperList(params) {
  return request.get('/wallpapers', { params });
}

/**
 * 获取壁纸详情
 * @param {number} id
 * @returns {Promise}
 */
export function getWallpaperDetail(id) {
  return request.get(`/wallpapers/${id}`);
}

/**
 * 上传壁纸
 * @param {FormData} formData
 * @returns {Promise}
 */
export function uploadWallpaper(formData) {
  return request.post('/wallpapers', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

/**
 * 审核壁纸
 * @param {number} id
 * @param {Object} data - { status, reason }
 * @returns {Promise}
 */
export function reviewWallpaper(id, data) {
  return request.patch(`/wallpapers/${id}/review`, data);
}

/**
 * 删除壁纸
 * @param {number} id
 * @returns {Promise}
 */
export function deleteWallpaper(id) {
  return request.delete(`/wallpapers/${id}`);
}
