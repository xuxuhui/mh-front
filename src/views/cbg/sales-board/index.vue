<template>
  <div class="sales-board-page">
    <ContentWrap>
      <div class="sales-board-header">
        <div class="header-left">现金流看板</div>
        <div class="header-right">
          <el-date-picker
            v-model="selectedYear"
            type="year"
            size="small"
            format="YYYY 年"
            value-format="YYYY"
            :clearable="false"
            @change="handleYearChange"
          />
        </div>
      </div>
      <el-skeleton :loading="loading" animated :rows="4" v-if="loading">
        <template #template>
          <div class="card-grid">
            <div v-for="n in 6" :key="n" class="card-skeleton"></div>
          </div>
        </template>
      </el-skeleton>
      <template v-else>
        <div v-if="visibleMonths.length" class="card-grid">
          <el-card v-for="item in visibleMonths" :key="item.month" shadow="hover" class="month-card">
            <div class="card-header">
              <span>{{ item.month }} 月</span>
              <el-tag :type="item.profit > 0 ? 'success' : 'danger'" size="small" effect="light">
                {{ item.profit > 0 ? '盈利' : '亏损' }}
              </el-tag>
            </div>
            <div class="profit-block" :class="item.profit > 0 ? 'profit-positive' : 'profit-negative'">
              {{ formatProfit(item.profit) }}
            </div>
            <div class="cashflow-block" :class="cashflow(item) >= 0 ? 'cash-positive' : 'cash-negative'">
              <div class="cashflow-main">现金流 {{ formatProfit(cashflow(item)) }}</div>
              <div class="cashflow-sub">
                {{ cashflow(item) >= 0 ? '本月现金回正' : '现金投入大于回款' }}
              </div>
            </div>
            <div class="block-title">现金情况</div>
            <div class="detail-list">
              <div class="detail-row">
                <span class="label weak">销售回款（去手续费）</span>
                <span class="value emphasis align-right">{{ formatMoney(item.netAmount) }}</span>
              </div>
              <div class="detail-row">
                <span class="label weak">现金投入（充值）</span>
                <span class="value emphasis align-right">{{ formatMoney(item.rechargeAmount || 0) }}</span>
              </div>
            </div>
            <el-divider />
            <div class="detail-list small">
              <div class="detail-row">
                <span class="label weakest">销售成本</span>
                <span class="value weakest align-right">{{ formatMoney(item.costAmount) }}</span>
              </div>
              <div class="detail-row">
                <span class="label weakest">手续费</span>
                <span class="value weakest align-right">{{ formatMoney(item.fee) }}</span>
              </div>
            </div>
          </el-card>
        </div>
        <el-empty v-else description="暂无该年度销售数据" />
      </template>
    </ContentWrap>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { getYearlySaleSummary, type MonthlySaleSummary } from '@/api/cbg/sales'

const loading = ref(false)
const selectedYear = ref(dayjs().format('YYYY'))
const monthlyData = ref<MonthlySaleSummary[]>([])

const formatMoney = (val?: number) => {
  const num = Number(val || 0)
  return `¥${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
const formatProfit = (val?: number) => {
  const num = Number(val || 0)
  const sign = num > 0 ? '+' : num < 0 ? '-' : ''
  return `${sign}${formatMoney(Math.abs(num))}`
}
const cashflow = (item: MonthlySaleSummary) => Number(item.netAmount || 0) - Number(item.rechargeAmount || 0)

const currentYear = dayjs().year()
const currentMonth = dayjs().month() + 1

const visibleMonths = computed(() => {
  const yearNum = Number(selectedYear.value)
  let limit = 0
  if (yearNum === currentYear) {
    limit = currentMonth
  } else if (yearNum < currentYear) {
    limit = 12
  } else {
    return []
  }
  const map = new Map<number, MonthlySaleSummary>()
  monthlyData.value.forEach((m) => map.set(m.month, m))
  const months: MonthlySaleSummary[] = []
  for (let i = 1; i <= limit; i += 1) {
    const val = map.get(i)
    months.push({
      month: i,
      netAmount: val?.netAmount ?? 0,
      costAmount: val?.costAmount ?? 0,
      profit: val?.profit ?? 0,
      fee: val?.fee ?? 0,
      rechargeAmount: val?.rechargeAmount ?? 0
    })
  }
  return months
})

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getYearlySaleSummary(Number(selectedYear.value))
    monthlyData.value = res?.months || []
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '加载失败，请重试')
    monthlyData.value = []
  } finally {
    loading.value = false
  }
}

const handleYearChange = () => {
  fetchData()
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.sales-board-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.sales-board-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-left {
  font-size: 18px;
  font-weight: 700;
}
.header-right {
  display: flex;
  align-items: center;
}
.card-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
}
.month-card {
  min-height: 200px;
  padding: 16px;
}
.card-header {
  font-weight: 700;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.profit-block {
  font-size: 22px;
  font-weight: 700;
  margin: 4px 0 8px;
}
.profit-positive {
  color: #52c41a;
}
.profit-negative {
  color: #ff4d4f;
}
.cashflow-block {
  margin: 0 0 12px;
}
.cashflow-main {
  font-size: 18px;
  font-weight: 700;
}
.cashflow-sub {
  font-size: 12px;
  color: #9ca3af;
}
.cash-positive .cashflow-main {
  color: #00b578;
}
.cash-negative .cashflow-main {
  color: #ff4d4f;
}
.detail-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.label.weak,
.value.weak {
  color: #9ca3af;
  font-size: 12px;
  font-weight: 500;
}
.detail-list.small .label,
.detail-list.small .value {
  font-size: 12px;
}
.label.weakest,
.value.weakest {
  color: #9ca3af;
  font-size: 12px;
  font-weight: 500;
}
.value.emphasis {
  font-weight: 700;
  color: #1f2937;
  font-size: 14px;
}
.align-right {
  text-align: right;
  min-width: 120px;
}
.card-skeleton {
  height: 200px;
  border-radius: 10px;
  background: var(--el-fill-color-lighter);
}
</style>
