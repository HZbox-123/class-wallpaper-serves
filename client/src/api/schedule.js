/**
 * Class Wallpaper - 切换计划相关 API
 */

import request from '@/utils/request';

/**
 * 获取计划列表
 * @returns {Promise}
 */
export function getScheduleList() {
  return request.get('/schedules');
}

/**
 * 获取计划详情
 * @param {number} id
 * @returns {Promise}
 */
export function getScheduleDetail(id) {
  return request.get(`/schedules/${id}`);
}

/**
 * 创建切换计划
 * @param {Object} data
 * @returns {Promise}
 */
export function createSchedule(data) {
  return request.post('/schedules', data);
}

/**
 * 更新切换计划
 * @param {number} id
 * @param {Object} data
 * @returns {Promise}
 */
export function updateSchedule(id, data) {
  return request.put(`/schedules/${id}`, data);
}

/**
 * 删除切换计划
 * @param {number} id
 * @returns {Promise}
 */
export function deleteSchedule(id) {
  return request.delete(`/schedules/${id}`);
}
