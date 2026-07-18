<template>
  <div class="category-list">
    <el-card shadow="hover">
      <template #header>
        <div class="card-header">
          <span>分类管理</span>
          <el-button type="primary" size="small" @click="openCreate">
            <el-icon><Plus /></el-icon> 新增分类
          </el-button>
        </div>
      </template>

      <el-table :data="list" v-loading="loading" stripe style="width:100%">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="name" label="分类名称" min-width="140" />
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        <el-table-column prop="sort_order" label="排序" width="70" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="170" />
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="openEdit(row)">编辑</el-button>
            <el-popconfirm title="确定删除此分类？" @confirm="handleDelete(row.id)">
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
      :title="dialog.isEdit ? '编辑分类' : '新增分类'"
      width="480px"
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分类名称" maxlength="50" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="可选" maxlength="200" />
        </el-form-item>
        <el-form-item label="排序" prop="sortOrder">
          <el-input-number v-model="form.sortOrder" :min="0" :max="999" />
          <span class="form-tip">数字越小越靠前</span>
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
 * Class Wallpaper - 分类管理页面
 */
import { ref, reactive, onMounted } from 'vue';
import { Plus } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { getCategoryList, createCategory, updateCategory, deleteCategory } from '@/api/category';

const loading = ref(false);
const submitting = ref(false);
const list = ref([]);
const formRef = ref(null);

const dialog = reactive({
  visible: false,
  isEdit: false,
});

const form = reactive({
  id: null,
  name: '',
  description: '',
  sortOrder: 0,
  status: 1,
});

const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
};

async function loadList() {
  loading.value = true;
  try {
    const res = await getCategoryList();
    list.value = res.data;
  } catch (_) { /* ignore */ }
  loading.value = false;
}

function openCreate() {
  dialog.isEdit = false;
  form.id = null;
  form.name = '';
  form.description = '';
  form.sortOrder = 0;
  form.status = 1;
  dialog.visible = true;
}

function openEdit(row) {
  dialog.isEdit = true;
  form.id = row.id;
  form.name = row.name;
  form.description = row.description || '';
  form.sortOrder = row.sort_order;
  form.status = row.status;
  dialog.visible = true;
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => {});
  if (!valid) return;

  submitting.value = true;
  try {
    if (dialog.isEdit) {
      await updateCategory(form.id, {
        name: form.name,
        description: form.description || null,
        sortOrder: form.sortOrder,
        status: form.status,
      });
      ElMessage.success('更新成功');
    } else {
      await createCategory({
        name: form.name,
        description: form.description || null,
        sortOrder: form.sortOrder,
      });
      ElMessage.success('创建成功');
    }
    dialog.visible = false;
    await loadList();
  } catch (_) { /* ignore */ }
  submitting.value = false;
}

async function handleDelete(id) {
  try {
    await deleteCategory(id);
    ElMessage.success('删除成功');
    await loadList();
  } catch (_) { /* ignore */ }
}

onMounted(loadList);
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
