/**
 * Class Wallpaper - 分类相关 API
 */

import request from '@/utils/request';

/**
 * 获取分类列表
 * @returns {Promise}
 */
export function getCategoryList() {
  return request.get('/categories');
}

/**
 * 创建分类
 * @param {Object} data
 * @returns {Promise}
 */
export function createCategory(data) {
  return request.post('/categories', data);
}

/**
 * 更新分类
 * @param {number} id
 * @param {Object} data
 * @returns {Promise}
 */
export function updateCategory(id, data) {
  return request.put(`/categories/${id}`, data);
}

/**
 * 删除分类
 * @param {number} id
 * @returns {Promise}
 */
export function deleteCategory(id) {
  return request.delete(`/categories/${id}`);
}
