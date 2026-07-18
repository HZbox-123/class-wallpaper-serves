<template>
  <div class="user-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>用户管理</span>
          <el-button type="primary" size="small" @click="openCreate">
            <el-icon><Plus /></el-icon> 新增用户
          </el-button>
        </div>
      </template>

      <!-- 筛选 -->
      <el-form :inline="true" :model="filters" size="small" class="filter-form">
        <el-form-item label="角色">
          <el-select v-model="filters.role" clearable placeholder="全部" style="width:120px">
            <el-option label="管理员" value="admin" />
            <el-option label="学生" value="student" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部" style="width:120px">
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="filters.keyword" placeholder="用户名/昵称" clearable style="width:180px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadList">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="list" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="nickname" label="昵称" width="120" />
        <el-table-column prop="role" label="角色" width="80">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : 'primary'" size="small">
              {{ row.role === 'admin' ? '管理员' : '学生' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="class_name" label="班级" width="120" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="注册时间" width="170" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="openEdit(row)">编辑</el-button>
            <el-popconfirm
              v-if="row.username !== 'admin'"
              title="确定删除此用户？"
              @confirm="handleDelete(row.id)"
            >
              <template #reference>
                <el-button type="danger" link size="small">删除</el-button>
              </template>
            </el-popconfirm>
            <span v-else style="color:#c0c4cc;font-size:12px">不可删除</span>
          </template>
        </el-table-column>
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

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialog.visible"
      :title="dialog.isEdit ? '编辑用户' : '新增用户'"
      width="480px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" :disabled="dialog.isEdit" placeholder="登录账号" maxlength="50" />
        </el-form-item>
        <el-form-item label="密码" :prop="dialog.isEdit ? '' : 'password'">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            :placeholder="dialog.isEdit ? '留空则不修改' : '至少6位'"
          />
        </el-form-item>
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="form.nickname" placeholder="显示名称" maxlength="50" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" style="width:100%">
            <el-option label="学生" value="student" />
            <el-option label="管理员" value="admin" />
          </el-select>
        </el-form-item>
        <el-form-item label="班级" prop="className">
          <el-input v-model="form.className" placeholder="如：三年级一班" maxlength="100" />
        </el-form-item>
        <el-form-item v-if="dialog.isEdit" label="状态" prop="status">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" />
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
 * Class Wallpaper - 用户管理页面（管理员）
 */
import { ref, reactive, onMounted } from 'vue';
import { Plus } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { getUserList, createUser, updateUser, deleteUser } from '@/api/user';

const loading = ref(false);
const submitting = ref(false);
const list = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const formRef = ref(null);

const filters = reactive({
  role: '',
  status: '',
  keyword: '',
});

const dialog = reactive({
  visible: false,
  isEdit: false,
});

const form = reactive({
  id: null,
  username: '',
  password: '',
  nickname: '',
  role: 'student',
  className: '',
  status: 1,
});

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

async function loadList() {
  loading.value = true;
  try {
    const params = { page: page.value, pageSize: pageSize.value };
    if (filters.role) params.role = filters.role;
    if (filters.status !== '') params.status = filters.status;
    if (filters.keyword) params.keyword = filters.keyword;

    const res = await getUserList(params);
    list.value = res.data.list;
    total.value = res.data.pagination.total;
  } catch (_) { /* ignore */ }
  loading.value = false;
}

function resetFilters() {
  filters.role = '';
  filters.status = '';
  filters.keyword = '';
  page.value = 1;
  loadList();
}

function openCreate() {
  dialog.isEdit = false;
  form.id = null;
  form.username = '';
  form.password = '';
  form.nickname = '';
  form.role = 'student';
  form.className = '';
  form.status = 1;
  dialog.visible = true;
}

function openEdit(row) {
  dialog.isEdit = true;
  form.id = row.id;
  form.username = row.username;
  form.password = '';
  form.nickname = row.nickname || '';
  form.role = row.role;
  form.className = row.class_name || '';
  form.status = row.status;
  dialog.visible = true;
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => {});
  if (!valid) return;

  // 编辑模式密码可为空
  if (dialog.isEdit && !form.password) {
    // 不修改密码
  } else if (form.password && form.password.length < 6) {
    ElMessage.warning('密码长度不能少于6位');
    return;
  }

  submitting.value = true;
  try {
    const data = {
      nickname: form.nickname || undefined,
      role: form.role,
      className: form.className || undefined,
    };
    if (form.password) data.password = form.password;

    if (dialog.isEdit) {
      data.status = form.status;
      await updateUser(form.id, data);
      ElMessage.success('更新成功');
    } else {
      data.username = form.username;
      data.password = form.password;
      await createUser(data);
      ElMessage.success('创建成功');
    }
    dialog.visible = false;
    await loadList();
  } catch (_) { /* ignore */ }
  submitting.value = false;
}

async function handleDelete(id) {
  try {
    await deleteUser(id);
    ElMessage.success('已删除');
    await loadList();
  } catch (_) { /* ignore */ }
}

onMounted(loadList);
</script>

<style scoped>
.card-header { display: flex; justify-content: space-between; align-items: center; }
.filter-form { margin-bottom: 16px; }
.pagination-wrap { display: flex; justify-content: flex-end; margin-top: 16px; }
</style>
