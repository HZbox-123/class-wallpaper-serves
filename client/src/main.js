/**
 * Class Wallpaper - 前端入口文件
 * 初始化 Vue 应用，注册 Pinia、Router、Element Plus
 */

import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import zhCn from 'element-plus/es/locale/lang/zh-cn';

import App from './App.vue';
import router from './router';

// 创建 Vue 应用
const app = createApp(App);

// 状态管理
const pinia = createPinia();
app.use(pinia);

// 路由
app.use(router);

// Element Plus（中文语言包）
app.use(ElementPlus, {
  locale: zhCn,
});

// 挂载
app.mount('#app');
