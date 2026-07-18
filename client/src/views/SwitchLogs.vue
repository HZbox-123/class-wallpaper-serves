<template>
  <div class="switch-logs">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ logStats.total || 0 }}</div>
          <div class="stat-label">总切换次数</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-success">
          <div class="stat-value">{{ logStats.success || 0 }}</div>
          <div class="stat-label">成功</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card stat-danger">
          <div class="stat-value">{{ logStats.failed || 0 }}</div>
          <div class="stat-label">失败</div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-value">{{ successRate }}%</div>
          <div class="stat-label">成功率</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 筛选 + 表格 -->
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">切换记录</div>
      </template>

      <el-form :inline="true" :model="filters" size="small" class="filter-form">
        <el-form-item label="结果">
          <el-select v-model="filters.result" clearable placeholder="全部" style="width:110px">
            <el-option label="成功" value="success" />
            <el-option label="失败" value="failed" />
          </el-select>
        </el-form-item>
        <el-form-item label="设备">
          <el-input v-model="filters.deviceName" placeholder="设备名称" clearable style="width:160px" />
        </el-form-item>
        <el-form-item label="起止日期">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width:240px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadList">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="wallpaper_title" label="壁纸" min-width="160" show-overflow-tooltip />
        <el-table-column prop="device_name" label="设备" width="160" />
        <el-table-column prop="result" label="结果" width="80">
          <template #default="{ row }">
            <el-tag :type="row.result === 'success' ? 'success' : 'danger'" size="small">
              {{ row.result === 'success' ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="error_message" label="错误信息" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">
            <span :style="{ color: row.error_message ? '#f56c6c' : '#909399' }">
              {{ row.error_message || '-' }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="切换时间" width="170" />
      </el-table>

      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="loadList"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
/**
 * Class Wallpaper - 切换记录页面
 */
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { getLogList, getLogStats } from '@/api/log';

const loading = ref(false);
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const logStats = ref({ total: 0, success: 0, failed: 0, dailyStats: [] });
const dateRange = ref(null);

const filters = reactive({
  result: '',
  deviceName: '',
});

const successRate = computed(() => {
  const t = logStats.value.total || 0;
  if (t === 0) return 100;
  return Math.round((logStats.value.success / t) * 100);
});

async function loadStats() {
  try {
    const res = await getLogStats();
    logStats.value = res.data;
  } catch (_) { /* ignore */ }
}

async function loadList() {
  loading.value = true;
  try {
    const params = {
      page: page.value,
      pageSize: pageSize.value,
    };
    if (filters.result) params.result = filters.result;
    if (filters.deviceName) params.deviceName = filters.deviceName;
    if (dateRange.value) {
      params.startDate = dateRange.value[0];
      params.endDate = dateRange.value[1];
    }

    const res = await getLogList(params);
    list.value = res.data.list;
    total.value = res.data.pagination.total;
  } catch (_) { /* ignore */ }
  loading.value = false;
}

function resetFilters() {
  filters.result = '';
  filters.deviceName = '';
  dateRange.value = null;
  page.value = 1;
  loadList();
}

onMounted(() => {
  loadStats();
  loadList();
});
</script>

<style scoped>
.stats-row { margin-bottom: 20px; }
.stat-card { border-left: 4px solid #409eff; }
.stat-card.stat-success { border-left-color: #67c23a; }
.stat-card.stat-danger { border-left-color: #f56c6c; }
.stat-value { font-size: 28px; font-weight: 700; color: #303133; }
.stat-label { font-size: 14px; color: #909399; margin-top: 4px; }
.filter-form { margin-bottom: 16px; }
.card-header { font-weight: 600; }
.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 16px; }
</style>
