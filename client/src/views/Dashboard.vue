<template>
  <div class="dashboard">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ stats.total || '-' }}</div>
          <div class="stat-label">壁纸总数</div>
          <el-icon class="stat-icon"><Picture /></el-icon>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-success">
          <div class="stat-value">{{ stats.approved || '-' }}</div>
          <div class="stat-label">已审核</div>
          <el-icon class="stat-icon"><CircleCheck /></el-icon>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-warning">
          <div class="stat-value">{{ stats.pending || '-' }}</div>
          <div class="stat-label">待审核</div>
          <el-icon class="stat-icon"><Clock /></el-icon>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-danger">
          <div class="stat-value">{{ logStats.total || '-' }}</div>
          <div class="stat-label">切换次数</div>
          <el-icon class="stat-icon"><Refresh /></el-icon>
        </el-card>
      </el-col>
    </el-row>

    <!-- 近期切换记录 + 近 7 日趋势 -->
    <el-row :gutter="20">
      <el-col :span="14">
        <el-card shadow="hover">
          <template #header>
            <span>最近切换记录</span>
          </template>
          <el-table :data="recentLogs" stripe v-loading="logLoading" size="small">
            <el-table-column prop="wallpaper_title" label="壁纸" min-width="140" show-overflow-tooltip />
            <el-table-column prop="device_name" label="设备" width="160" />
            <el-table-column prop="result" label="结果" width="80">
              <template #default="{ row }">
                <el-tag :type="row.result === 'success' ? 'success' : 'danger'" size="small">
                  {{ row.result === 'success' ? '成功' : '失败' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="时间" width="170" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="10">
        <el-card shadow="hover">
          <template #header>
            <span>近 7 日切换趋势</span>
          </template>
          <div ref="chartRef" style="height: 280px"></div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
/**
 * Class Wallpaper - 控制台页面
 * 显示统计概览、切换记录、趋势图
 */
import { ref, onMounted, nextTick } from 'vue';
import { Picture, CircleCheck, Clock, Refresh } from '@element-plus/icons-vue';
import { getLogList, getLogStats } from '@/api/log';
import request from '@/utils/request';

const stats = ref({ total: 0, approved: 0, pending: 0, rejected: 0 });
const logStats = ref({ total: 0, success: 0, failed: 0, dailyStats: [] });
const recentLogs = ref([]);
const logLoading = ref(false);
const chartRef = ref(null);

// 加载壁纸统计
async function loadStats() {
  try {
    const res = await request.get('/wallpapers/stats');
    stats.value = res.data;
  } catch (_) { /* ignore */ }
}

// 加载切换统计
async function loadLogStats() {
  try {
    const res = await getLogStats();
    logStats.value = res.data;
  } catch (_) { /* ignore */ }
}

// 加载最近切换记录
async function loadRecentLogs() {
  logLoading.value = true;
  try {
    const res = await getLogList({ page: 1, pageSize: 8 });
    recentLogs.value = res.data.list;
  } catch (_) { /* ignore */ }
  logLoading.value = false;
}

// 渲染趋势图（简单的 ECharts 风格条形图，用纯 CSS 实现）
function renderChart() {
  nextTick(() => {
    const el = chartRef.value;
    if (!el || !logStats.value.dailyStats?.length) {
      if (el) el.innerHTML = '<div style="text-align:center;padding-top:120px;color:#999">暂无数据</div>';
      return;
    }

    const data = logStats.value.dailyStats;
    const maxVal = Math.max(...data.map(d => d.count), 1);

    el.innerHTML = `
      <div style="display:flex;align-items:flex-end;height:220px;gap:12px;padding:20px 10px 0">
        ${data.map(d => `
          <div style="flex:1;display:flex;flex-direction:column;align-items:center;height:100%">
            <div style="
              width:100%; max-width:40px;
              height:${(d.count / maxVal * 180)}px;
              background:linear-gradient(to top, #409eff, #79bbff);
              border-radius:4px 4px 0 0;
              transition:height 0.3s;
            "></div>
            <span style="font-size:11px;color:#666;margin-top:6px;transform:rotate(-30deg);white-space:nowrap">
              ${d.date.slice(5)}
            </span>
            <span style="font-size:12px;color:#333;font-weight:600">${d.count}</span>
          </div>
        `).join('')}
      </div>
    `;
  });
}

onMounted(async () => {
  await Promise.all([loadStats(), loadLogStats(), loadRecentLogs()]);
  renderChart();
});
</script>

<style scoped>
.dashboard {
  max-width: 1200px;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  position: relative;
  border-left: 4px solid #409eff;
}
.stat-card.stat-success { border-left-color: #67c23a; }
.stat-card.stat-warning { border-left-color: #e6a23c; }
.stat-card.stat-danger  { border-left-color: #f56c6c; }

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 4px;
}

.stat-icon {
  position: absolute;
  right: 20px;
  top: 20px;
  font-size: 36px;
  color: #c0c4cc;
}
</style>
