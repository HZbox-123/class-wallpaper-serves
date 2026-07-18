/**
 * Class Wallpaper - 用户相关 API
 */

import request from '@/utils/request';

/**
 * 用户登录
 * @param {Object} data - { username, password }
 * @returns {Promise}
 */
export function login(data) {
  return request.post('/auth/login', data);
}

/**
 * 获取当前用户信息
 * @returns {Promise}
 */
export function getUserInfo() {
  return request.get('/auth/userinfo');
}

/**
 * 获取用户列表（管理员）
 * @param {Object} params - 查询参数
 * @returns {Promise}
 */
export function getUserList(params) {
  return request.get('/users', { params });
}

/**
 * 创建用户（管理员）
 * @param {Object} data - 用户信息
 * @returns {Promise}
 */
export function createUser(data) {
  return request.post('/users', data);
}

/**
 * 更新用户
 * @param {number} id - 用户ID
 * @param {Object} data - 更新信息
 * @returns {Promise}
 */
export function updateUser(id, data) {
  return request.put(`/users/${id}`, data);
}

/**
 * 删除用户（管理员）
 * @param {number} id - 用户ID
 * @returns {Promise}
 */
export function deleteUser(id) {
  return request.delete(`/users/${id}`);
}
