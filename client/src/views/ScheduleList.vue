<template>
  <div class="schedule-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>切换计划</span>
          <el-button type="primary" size="small" @click="openCreate">
            <el-icon><Plus /></el-icon> 新建计划
          </el-button>
        </div>
      </template>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="name" label="计划名称" width="140" />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="typeTag(row.type)" size="small">{{ typeLabel(row.type) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="触发时间" width="200">
          <template #default="{ row }">
            <span v-if="row.type === 'daily'">每天 {{ row.time }}</span>
            <span v-else-if="row.type === 'weekly'">周{{ weekMap[row.week_day] }} {{ row.time }}</span>
            <span v-else-if="row.type === 'interval'">每 {{ row.interval_minutes }} 分钟</span>
          </template>
        </el-table-column>
        <el-table-column prop="category_name" label="指定分类" width="120">
          <template #default="{ row }">{{ row.category_name || '全部' }}</template>
        </el-table-column>
        <el-table-column prop="is_active" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
              {{ row.is_active ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="last_run_at" label="上次执行" width="170" />
        <el-table-column prop="created_at" label="创建时间" width="170" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="openEdit(row)">编辑</el-button>
            <el-popconfirm title="确定删除此计划？" @confirm="handleDelete(row.id)">
              <template #reference>
                <el-button type="danger" link size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.isEdit ? '编辑计划' : '新建计划'"
      width="520px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="计划名称" prop="name">
          <el-input v-model="form.name" maxlength="100" />
        </el-form-item>
        <el-form-item label="切换类型" prop="type">
          <el-radio-group v-model="form.type">
            <el-radio value="daily">每日</el-radio>
            <el-radio value="weekly">每周</el-radio>
            <el-radio value="interval">间隔</el-radio>
          </el-radio-group>
        </el-form-item>
        <template v-if="form.type === 'daily'">
          <el-form-item label="触发时间" prop="time">
            <el-time-picker v-model="form.timeObj" format="HH:mm" placeholder="选择时间" />
          </el-form-item>
        </template>
        <template v-if="form.type === 'weekly'">
          <el-form-item label="星期" prop="weekDay">
            <el-select v-model="form.weekDay" placeholder="选择星期">
              <el-option label="周日" :value="0" />
              <el-option label="周一" :value="1" />
              <el-option label="周二" :value="2" />
              <el-option label="周三" :value="3" />
              <el-option label="周四" :value="4" />
              <el-option label="周五" :value="5" />
              <el-option label="周六" :value="6" />
            </el-select>
          </el-form-item>
          <el-form-item label="触发时间" prop="time">
            <el-time-picker v-model="form.timeObj" format="HH:mm" placeholder="选择时间" />
          </el-form-item>
        </template>
        <template v-if="form.type === 'interval'">
          <el-form-item label="间隔分钟" prop="intervalMinutes">
            <el-input-number v-model="form.intervalMinutes" :min="1" :max="1440" />
            <span class="form-tip">分钟</span>
          </el-form-item>
        </template>
        <el-form-item label="壁纸分类">
          <el-select v-model="form.categoryId" clearable placeholder="全部壁纸">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
          <span class="form-tip">不选则从所有壁纸中随机</span>
        </el-form-item>
        <el-form-item v-if="dialog.isEdit" label="启用">
          <el-switch v-model="form.isActive" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
/**
 * Class Wallpaper - 切换计划管理页面
 */
import { ref, reactive, onMounted } from 'vue';
import { Plus } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { getScheduleList, createSchedule, updateSchedule, deleteSchedule } from '@/api/schedule';
import { getCategoryList } from '@/api/category';

const loading = ref(false);
const submitting = ref(false);
const list = ref([]);
const categories = ref([]);
const formRef = ref(null);

const weekMap = ['日', '一', '二', '三', '四', '五', '六'];

const dialog = reactive({ visible: false, isEdit: false });

const form = reactive({
  id: null, name: '', type: 'daily', timeObj: null,
  time: '08:00:00', weekDay: 1, intervalMinutes: 60,
  categoryId: null, isActive: 1,
});

const rules = {
  name: [{ required: true, message: '请输入计划名称', trigger: 'blur' }],
};

function typeLabel(type) {
  const map = { daily: '每日', weekly: '每周', interval: '间隔' };
  return map[type] || type;
}
function typeTag(type) {
  const map = { daily: '', weekly: 'warning', interval: 'info' };
  return map[type] || '';
}

async function loadList() {
  loading.value = true;
  try {
    const res = await getScheduleList();
    list.value = res.data;
  } catch (_) { /* ignore */ }
  loading.value = false;
}

async function loadCategories() {
  try {
    const res = await getCategoryList();
    categories.value = res.data;
  } catch (_) { /* ignore */ }
}

function resetForm() {
  form.id = null;
  form.name = '';
  form.type = 'daily';
  form.timeObj = null;
  form.time = '08:00:00';
  form.weekDay = 1;
  form.intervalMinutes = 60;
  form.categoryId = null;
  form.isActive = 1;
}

function openCreate() {
  dialog.isEdit = false;
  resetForm();
  dialog.visible = true;
}

function openEdit(row) {
  dialog.isEdit = true;
  form.id = row.id;
  form.name = row.name;
  form.type = row.type;
  form.time = row.time;
  form.weekDay = row.week_day;
  form.intervalMinutes = row.interval_minutes;
  form.categoryId = row.category_id;
  form.isActive = row.is_active;

  // 解析 time 字符串为 Date 对象供 TimePicker 使用
  if (row.time) {
    const [h, m] = row.time.split(':');
    const d = new Date();
    d.setHours(parseInt(h), parseInt(m), 0);
    form.timeObj = d;
  }
  dialog.visible = true;
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => {});
  if (!valid) return;

  // 将 timeObj 转为 HH:mm:ss 格式
  let timeStr = form.time;
  if (form.timeObj) {
    const d = new Date(form.timeObj);
    timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:00`;
  }

  const payload = {
    name: form.name,
    type: form.type,
    time: timeStr,
    weekDay: form.type === 'weekly' ? form.weekDay : undefined,
    intervalMinutes: form.type === 'interval' ? form.intervalMinutes : undefined,
    categoryId: form.categoryId || null,
    isActive: form.isActive,
  };

  submitting.value = true;
  try {
    if (dialog.isEdit) {
      await updateSchedule(form.id, payload);
      ElMessage.success('更新成功');
    } else {
      await createSchedule(payload);
      ElMessage.success('创建成功');
    }
    dialog.visible = false;
    await loadList();
  } catch (_) { /* ignore */ }
  submitting.value = false;
}

async function handleDelete(id) {
  try {
    await deleteSchedule(id);
    ElMessage.success('删除成功');
    await loadList();
  } catch (_) { /* ignore */ }
}

onMounted(async () => {
  await Promise.all([loadList(), loadCategories()]);
});
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.form-tip {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}
</style>
