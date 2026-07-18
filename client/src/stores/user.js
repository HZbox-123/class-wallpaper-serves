/**
 * Class Wallpaper - 用户状态管理
 * 管理用户登录信息、Token、角色等状态
 */

import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { login, getUserInfo } from '@/api/user';

/**
 * 用户 Store
 */
export const useUserStore = defineStore('user', () => {
  // ======== State ========

  /** 用户 Token */
  const token = ref(localStorage.getItem('token') || '');

  /** 用户信息 */
  const userInfo = ref(null);

  // ======== Getters ========

  /** 是否已登录 */
  const isLoggedIn = computed(() => !!token.value);

  /** 用户角色 */
  const role = computed(() => userInfo.value?.role || '');

  /** 是否为管理员 */
  const isAdmin = computed(() => role.value === 'admin');

  // ======== Actions ========

  /**
   * 登录
   * @param {string} username - 用户名
   * @param {string} password - 密码
   */
  async function loginAction(username, password) {
    const res = await login({ username, password });
    const { token: newToken, user } = res.data;

    // 保存 Token
    token.value = newToken;
    localStorage.setItem('token', newToken);

    // 保存用户信息
    userInfo.value = user;

    return res;
  }

  /**
   * 获取当前用户信息
   */
  async function fetchUserInfo() {
    const res = await getUserInfo();
    userInfo.value = res.data;
    return res;
  }

  /**
   * 退出登录
   */
  function logout() {
    token.value = '';
    userInfo.value = null;
    localStorage.removeItem('token');
  }

  return {
    // state
    token,
    userInfo,
    // getters
    isLoggedIn,
    role,
    isAdmin,
    // actions
    loginAction,
    fetchUserInfo,
    logout,
  };
});
