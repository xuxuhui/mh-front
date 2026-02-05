<template>
  <div class="cbg-accounts-page">
    <ContentWrap>
      <div class="toolbar">
        <div>
          <div class="title">账号区管理</div>
          <div class="subtitle">维护藏宝阁账号所在区、等级与化圣状态</div>
        </div>
        <div class="actions">
          <el-button type="primary" @click="openCreate">
            <Icon icon="ep:plus" class="mr-4px" /> 新增账号
          </el-button>
          <el-button @click="handleExport">
            <Icon icon="ep:download" class="mr-4px" /> 导出
          </el-button>
          <el-button @click="handleImport">
            <Icon icon="ep:upload" class="mr-4px" /> 批量导入
          </el-button>
        </div>
      </div>
      <el-form :inline="true" :model="filters" class="filter-bar" size="small">
        <el-form-item label="区">
          <el-input v-model="filters.regionName" placeholder="输入区名" clearable />
        </el-form-item>
        <el-form-item label="账号名称">
          <el-input v-model="filters.accountName" placeholder="输入账号名称" clearable />
        </el-form-item>
        <el-form-item label="等级">
          <div class="range-inputs">
            <el-input-number v-model="filters.levelMin" :min="1" :max="200" :step="1" controls-position="right" />
            <span class="range-sep">-</span>
            <el-input-number v-model="filters.levelMax" :min="1" :max="200" :step="1" controls-position="right" />
          </div>
        </el-form-item>
        <el-form-item label="是否化圣">
          <el-select v-model="filters.isHuasheng" placeholder="全部" clearable>
            <el-option label="全部" :value="null" />
            <el-option label="是" :value="true" />
            <el-option label="否" :value="false" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button @click="handleReset">重置</el-button>
          <el-button type="primary" @click="handleSearch">查询</el-button>
        </el-form-item>
      </el-form>
    </ContentWrap>

    <ContentWrap>
      <el-table
        :data="tableData"
        v-loading="loading"
        style="width: 100%"
        size="small"
        @sort-change="handleSortChange"
      >
        <el-table-column prop="regionName" label="区" min-width="120" />
        <el-table-column prop="accountName" label="账号名称" min-width="160" />
        <el-table-column prop="level" label="等级" width="90" sortable="custom" />
        <el-table-column label="是否化圣" width="110">
          <template #default="{ row }">
            <el-tag :type="row.isHuasheng ? 'success' : 'info'" size="small">
              {{ row.isHuasheng ? '化圣' : '未化圣' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="180" show-overflow-tooltip />
        <el-table-column prop="updatedAt" label="更新时间" min-width="160" sortable="custom">
          <template #default="{ row }">
            {{ row.updatedAt ? formatTime(row.updatedAt) : '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="openEdit(row)">编辑</el-button>
            <el-button type="danger" text size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="table-footer">
        <div class="empty-tip" v-if="!loading && !tableData.length">暂无账号数据，请点击“新增账号”</div>
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :total="total"
          layout="total, prev, pager, next, sizes"
          :page-sizes="[10, 20, 50]"
          small
          background
          @current-change="handlePageChange"
          @size-change="handlePageSizeChange"
        />
      </div>
    </ContentWrap>

    <el-dialog
      v-model="formVisible"
      :title="formMode === 'create' ? '新增账号' : '编辑账号'"
      width="520px"
      destroy-on-close
      @closed="resetForm"
    >
      <el-form ref="formRef" :model="formModel" :rules="formRules" label-width="100px">
        <div class="form-grid">
          <el-form-item prop="regionName" label="区">
            <el-input v-model="formModel.regionName" placeholder="请输入区" />
          </el-form-item>
          <el-form-item prop="accountName" label="账号名称">
            <el-input v-model="formModel.accountName" placeholder="请输入账号名称" />
          </el-form-item>
          <el-form-item prop="level" label="等级">
            <el-input-number v-model="formModel.level" :min="1" :max="200" :step="1" controls-position="right" />
          </el-form-item>
          <el-form-item prop="isHuasheng" label="是否化圣">
            <el-switch v-model="formModel.isHuasheng" active-text="是" inactive-text="否" />
          </el-form-item>
        </div>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formModel.remark" type="textarea" :autosize="{ minRows: 2, maxRows: 4 }" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, reactive, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { createAccount, deleteAccount, listAccounts, updateAccount, type CbgAccount } from '@/api/cbg/account'

const loading = ref(false)
const tableData = ref<CbgAccount[]>([])
const total = ref(0)
const pagination = reactive({
  page: 1,
  pageSize: 10,
  sortBy: '',
  sortOrder: '' as 'ascending' | 'descending' | ''
})

const filters = reactive({
  regionName: '',
  accountName: '',
  levelMin: undefined as number | undefined,
  levelMax: undefined as number | undefined,
  isHuasheng: null as boolean | null
})

const formatTime = (val?: number | string) => (val ? dayjs(val).format('YYYY-MM-DD HH:mm') : '-')

const formVisible = ref(false)
const formRef = ref<FormInstance>()
const formMode = ref<'create' | 'edit'>('create')
const saving = ref(false)
const currentId = ref<number | null>(null)
const formModel = reactive({
  regionName: '',
  accountName: '',
  level: 1,
  isHuasheng: false,
  remark: ''
})

const formRules: FormRules = {
  regionName: [{ required: true, message: '请输入区', trigger: 'blur' }],
  accountName: [{ required: true, message: '请输入账号名称', trigger: 'blur' }],
  level: [
    { required: true, message: '请输入等级', trigger: 'blur' },
    {
      validator: (_: any, value: number, callback: any) => {
        if (value === null || value === undefined) return callback(new Error('请输入等级'))
        if (!Number.isInteger(value) || value < 1 || value > 200) {
          return callback(new Error('等级范围 1-200'))
        }
        return callback()
      },
      trigger: 'blur'
    }
  ]
}

const resetForm = () => {
  formModel.regionName = ''
  formModel.accountName = ''
  formModel.level = 1
  formModel.isHuasheng = false
  formModel.remark = ''
  currentId.value = null
  formRef.value?.clearValidate()
}

const openCreate = () => {
  formMode.value = 'create'
  resetForm()
  formVisible.value = true
}

const openEdit = (row: CbgAccount) => {
  formMode.value = 'edit'
  currentId.value = row.id
  formModel.regionName = row.regionName
  formModel.accountName = row.accountName
  formModel.level = row.level
  formModel.isHuasheng = row.isHuasheng
  formModel.remark = row.remark || ''
  formVisible.value = true
}

const handleExport = () => {
  ElMessage.info('导出功能暂未实现，后续对接')
}

const handleImport = () => {
  ElMessage.info('批量导入入口占位，后续支持文件上传解析')
}

const handleReset = () => {
  filters.regionName = ''
  filters.accountName = ''
  filters.levelMin = undefined
  filters.levelMax = undefined
  filters.isHuasheng = null
  pagination.page = 1
  fetchList()
}

const handleSearch = () => {
  pagination.page = 1
  fetchList()
}

const handlePageChange = (page: number) => {
  pagination.page = page
  fetchList()
}

const handlePageSizeChange = (size: number) => {
  pagination.pageSize = size
  pagination.page = 1
  fetchList()
}

const fetchList = async () => {
  loading.value = true
  try {
    const resp = await listAccounts({
      page: pagination.page,
      pageSize: pagination.pageSize,
      regionName: filters.regionName || undefined,
      accountName: filters.accountName || undefined,
      levelMin: filters.levelMin,
      levelMax: filters.levelMax,
      isHuasheng: filters.isHuasheng
    })
    let items = [...resp.items]
    if (pagination.sortBy && pagination.sortOrder) {
      const factor = pagination.sortOrder === 'ascending' ? 1 : -1
      items.sort((a: any, b: any) => {
        const va = a[pagination.sortBy as keyof CbgAccount]
        const vb = b[pagination.sortBy as keyof CbgAccount]
        if (va === vb) return 0
        return va > vb ? factor : -factor
      })
    }
    tableData.value = items
    total.value = resp.total
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const checkDuplicate = () => {
  const dup = tableData.value.find(
    (item) =>
      item.regionName.trim() === formModel.regionName.trim() &&
      item.accountName.trim() === formModel.accountName.trim() &&
      item.id !== currentId.value
  )
  if (dup) {
    ElMessage.warning('相同区与账号名称已存在，请勿重复添加')
    return true
  }
  return false
}

const handleSave = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  if (checkDuplicate()) return
  saving.value = true
  try {
    const payload = {
      regionName: formModel.regionName.trim(),
      accountName: formModel.accountName.trim(),
      level: Number(formModel.level),
      isHuasheng: !!formModel.isHuasheng,
      remark: formModel.remark?.trim() || ''
    }
    if (formMode.value === 'create') {
      await createAccount(payload)
      ElMessage.success('保存成功')
    } else if (currentId.value) {
      await updateAccount(currentId.value, payload)
      ElMessage.success('保存成功')
    }
    formVisible.value = false
    fetchList()
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '保存失败，请重试')
  } finally {
    saving.value = false
  }
}

const handleDelete = async (row: CbgAccount) => {
  try {
    await ElMessageBox.confirm(`确认删除该账号？（区：${row.regionName}，账号：${row.accountName}）`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
  } catch {
    return
  }
  try {
    await deleteAccount(row.id)
    ElMessage.success('删除成功')
    fetchList()
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '删除失败，请重试')
  }
}

const handleSortChange = (sort: { prop: string; order: 'ascending' | 'descending' | null }) => {
  pagination.sortBy = (sort.prop as string) || ''
  pagination.sortOrder = (sort.order as 'ascending' | 'descending' | '') || ''
  fetchList()
}

fetchList()
</script>

<style scoped>
.cbg-accounts-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.title {
  font-size: 18px;
  font-weight: 700;
}
.subtitle {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: center;
}
.range-inputs {
  display: flex;
  align-items: center;
  gap: 6px;
}
.range-sep {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.table-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 10px;
}
.empty-tip {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(200px, 1fr));
  gap: 12px 16px;
}
@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
