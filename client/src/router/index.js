/**
 * Class Wallpaper - 路由配置
 * 定义前端页面路由，包含路由守卫（鉴权检查）
 */

import { createRouter, createWebHistory } from 'vue-router';

// 路由表
const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录', requiresAuth: false },
  },
  {
    path: '/',
    component: () => import('@/layouts/AdminLayout.vue'),
    redirect: '/dashboard',
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '控制台' },
      },
      {
        path: 'wallpaper',
        name: 'Wallpaper',
        component: () => import('@/views/WallpaperList.vue'),
        meta: { title: '壁纸管理' },
      },
      {
        path: 'categories',
        name: 'Categories',
        component: () => import('@/views/CategoryList.vue'),
        meta: { title: '分类管理' },
      },
      {
        path: 'schedules',
        name: 'Schedules',
        component: () => import('@/views/ScheduleList.vue'),
        meta: { title: '切换计划' },
      },
      {
        path: 'logs',
        name: 'Logs',
        component: () => import('@/views/SwitchLogs.vue'),
        meta: { title: '切换记录' },
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('@/views/UserList.vue'),
        meta: { title: '用户管理', roles: ['admin'] },
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/Profile.vue'),
        meta: { title: '个人中心' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue'),
    meta: { title: '页面不存在' },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

// 路由守卫 —— 检查登录状态
router.beforeEach((to, _from, next) => {
  // 设置页面标题
  document.title = to.meta.title
    ? `${to.meta.title} - Class Wallpaper`
    : 'Class Wallpaper';

  // 检查是否需要登录
  if (to.meta.requiresAuth) {
    const token = localStorage.getItem('token');
    if (!token) {
      // 未登录，跳转到登录页
      next({ name: 'Login', query: { redirect: to.fullPath } });
      return;
    }
  }

  next();
});

export default router;
