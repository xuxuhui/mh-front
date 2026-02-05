<template>
  <div class="combo-group-page">
    <ContentWrap>
      <div class="combo-group-header">
        <div>
          <div class="title">组合分类管理</div>
          <div class="subtitle">管理合宠组合的分组，支持排序、启用/禁用、删除</div>
        </div>
        <div class="actions">
          <el-button size="small" @click="loadData" :loading="loading">刷新</el-button>
          <el-button size="small" type="primary" @click="openCreate">新增分类</el-button>
          <el-button size="small" type="success" :disabled="!groups.length" :loading="savingSort" @click="handleSaveSort">
            保存排序
          </el-button>
        </div>
      </div>
      <el-table :data="groups" v-loading="loading" border>
        <el-table-column prop="name" label="名称" min-width="140" />
        <el-table-column prop="key" label="标识 Key" min-width="120" />
        <el-table-column label="排序" min-width="120">
          <template #default="{ row }">
            <span>{{ row.sort }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" min-width="100">
          <template #default="{ row }">
            <el-switch v-model="row.enabled" @change="(val) => handleToggle(row, val)" />
          </template>
        </el-table-column>
        <el-table-column prop="comboCount" label="组合数" min-width="100" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" text type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button size="small" text type="danger" :disabled="row.comboCount > 0" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </ContentWrap>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增分类' : '编辑分类'" width="420px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入名称" maxlength="32" show-word-limit />
        </el-form-item>
        <el-form-item label="标识 Key" prop="key">
          <el-input v-model="form.key" placeholder="请输入唯一 key" maxlength="32" show-word-limit />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="启用" prop="enabled">
          <el-switch v-model="form.enabled" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { reactive, ref } from 'vue'
import { useMessage } from '@/hooks/web/useMessage'
import {
  createComboGroup,
  deleteComboGroup,
  getComboGroups,
  sortComboGroups,
  updateComboGroup,
  type ComboGroup
} from '@/api/hc'

defineOptions({ name: 'HcComboGroup' })

const message = useMessage()

const loading = ref(false)
const saving = ref(false)
const savingSort = ref(false)
const groups = ref<ComboGroup[]>([])
const sortMap = reactive<Record<number, number>>({})

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const formRef = ref()
const form = reactive({
  id: 0,
  name: '',
  key: '',
  sort: 0,
  enabled: true
})

const rules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }, { max: 32, message: '最长 32 字', trigger: 'blur' }],
  key: [{ required: true, message: '请输入 key', trigger: 'blur' }, { max: 32, message: '最长 32 字', trigger: 'blur' }]
}

const resetForm = () => {
  form.id = 0
  form.name = ''
  form.key = ''
  form.sort = 0
  form.enabled = true
}

const syncSortMap = () => {
  Object.keys(sortMap).forEach((k) => delete sortMap[Number(k)])
  groups.value.forEach((item) => {
    sortMap[item.id] = item.sort
  })
}

const loadData = async () => {
  loading.value = true
  try {
    const list = await getComboGroups()
    groups.value = list
    syncSortMap()
  } finally {
    loading.value = false
  }
}

const openCreate = () => {
  resetForm()
  dialogMode.value = 'create'
  dialogVisible.value = true
}

const openEdit = (row: ComboGroup) => {
  resetForm()
  form.id = row.id
  form.name = row.name
  form.key = row.key
  form.sort = row.sort
  form.enabled = row.enabled
  dialogMode.value = 'edit'
  dialogVisible.value = true
}

const handleSubmit = async () => {
  const formInstance = formRef.value as any
  await formInstance?.validate()
  saving.value = true
  try {
    if (dialogMode.value === 'create') {
      await createComboGroup({
        name: form.name,
        key: form.key,
        sort: form.sort,
        enabled: form.enabled
      })
      message.success('新增成功')
    } else {
      await updateComboGroup(form.id, {
        name: form.name,
        key: form.key,
        sort: form.sort,
        enabled: form.enabled
      })
      message.success('更新成功')
    }
    dialogVisible.value = false
    await loadData()
  } finally {
    saving.value = false
  }
}

const handleDelete = async (row: ComboGroup) => {
  await message.confirm('删除后分类内组合会被清空分类，确认删除吗？')
  await deleteComboGroup(row.id)
  message.success('删除成功')
  await loadData()
}

const handleToggle = async (row: ComboGroup, val: boolean) => {
  await updateComboGroup(row.id, {
    name: row.name,
    key: row.key,
    sort: sortMap[row.id] ?? row.sort,
    enabled: val
  })
  message.success(val ? '已启用' : '已禁用')
  await loadData()
}

const handleSaveSort = async () => {
  if (!groups.value.length) return
  savingSort.value = true
  try {
    const items = groups.value.map((item) => ({ id: item.id, sort: Number(sortMap[item.id] ?? item.sort) || 0 }))
    await sortComboGroups(items)
    message.success('排序已保存')
    await loadData()
  } finally {
    savingSort.value = false
  }
}

loadData()
</script>

<style scoped>
.combo-group-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.combo-group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.combo-group-header .title {
  font-size: 18px;
  font-weight: 700;
}
.combo-group-header .subtitle {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
