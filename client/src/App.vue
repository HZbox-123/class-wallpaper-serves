<template>
  <!-- 根组件：根据路由显示对应页面 -->
  <router-view />
</template>

<script setup>
/**
 * Class Wallpaper - 根组件
 * 仅作为路由视图的容器
 */
</script>

<style>
/* 全局样式 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  width: 100%;
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
    'Helvetica Neue', Arial, 'Noto Sans SC', sans-serif;
}
</style>
