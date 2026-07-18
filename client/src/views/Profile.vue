<template>
  <div class="profile" v-loading="loading">
    <el-row :gutter="20">
      <!-- 个人信息卡片 -->
      <el-col :span="8">
        <el-card shadow="hover" class="profile-card">
          <div class="avatar-wrap">
            <el-avatar :size="80" :icon="UserFilled" />
          </div>
          <div class="info-wrap">
            <h3>{{ user?.nickname || user?.username }}</h3>
            <p class="role-tag">
              <el-tag :type="user?.role === 'admin' ? 'danger' : 'primary'" size="small">
                {{ user?.role === 'admin' ? '超级管理员' : '学生' }}
              </el-tag>
            </p>
            <p class="info-row"><span>用户名</span>{{ user?.username }}</p>
            <p class="info-row"><span>班级</span>{{ user?.class_name || '-' }}</p>
            <p class="info-row"><span>注册时间</span>{{ user?.created_at }}</p>
          </div>
        </el-card>
      </el-col>

      <!-- 数据概览 -->
      <el-col :span="16">
        <el-card shadow="hover">
          <template #header><span>个人数据</span></template>
          <el-row :gutter="20">
            <el-col :span="8">
              <el-statistic title="上传壁纸" :value="myStats.uploadCount || 0" />
            </el-col>
            <el-col :span="8">
              <el-statistic title="已审核" :value="myStats.approvedCount || 0" />
            </el-col>
            <el-col :span="8">
              <el-statistic title="待审核" :value="myStats.pendingCount || 0" />
            </el-col>
          </el-row>
        </el-card>

        <el-card shadow="hover" style="margin-top:20px">
          <template #header><span>关于系统</span></template>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="系统名称">Class Wallpaper</el-descriptions-item>
            <el-descriptions-item label="版本">v1.0.0</el-descriptions-item>
            <el-descriptions-item label="技术栈">Node.js + Express + MySQL + Vue3 + Element Plus</el-descriptions-item>
            <el-descriptions-item label="PC 守护进程">Node.js + PowerShell（Windows 壁纸更换）</el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
/**
 * Class Wallpaper - 个人中心页面
 */
import { ref, onMounted } from 'vue';
import { UserFilled } from '@element-plus/icons-vue';
import { useUserStore } from '@/stores/user';
import request from '@/utils/request';

const userStore = useUserStore();
const loading = ref(false);
const user = ref(null);
const myStats = ref({ uploadCount: 0, approvedCount: 0, pendingCount: 0 });

async function loadProfile() {
  loading.value = true;
  try {
    const res = await request.get('/auth/userinfo');
    user.value = res.data;
  } catch (_) { /* ignore */ }
  loading.value = false;
}

async function loadMyStats() {
  try {
    const res = await request.get('/wallpapers', {
      params: { pageSize: 1 },
    });
    // 从返回数据推断统计数据
    const total = res.data.pagination.total;
    myStats.value.uploadCount = total;
  } catch (_) { /* ignore */ }
}

onMounted(() => {
  loadProfile();
  loadMyStats();
});
</script>

<style scoped>
.profile-card {
  text-align: center;
}
.avatar-wrap {
  padding: 20px 0 10px;
}
.info-wrap h3 {
  font-size: 20px;
  margin: 10px 0 4px;
}
.role-tag {
  margin: 8px 0;
}
.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
  font-size: 14px;
}
.info-row span:first-child {
  color: #909399;
}
</style>
