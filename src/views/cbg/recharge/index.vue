<template>
  <div class="recharge-page">
    <ContentWrap>
      <div class="filter-bar">
        <el-date-picker
          v-model="filters.dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          size="small"
        />
        <el-input
          v-model="filters.remark"
          placeholder="搜索备注..."
          size="small"
          clearable
          class="remark-input"
        />
        <el-button type="primary" size="small" :loading="loading" @click="handleSearch">查询</el-button>
        <el-button size="small" @click="handleReset">重置</el-button>
        <div class="filter-spacer"></div>
        <el-button size="small" @click="quickRange('week')">本周</el-button>
        <el-button size="small" @click="quickRange('month')">本月</el-button>
        <el-button type="primary" size="small" @click="openModal('create')">新增充值</el-button>
      </div>

      <el-table :data="tableData" v-loading="loading" style="width: 100%" size="small">
        <el-table-column prop="rechargeDate" label="充值日期" min-width="120" />
        <el-table-column prop="amount" label="充值金额" min-width="140" align="right">
          <template #default="{ row }">
            {{ formatMoney(row.amount) }}
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="180" show-overflow-tooltip />
        <el-table-column prop="createdAt" label="创建时间" min-width="160">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openModal('edit', row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!loading && !tableData.length" description="暂无充值记录" />
      <el-pagination
        v-model:current-page="pagination.pageNo"
        v-model:page-size="pagination.pageSize"
        :total="total"
        layout="total, prev, pager, next, sizes"
        :page-sizes="[10, 20, 50]"
        small
        background
        @current-change="handlePageChange"
        @size-change="handlePageSizeChange"
      />
    </ContentWrap>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增充值' : '编辑充值'" width="420px" destroy-on-close>
      <el-form :model="dialogForm" label-width="90px">
        <el-form-item label="充值日期" required>
          <el-date-picker
            v-model="dialogForm.rechargeDate"
            type="date"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            placeholder="请选择日期"
            :disabled-date="(date) => date.getTime() > Date.now()"
          />
        </el-form-item>
        <el-form-item label="充值金额" required>
          <el-input-number v-model="dialogForm.amount" :min="0" :precision="2" :controls="false" class="amount-input" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="dialogForm.remark" placeholder="备注（可选）" clearable />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" :disabled="dialogSubmitDisabled" @click="handleDialogSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createRecharge, deleteRecharge, pageRecharge, updateRecharge, type RechargeRecord } from '@/api/cbg/recharge'

const loading = ref(false)
const submitting = ref(false)
const tableData = ref<RechargeRecord[]>([])
const total = ref(0)
const pagination = reactive({
  pageNo: 1,
  pageSize: 10
})

const filters = reactive({
  dateRange: [] as string[],
  remark: ''
})

const formatMoney = (val?: number) => {
  const num = Number(val || 0)
  return `¥${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
const formatDateTime = (val?: string | number) => {
  if (!val) return ''
  const ts = typeof val === 'number' ? val : Number(val)
  if (!Number.isNaN(ts) && String(val).length > 10) {
    return dayjs(ts).format('YYYY-MM-DD HH:mm:ss')
  }
  return dayjs(val).format('YYYY-MM-DD HH:mm:ss')
}

const fetchList = async () => {
  loading.value = true
  try {
    const resp = await pageRecharge({
      pageNo: pagination.pageNo,
      pageSize: pagination.pageSize,
      startDate: filters.dateRange?.[0],
      endDate: filters.dateRange?.[1],
      remark: filters.remark?.trim() || undefined
    })
    tableData.value = resp.list || []
    total.value = resp.total || 0
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.pageNo = 1
  fetchList()
}

const handleReset = () => {
  filters.dateRange = []
  filters.remark = ''
  pagination.pageNo = 1
  fetchList()
}

const quickRange = (type: 'week' | 'month') => {
  const end = dayjs()
  const start = type === 'week' ? end.startOf('week') : end.startOf('month')
  filters.dateRange = [start.format('YYYY-MM-DD'), end.format('YYYY-MM-DD')]
  handleSearch()
}

const handlePageChange = (page: number) => {
  pagination.pageNo = page
  fetchList()
}

const handlePageSizeChange = (size: number) => {
  pagination.pageSize = size
  pagination.pageNo = 1
  fetchList()
}

const dialogVisible = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const currentEditId = ref<number | null>(null)
const dialogForm = reactive({
  rechargeDate: dayjs().format('YYYY-MM-DD'),
  amount: null as number | null,
  remark: ''
})
const dialogSubmitDisabled = computed(
  () => !dialogForm.rechargeDate || dialogForm.amount === null || dialogForm.amount < 0
)

const openModal = (mode: 'create' | 'edit', row?: RechargeRecord) => {
  dialogMode.value = mode
  if (mode === 'edit' && row) {
    currentEditId.value = row.id
    dialogForm.rechargeDate = row.rechargeDate
    dialogForm.amount = row.amount
    dialogForm.remark = row.remark || ''
  } else {
    currentEditId.value = null
    dialogForm.rechargeDate = dayjs().format('YYYY-MM-DD')
    dialogForm.amount = null
    dialogForm.remark = ''
  }
  dialogVisible.value = true
}

const handleDialogSave = async () => {
  if (dialogSubmitDisabled.value) return
  submitting.value = true
  try {
    if (dialogMode.value === 'edit' && currentEditId.value) {
      await updateRecharge(currentEditId.value, {
        rechargeDate: dialogForm.rechargeDate,
        amount: Number(dialogForm.amount),
        remark: dialogForm.remark?.trim()
      })
      ElMessage.success('保存成功')
    } else {
      await createRecharge({
        rechargeDate: dialogForm.rechargeDate,
        amount: Number(dialogForm.amount),
        remark: dialogForm.remark?.trim()
      })
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    fetchList()
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (row: RechargeRecord) => {
  try {
    await ElMessageBox.confirm(`确认删除 ${row.rechargeDate} 的充值记录？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await deleteRecharge(row.id)
    ElMessage.success('删除成功')
    fetchList()
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '删除失败')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  fetchList()
})
</script>

<style scoped>
.recharge-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.amount-input {
  width: 180px;
}
.remark-input {
  width: 200px;
}
.filter-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.filter-spacer {
  flex: 1;
  min-width: 40px;
}
</style>
