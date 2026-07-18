<template>
  <div class="wallpaper-list">
    <!-- 筛选栏 -->
    <el-card shadow="hover" class="filter-card">
      <el-form :inline="true" :model="filters" size="small">
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部" style="width:120px">
            <el-option label="已审核" value="approved" />
            <el-option label="待审核" value="pending" />
            <el-option label="已拒绝" value="rejected" />
          </el-select>
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="filters.categoryId" clearable placeholder="全部" style="width:140px">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="filters.keyword" placeholder="标题/描述" clearable style="width:180px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadList">查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Upload" @click="openUpload">上传壁纸</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 壁纸表格 -->
    <el-card shadow="hover">
      <el-table :data="list" v-loading="loading" stripe style="width:100%">
        <el-table-column label="预览" width="100">
          <template #default="{ row }">
            <el-image
              :src="row.file_url"
              style="width:80px;height:50px;border-radius:4px"
              fit="cover"
              :preview-src-list="[row.file_url]"
              preview-teleported
            >
              <template #error>
                <div style="width:80px;height:50px;background:#f0f2f5;display:flex;align-items:center;justify-content:center;font-size:12px;color:#999">加载失败</div>
              </template>
            </el-image>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="140" show-overflow-tooltip />
        <el-table-column prop="category_name" label="分类" width="100" />
        <el-table-column prop="uploader_name" label="上传者" width="100" />
        <el-table-column label="文件大小" width="100">
          <template #default="{ row }">{{ formatSize(row.file_size) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag v-if="row.status === 'approved'" type="success" size="small">已审核</el-tag>
            <el-tag v-else-if="row.status === 'pending'" type="warning" size="small">待审核</el-tag>
            <el-tag v-else type="danger" size="small">已拒绝</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="上传时间" width="170" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button v-if="userStore.isAdmin && row.status === 'pending'" type="success" link size="small" @click="openReview(row)">审核</el-button>
            <el-button v-if="canEdit(row)" type="primary" link size="small" @click="openEdit(row)">编辑</el-button>
            <el-popconfirm title="确定删除此壁纸？" @confirm="handleDelete(row)">
              <template #reference>
                <el-button type="danger" link size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @current-change="loadList"
          @size-change="loadList"
        />
      </div>
    </el-card>

    <!-- 上传对话框 -->
    <el-dialog v-model="uploadVisible" title="上传壁纸" width="520px" :close-on-click-modal="false">
      <el-form ref="uploadFormRef" :model="uploadForm" :rules="uploadRules" label-width="80px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="uploadForm.title" placeholder="请输入壁纸标题" maxlength="100" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="uploadForm.description" type="textarea" :rows="2" placeholder="可选" maxlength="500" />
        </el-form-item>
        <el-form-item label="分类" prop="categoryId">
          <el-select v-model="uploadForm.categoryId" clearable placeholder="选择分类" style="width:100%">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="文件" prop="file">
          <el-upload
            ref="uploadRef"
            :auto-upload="false"
            :limit="1"
            :on-change="handleFileChange"
            accept="image/jpeg,image/png,image/gif,image/webp"
          >
            <el-button type="primary" plain>选择文件</el-button>
            <template #tip>
              <span style="font-size:12px;color:#909399;margin-left:8px">支持 JPG/PNG/GIF/WebP，最大 10MB</span>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="uploadVisible = false">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="handleUpload">上传</el-button>
      </template>
    </el-dialog>

    <!-- 审核对话框 -->
    <el-dialog v-model="reviewVisible" title="审核壁纸" width="450px">
      <p style="margin-bottom:12px;font-weight:600">{{ reviewTarget?.title }}</p>
      <el-radio-group v-model="reviewStatus" style="margin-bottom:16px">
        <el-radio-button value="approved">通过</el-radio-button>
        <el-radio-button value="rejected">拒绝</el-radio-button>
      </el-radio-group>
      <el-input
        v-if="reviewStatus === 'rejected'"
        v-model="reviewReason"
        type="textarea"
        :rows="3"
        placeholder="请填写拒绝原因"
      />
      <template #footer>
        <el-button @click="reviewVisible = false">取消</el-button>
        <el-button type="primary" :loading="reviewing" @click="handleReview">确定</el-button>
      </template>
    </el-dialog>

    <!-- 编辑对话框（标题/描述/分类） -->
    <el-dialog v-model="editVisible" title="编辑壁纸" width="480px">
      <el-form ref="editFormRef" :model="editForm" label-width="80px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="editForm.title" maxlength="100" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="editForm.description" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
        <el-form-item label="分类" prop="categoryId">
          <el-select v-model="editForm.categoryId" clearable placeholder="选择分类" style="width:100%">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSaveEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
/**
 * Class Wallpaper - 壁纸管理页面
 */
import { ref, reactive, onMounted, computed } from 'vue';
import { Upload } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { getWallpaperList, uploadWallpaper, deleteWallpaper, reviewWallpaper, getWallpaperDetail } from '@/api/wallpaper';
import { getCategoryList } from '@/api/category';
import { useUserStore } from '@/stores/user';

const userStore = useUserStore();

// 数据
const list = ref([]);
const categories = ref([]);
const loading = ref(false);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);

// 筛选
const filters = reactive({
  status: '',
  categoryId: '',
  keyword: '',
});

function resetFilters() {
  filters.status = '';
  filters.categoryId = '';
  filters.keyword = '';
  page.value = 1;
  loadList();
}

// 工具函数
function formatSize(bytes) {
  if (!bytes) return '-';
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

function canEdit(row) {
  if (userStore.isAdmin) return true;
  return row.uploader_id === userStore.userInfo?.id && row.status === 'pending';
}

// 加载分类
async function loadCategories() {
  try {
    const res = await getCategoryList();
    categories.value = res.data;
  } catch (_) { /* ignore */ }
}

// 加载壁纸列表
async function loadList() {
  loading.value = true;
  try {
    const res = await getWallpaperList({
      page: page.value,
      pageSize: pageSize.value,
      status: filters.status || undefined,
      categoryId: filters.categoryId || undefined,
      keyword: filters.keyword || undefined,
    });
    list.value = res.data.list;
    total.value = res.data.pagination.total;
  } catch (_) { /* ignore */ }
  loading.value = false;
}

// ====== 上传 ======
const uploadVisible = ref(false);
const uploading = ref(false);
const uploadFormRef = ref(null);
const uploadRef = ref(null);
const uploadForm = reactive({ title: '', description: '', categoryId: null, file: null });
const uploadRules = { title: [{ required: true, message: '请输入标题', trigger: 'blur' }] };

function openUpload() {
  uploadForm.title = '';
  uploadForm.description = '';
  uploadForm.categoryId = null;
  uploadForm.file = null;
  uploadVisible.value = true;
}

function handleFileChange(file) {
  uploadForm.file = file.raw;
}

async function handleUpload() {
  const valid = await uploadFormRef.value.validate().catch(() => {});
  if (!valid) return;
  if (!uploadForm.file) { ElMessage.warning('请选择文件'); return; }

  uploading.value = true;
  try {
    const fd = new FormData();
    fd.append('file', uploadForm.file);
    fd.append('title', uploadForm.title);
    fd.append('description', uploadForm.description);
    fd.append('categoryId', uploadForm.categoryId || '');
    await uploadWallpaper(fd);
    ElMessage.success('上传成功');
    uploadVisible.value = false;
    await loadList();
  } catch (_) { /* ignore */ }
  uploading.value = false;
}

// ====== 审核 ======
const reviewVisible = ref(false);
const reviewing = ref(false);
const reviewTarget = ref(null);
const reviewStatus = ref('approved');
const reviewReason = ref('');

function openReview(row) {
  reviewTarget.value = row;
  reviewStatus.value = 'approved';
  reviewReason.value = '';
  reviewVisible.value = true;
}

async function handleReview() {
  if (reviewStatus.value === 'rejected' && !reviewReason.value) {
    ElMessage.warning('拒绝时必须填写原因');
    return;
  }
  reviewing.value = true;
  try {
    await reviewWallpaper(reviewTarget.value.id, {
      status: reviewStatus.value,
      reason: reviewReason.value || null,
    });
    ElMessage.success('审核完成');
    reviewVisible.value = false;
    await loadList();
  } catch (_) { /* ignore */ }
  reviewing.value = false;
}

// ====== 编辑 ======
const editVisible = ref(false);
const saving = ref(false);
const editFormRef = ref(null);
const editForm = reactive({ id: null, title: '', description: '', categoryId: null });

function openEdit(row) {
  editForm.id = row.id;
  editForm.title = row.title;
  editForm.description = row.description || '';
  editForm.categoryId = row.category_id;
  editVisible.value = true;
}

async function handleSaveEdit() {
  saving.value = true;
  try {
    const { updateWallpaper } = await import('@/api/wallpaper');
    await updateWallpaper(editForm.id, {
      title: editForm.title,
      description: editForm.description || null,
      categoryId: editForm.categoryId || null,
    });
    ElMessage.success('更新成功');
    editVisible.value = false;
    await loadList();
  } catch (_) { /* ignore */ }
  saving.value = false;
}

// ====== 删除 ======
async function handleDelete(row) {
  try {
    await deleteWallpaper(row.id);
    ElMessage.success('删除成功');
    await loadList();
  } catch (_) { /* ignore */ }
}

onMounted(() => {
  loadCategories();
  loadList();
});
</script>

<style scoped>
.filter-card {
  margin-bottom: 16px;
}
.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
