<template>
  <div class="market-analysis-page">
    <ContentWrap>
      <div class="page-header">
        <div>
          <div class="page-title">区服销售价值榜</div>
          <div class="page-subtitle">
            自动读取最新成功批次，按同一规则比较所有区服的价格底线、价格带和新货程度，快速判断哪些区更适合卖练妖胚子。
          </div>
        </div>
        <div class="header-actions">
          <el-button :loading="latestLoading || boardLoading" @click="bootstrapPage">
            <Icon icon="ep:refresh" class="mr-4px" />
            刷新最新批次
          </el-button>
        </div>
      </div>

      <el-alert
        type="warning"
        :closable="false"
        show-icon
        class="mb-16px"
        title="当前抓取链路按价格升序保存前 N 条样本，所以这里比较的是各区“价格底线”和“低价带强度”。底线越高，说明这个区的市场承接价越高。"
      />

      <el-skeleton :loading="latestLoading" animated>
        <template #template>
          <div class="summary-grid">
            <div v-for="index in 4" :key="index" class="summary-skeleton"></div>
          </div>
        </template>
        <template #default>
          <div v-if="latestBatch?.statDate" class="summary-grid">
            <el-card shadow="hover" class="summary-card primary">
              <div class="summary-label">最新批次</div>
              <div class="summary-value">{{ latestBatch.statDate }}</div>
              <div class="summary-sub">默认自动切到这一天的数据</div>
            </el-card>
            <el-card shadow="hover" class="summary-card success">
              <div class="summary-label">批次完成率</div>
              <div class="summary-value">{{ formatPercent(latestBatch.completionRate) }}</div>
              <div class="summary-sub">
                成功 {{ latestBatch.successCount }} / 总数 {{ latestBatch.totalCount }}
              </div>
            </el-card>
            <el-card shadow="hover" class="summary-card accent">
              <div class="summary-label">当前规则覆盖区服</div>
              <div class="summary-value">
                {{ board?.successServerCount || 0 }} / {{ board?.totalServerCount || latestBatch.serverCount }}
              </div>
              <div class="summary-sub">
                {{ board?.incomplete ? '本规则数据未完整，榜单仅使用成功快照' : '当前规则已完成全部区服' }}
              </div>
            </el-card>
            <el-card shadow="hover" class="summary-card warn">
              <div class="summary-label">高价值区数量</div>
              <div class="summary-value">{{ highValueZoneCount }}</div>
              <div class="summary-sub">标签为“高价快销区 / 高价承接区”的区服数</div>
            </el-card>
          </div>
          <el-empty v-else description="暂无可用的市场快照批次" />
        </template>
      </el-skeleton>

      <div class="filter-bar">
        <el-date-picker
          v-model="selectedStatDate"
          type="date"
          value-format="YYYY-MM-DD"
          format="YYYY-MM-DD"
          :clearable="false"
          class="filter-item date"
          @change="fetchBoard"
        />
        <el-select
          v-model="selectedRuleId"
          class="filter-item rule"
          filterable
          placeholder="选择规则"
          @change="fetchBoard"
        >
          <el-option
            v-for="rule in availableRules"
            :key="rule.ruleId"
            :label="rule.ruleName"
            :value="rule.ruleId"
          >
            <div class="rule-option">
              <span>{{ rule.ruleName }}</span>
              <el-tag size="small" :type="rule.complete ? 'success' : rule.hasSuccessData ? 'warning' : 'info'">
                {{ rule.successServerCount }}/{{ rule.totalServerCount }}
              </el-tag>
            </div>
          </el-option>
        </el-select>
        <el-select v-model="tierFilter" class="filter-item tier">
          <el-option label="全部区服层级" value="ALL" />
          <el-option v-for="tier in tierOptions" :key="tier" :label="tier" :value="tier" />
        </el-select>
        <el-input
          v-model="serverKeyword"
          class="filter-item keyword"
          clearable
          placeholder="搜索区服"
        >
          <template #prefix>
            <Icon icon="ep:search" />
          </template>
        </el-input>
        <el-switch
          v-model="onlyWithTimeData"
          inline-prompt
          active-text="仅看时间样本"
          inactive-text="全部样本"
          @change="fetchBoard"
        />
      </div>

      <el-card shadow="hover">
        <template #header>
          <div class="card-header">
            <span>区服对比榜</span>
            <span class="card-header-sub">
              所有区服会同时比较最低价、前 3 均价、前 N 均价、新货程度和综合销售价值分
            </span>
          </div>
        </template>
        <el-table
          v-loading="boardLoading"
          :data="sortedRows"
          row-key="serverId"
          stripe
          @sort-change="handleSortChange"
          @row-click="openDetail"
        >
          <el-table-column label="排名" type="index" width="72" align="center" />
          <el-table-column label="区服" min-width="220">
            <template #default="{ row }">
              <div class="server-cell">
                <div class="server-name">{{ row.serverFullName }}</div>
                <div class="server-meta">
                  <el-tag size="small" effect="plain">{{ row.tierCode || '未分层' }}</el-tag>
                  <el-tag size="small" :type="tagTypeMap[row.valueTag] || 'info'">{{ row.valueTag }}</el-tag>
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column
            label="最低价"
            min-width="110"
            align="center"
            prop="minPrice"
            sortable="custom"
          >
            <template #default="{ row }">{{ formatMoney(row.minPrice) }}</template>
          </el-table-column>
          <el-table-column label="前3均价" min-width="110" align="center">
            <template #default="{ row }">{{ formatMoney(row.top3AvgPrice) }}</template>
          </el-table-column>
          <el-table-column label="前N均价" min-width="120" align="center">
            <template #default="{ row }">{{ formatMoney(row.avgTopNPrice) }}</template>
          </el-table-column>
          <el-table-column label="最长剩余时长" min-width="120" align="center">
            <template #default="{ row }">{{ formatHours(row.maxRemainingHours) }}</template>
          </el-table-column>
          <el-table-column label="新货占比" min-width="100" align="center">
            <template #default="{ row }">{{ formatPercent(row.freshItemRatio) }}</template>
          </el-table-column>
          <el-table-column label="价格分" min-width="90" align="center">
            <template #default="{ row }">{{ formatScore(row.priceScore) }}</template>
          </el-table-column>
          <el-table-column label="新货分" min-width="90" align="center">
            <template #default="{ row }">{{ formatScore(row.freshnessScore) }}</template>
          </el-table-column>
          <el-table-column label="销售价值分" min-width="100" align="center">
            <template #default="{ row }">
              <span class="value-score">{{ formatScore(row.salesValueScore) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="样本数" min-width="88" align="center" prop="resultCount" />
          <el-table-column label="操作" fixed="right" width="90" align="center">
            <template #default="{ row }">
              <el-button link type="primary" @click.stop="openDetail(row)">查看</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </ContentWrap>

    <el-drawer v-model="detailVisible" size="760px" :with-header="false">
      <div v-if="detail" class="detail-drawer">
        <div class="detail-header">
          <div>
            <div class="detail-title">{{ detail.summary.serverFullName }}</div>
            <div class="detail-sub">{{ detail.ruleName }} · {{ detail.statDate }}</div>
          </div>
          <el-tag :type="tagTypeMap[detail.summary.valueTag] || 'info'" effect="dark">
            {{ detail.summary.valueTag }}
          </el-tag>
        </div>

        <div class="detail-summary-grid">
          <div class="detail-summary-card">
            <div class="detail-summary-label">最低价</div>
            <div class="detail-summary-value">{{ formatMoney(detail.summary.minPrice) }}</div>
          </div>
          <div class="detail-summary-card">
            <div class="detail-summary-label">前 3 均价</div>
            <div class="detail-summary-value">{{ formatMoney(detail.summary.top3AvgPrice) }}</div>
          </div>
          <div class="detail-summary-card">
            <div class="detail-summary-label">销售价值分</div>
            <div class="detail-summary-value">{{ formatScore(detail.summary.salesValueScore) }}</div>
          </div>
          <div class="detail-summary-card">
            <div class="detail-summary-label">最长剩余时长</div>
            <div class="detail-summary-value">{{ formatHours(detail.summary.maxRemainingHours) }}</div>
          </div>
        </div>

        <el-table v-loading="detailLoading" :data="detail.items" stripe>
          <el-table-column label="#" prop="rankNo" width="60" align="center" />
          <el-table-column label="召唤兽" min-width="120">
            <template #default="{ row }">
              <div class="pet-name">{{ row.petName || '-' }}</div>
              <div class="pet-meta">{{ row.skillNum || '-' }} 技 · {{ row.growth || '-' }} 成长</div>
            </template>
          </el-table-column>
          <el-table-column label="等级" prop="petLevel" width="70" align="center" />
          <el-table-column label="价格" min-width="100" align="center">
            <template #default="{ row }">{{ formatMoney(row.price) }}</template>
          </el-table-column>
          <el-table-column label="剩余上架" min-width="150" align="center">
            <template #default="{ row }">
              <div>{{ row.onsaleExpireTimeDesc || '-' }}</div>
              <div class="remain-hour">{{ formatHours(row.remainingHours) }}</div>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag size="small" :type="row.fresh ? 'success' : 'info'">{{ row.fresh ? '新货' : '普通' }}</el-tag>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  getLatestMarketBatch,
  getMarketServerBoard,
  getMarketServerDetail,
  type MarketLatestBatch,
  type MarketLatestBatchRule,
  type MarketServerBoard,
  type MarketServerBoardRow,
  type MarketServerDetail
} from '@/api/cbg/market-analysis'
import { ElMessage } from 'element-plus'

defineOptions({ name: 'CbgMarketAnalysis' })

const latestLoading = ref(false)
const boardLoading = ref(false)
const detailLoading = ref(false)

const latestBatch = ref<MarketLatestBatch | null>(null)
const board = ref<MarketServerBoard | null>(null)
const detail = ref<MarketServerDetail | null>(null)
const detailVisible = ref(false)

const selectedStatDate = ref('')
const selectedRuleId = ref<number>()
const onlyWithTimeData = ref(false)
const tierFilter = ref('ALL')
const serverKeyword = ref('')
const sortState = ref<{ prop?: string; order?: 'ascending' | 'descending' | null }>({})

const tagTypeMap: Record<string, 'success' | 'warning' | 'primary' | 'info' | 'danger'> = {
  高价快销区: 'danger',
  高价承接区: 'warning',
  活跃观察区: 'primary',
  高价区: 'warning',
  价格可做区: 'success',
  普通区: 'info'
}

const availableRules = computed<MarketLatestBatchRule[]>(() => latestBatch.value?.rules || [])

const tierOptions = computed(() => {
  const values = new Set<string>()
  ;(board.value?.rows || []).forEach((item) => {
    if (item.tierCode) {
      values.add(item.tierCode)
    }
  })
  return Array.from(values)
})

const filteredRows = computed(() => {
  const keyword = serverKeyword.value.trim()
  return (board.value?.rows || []).filter((item) => {
    if (tierFilter.value !== 'ALL' && item.tierCode !== tierFilter.value) {
      return false
    }
    if (keyword && !item.serverFullName?.includes(keyword)) {
      return false
    }
    return true
  })
})

const sortedRows = computed(() => {
  const rows = [...filteredRows.value]
  const { prop, order } = sortState.value
  if (!prop || !order) {
    return rows
  }
  rows.sort((a, b) => compareByProp(a, b, prop, order))
  return rows
})

const highValueZoneCount = computed(() => {
  return filteredRows.value.filter((item) => ['高价快销区', '高价承接区', '高价区'].includes(item.valueTag)).length
})

const normalizeDateValue = (value: unknown): string => {
  if (!value) {
    return ''
  }
  if (typeof value === 'string') {
    return value
  }
  if (Array.isArray(value) && value.length >= 3) {
    const [year, month, day] = value
    const safeMonth = String(month).padStart(2, '0')
    const safeDay = String(day).padStart(2, '0')
    return `${year}-${safeMonth}-${safeDay}`
  }
  return String(value)
}

const bootstrapPage = async () => {
  latestLoading.value = true
  try {
    const latest = await getLatestMarketBatch()
    latestBatch.value = latest
    if (!latest?.statDate) {
      board.value = null
      return
    }
    selectedStatDate.value = normalizeDateValue(latest.statDate)
    const firstRule = latest.rules.find((item) => item.hasSuccessData) || latest.rules[0]
    if (!selectedRuleId.value || !latest.rules.some((item) => item.ruleId === selectedRuleId.value)) {
      selectedRuleId.value = firstRule?.ruleId
    }
    await fetchBoard()
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || '加载最新批次失败')
  } finally {
    latestLoading.value = false
  }
}

const fetchBoard = async () => {
  if (!selectedRuleId.value || !selectedStatDate.value) {
    return
  }
  boardLoading.value = true
  detailVisible.value = false
  detail.value = null
  try {
    board.value = await getMarketServerBoard({
      statDate: normalizeDateValue(selectedStatDate.value),
      ruleId: selectedRuleId.value,
      onlyWithTimeData: onlyWithTimeData.value
    })
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || '加载区服榜单失败')
    board.value = null
  } finally {
    boardLoading.value = false
  }
}

const openDetail = async (row: MarketServerBoardRow) => {
  if (!selectedRuleId.value) {
    return
  }
  detailVisible.value = true
  detailLoading.value = true
  try {
    detail.value = await getMarketServerDetail({
      statDate: normalizeDateValue(selectedStatDate.value),
      ruleId: selectedRuleId.value,
      serverId: row.serverId
    })
  } catch (error: any) {
    ElMessage.error(error?.msg || error?.message || '加载区服明细失败')
    detailVisible.value = false
  } finally {
    detailLoading.value = false
  }
}

const handleSortChange = ({
  prop,
  order
}: {
  column: any
  prop: string
  order: 'ascending' | 'descending' | null
}) => {
  sortState.value = { prop, order }
}

const formatMoney = (value?: number) => {
  if (value === undefined || value === null) {
    return '-'
  }
  const amountInYuan = Number(value) / 100
  return `¥${amountInYuan.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const formatPercent = (value?: number) => {
  if (value === undefined || value === null) {
    return '-'
  }
  return `${Number(value).toFixed(2)}%`
}

const formatScore = (value?: number) => {
  if (value === undefined || value === null) {
    return '-'
  }
  return Number(value).toFixed(2)
}

const formatHours = (value?: number) => {
  if (value === undefined || value === null) {
    return '-'
  }
  const totalHours = Math.max(0, Math.round(Number(value)))
  const days = Math.floor(totalHours / 24)
  const hours = totalHours % 24
  if (days <= 0) {
    return `${hours}时`
  }
  if (hours === 0) {
    return `${days}天`
  }
  return `${days}天${hours}时`
}

const compareByProp = (
  a: MarketServerBoardRow,
  b: MarketServerBoardRow,
  prop: string,
  order: 'ascending' | 'descending' | null
) => {
  const left = (a as any)[prop]
  const right = (b as any)[prop]
  if (left === right) {
    return 0
  }
  if (left === undefined || left === null) {
    return order === 'ascending' ? 1 : -1
  }
  if (right === undefined || right === null) {
    return order === 'ascending' ? -1 : 1
  }
  const factor = order === 'ascending' ? 1 : -1
  return left > right ? factor : -factor
}

onMounted(() => {
  bootstrapPage()
})
</script>

<style scoped>
.market-analysis-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.page-title {
  color: #152033;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
}

.page-subtitle {
  max-width: 920px;
  margin-top: 8px;
  color: #667085;
  font-size: 13px;
  line-height: 1.7;
}

.header-actions {
  display: flex;
  align-items: center;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.summary-card {
  overflow: hidden;
  border: 1px solid transparent;
}

.summary-card.primary {
  background: linear-gradient(135deg, #fff7ed 0%, #ffffff 55%);
  border-color: #fdba74;
}

.summary-card.success {
  background: linear-gradient(135deg, #ecfdf3 0%, #ffffff 55%);
  border-color: #86efac;
}

.summary-card.accent {
  background: linear-gradient(135deg, #eff6ff 0%, #ffffff 55%);
  border-color: #93c5fd;
}

.summary-card.warn {
  background: linear-gradient(135deg, #fef2f2 0%, #ffffff 55%);
  border-color: #fca5a5;
}

.summary-label {
  color: #667085;
  font-size: 12px;
  font-weight: 600;
}

.summary-value {
  margin-top: 12px;
  color: #152033;
  font-size: 26px;
  font-weight: 700;
  line-height: 1.1;
}

.summary-sub {
  margin-top: 8px;
  color: #667085;
  font-size: 12px;
}

.summary-skeleton {
  height: 132px;
  border-radius: 12px;
  background: var(--el-fill-color-lighter);
}

.filter-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.filter-item.date {
  width: 160px;
}

.filter-item.rule {
  width: 360px;
}

.filter-item.tier {
  width: 170px;
}

.filter-item.keyword {
  width: 220px;
}

.rule-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.card-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.card-header-sub {
  color: #98a2b3;
  font-size: 12px;
  font-weight: 500;
}

.server-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.server-name {
  color: #152033;
  font-weight: 600;
}

.server-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.value-score {
  color: #b42318;
  font-weight: 700;
}

.detail-drawer {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 8px 8px 24px;
}

.detail-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.detail-title {
  color: #152033;
  font-size: 20px;
  font-weight: 700;
}

.detail-sub {
  margin-top: 6px;
  color: #667085;
  font-size: 13px;
}

.detail-summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.detail-summary-card {
  padding: 14px;
  border: 1px solid #e4e7ec;
  border-radius: 12px;
  background: #fcfcfd;
}

.detail-summary-label {
  color: #98a2b3;
  font-size: 12px;
  font-weight: 600;
}

.detail-summary-value {
  margin-top: 8px;
  color: #152033;
  font-size: 20px;
  font-weight: 700;
}

.pet-name {
  color: #152033;
  font-weight: 600;
}

.pet-meta,
.remain-hour {
  color: #98a2b3;
  font-size: 12px;
}

@media (max-width: 1200px) {
  .summary-grid,
  .detail-summary-grid,
  .filter-item.rule,
  .filter-item.keyword,
  .filter-item.tier,
  .filter-item.date {
    width: 100%;
  }
}
</style>
