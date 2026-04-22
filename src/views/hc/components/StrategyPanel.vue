<template>
  <div class="strategy-panel">
    <div class="strategy-toolbar">
      <div class="toolbar-left">
        <el-date-picker
          v-model="dateValue"
          type="date"
          size="small"
          placeholder="选择日期"
          :disabled="loading"
        />
        <span class="version-pill">V3</span>
      </div>
      <div class="toolbar-actions">
        <el-button text size="small" :loading="loading" @click="emit('refresh')">
          <Icon icon="ep:refresh" class="mr-4px" />
          刷新策略
        </el-button>
      </div>
    </div>

    <div v-if="error" class="strategy-alert">
      <span>策略获取失败，请重试</span>
      <el-button text type="primary" size="small" @click="emit('refresh')">重试</el-button>
    </div>
    <el-skeleton v-else-if="loading && !data" animated :rows="4" class="strategy-skeleton" />
    <div v-else class="strategy-content">
      <div class="strategy-main-card">
        <div class="card-head">
          <div class="card-title">
            当前建议：{{ stateLabel }}
            <span v-if="nextSortValue !== null" class="card-tag">下一手 #{{ nextSortValue }}</span>
          </div>
          <div class="card-sub">{{ windowLabel }}</div>
          <div class="card-tags">
            <span class="badge state">{{ stateCode }}</span>
            <span class="badge window">{{ windowTypeCode }}</span>
            <span class="badge strength">前5自由继承均值 {{ prev5AvgText }}</span>
            <span class="badge risk">低保留 {{ prev5LowCountText }}</span>
            <span class="badge risk">连黑 {{ lowStreakText }}</span>
          </div>
        </div>
        <div class="card-advice">{{ adviceText }}</div>
        <div class="card-guards">
          <div class="exit-line">封锁条件：最近 5 手低保留达到 2 次，或最近连续 2 手低保留。</div>
          <div class="extra-line caution">健康度按结果造型必带扣减后计算，除法统一保留 4 位小数，HALF_UP。</div>
        </div>
      </div>

      <div v-if="hasActions" class="strategy-actions">
        <div v-for="(action, idx) in safeActions" :key="idx" class="action-card">
          <div class="action-title">{{ action.label }}</div>
          <div class="action-detail">{{ action.detail }}</div>
        </div>
      </div>

      <div class="strategy-metrics">
        <div class="metric-item">
          <div class="metric-label">当前 sort</div>
          <div class="metric-value">{{ formatOptionalNumber(currentSortValue) }}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">下一手</div>
          <div class="metric-value">{{ formatOptionalNumber(nextSortValue) }}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">窗口</div>
          <div class="metric-value">{{ windowRangeText }}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">窗口剩余</div>
          <div class="metric-value">{{ formatOptionalNumber(windowLeftValue) }}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">前5自由继承均值</div>
          <div class="metric-value">{{ prev5AvgText }}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">低保留</div>
          <div class="metric-value">{{ prev5LowCountText }}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">连黑</div>
          <div class="metric-value">{{ lowStreakText }}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">当日手数</div>
          <div class="metric-value">{{ formatOptionalNumber(data?.recordCount) }}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">爆点</div>
          <div class="metric-value">{{ formatOptionalNumber(data?.boomCount) }}</div>
        </div>
        <div class="metric-item">
          <div class="metric-label">风险</div>
          <div class="metric-value">{{ formatOptionalNumber(data?.riskCount) }}</div>
        </div>
      </div>

      <el-collapse v-model="collapsePanels" class="strategy-collapse">
        <el-collapse-item name="explain" title="解释 / 调试">
          <p class="explain-text">{{ explainText }}</p>
          <div class="meta-grid">
            <div v-for="[key, value] in metaEntries" :key="key" class="meta-item">
              <div class="meta-key">{{ key }}</div>
              <div class="meta-value">{{ formatMetaValue(value) }}</div>
            </div>
          </div>
        </el-collapse-item>
      </el-collapse>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AccountStrategy, StrategyState, StrategyWindowType } from '@/api/hc'
import { Icon } from '@/components/Icon'

const props = defineProps<{
  accountId: number | null
  date: Date | null
  data: AccountStrategy | null
  loading: boolean
  error: boolean
  version: 'v3'
}>()

const emit = defineEmits<{
  (e: 'update:date', value: Date | null): void
  (e: 'refresh'): void
}>()

const collapsePanels = ref<string[]>([])

const stateLabelMap: Record<string, string> = {
  PROBE: '试探抓爆',
  HOT_PROBE: '重点抓爆',
  PREPARE: '铺垫',
  SPRINT: '条件冲',
  HARD_SPRINT: '主冲',
  TAIL_SPRINT: '尾段补冲',
  BLOCKED: '封锁',
  UNKNOWN: '铺垫'
}

const windowLabelMap: Record<string, string> = {
  PROBE: '前10手抓爆窗口',
  EARLY: '11-15 次冲窗口',
  PRIMARY: '21-25 主冲窗口',
  ADAPTIVE: '36-40 条件窗口',
  TAIL: '46-50 尾冲窗口',
  AVOID: '规避窗口',
  NONE: '非冲刺窗口',
  UNKNOWN: '非冲刺窗口'
}

const dateValue = computed({
  get: () => props.date,
  set: (val: Date | null) => emit('update:date', val)
})

const strategy = computed(() => props.data?.newStrategy || null)
const meta = computed<Record<string, any>>(() => strategy.value?.meta || {})
const safeActions = computed(() => props.data?.actions || [])
const hasActions = computed(() => safeActions.value.length > 0)

const stateCode = computed<StrategyState | string>(() => strategy.value?.state || 'PREPARE')
const windowTypeCode = computed<StrategyWindowType | string>(() => strategy.value?.windowType || 'NONE')
const stateLabel = computed(() => stateLabelMap[stateCode.value] || stateLabelMap.UNKNOWN)
const windowLabel = computed(() => windowLabelMap[windowTypeCode.value] || windowLabelMap.UNKNOWN)

const currentSortValue = computed<number | null>(() => meta.value.currentSort ?? null)
const nextSortValue = computed<number | null>(() => meta.value.nextSort ?? null)
const windowStartValue = computed<number | null>(() => meta.value.windowStart ?? null)
const windowEndValue = computed<number | null>(() => meta.value.windowEnd ?? null)
const windowLeftValue = computed<number | null>(() => strategy.value?.windowLeft ?? null)
const prev5AvgRatioValue = computed<number | null>(() => meta.value.prev5AvgRatio ?? null)
const prev5LowCountValue = computed<number | null>(() => meta.value.prev5LowCount ?? null)
const lowStreakValue = computed<number | null>(() => meta.value.lastLowStreak ?? null)

const windowRangeText = computed(() => {
  if (windowStartValue.value === null || windowEndValue.value === null) return '--'
  return `${windowStartValue.value}-${windowEndValue.value}`
})

const prev5AvgText = computed(() => {
  if (prev5AvgRatioValue.value === null) return '--'
  return `${(prev5AvgRatioValue.value * 100).toFixed(2)}%`
})

const prev5LowCountText = computed(() => formatOptionalNumber(prev5LowCountValue.value))
const lowStreakText = computed(() => formatOptionalNumber(lowStreakValue.value))

const adviceText = computed(() => props.data?.advice || '暂无建议')
const explainText = computed(() => props.data?.explain || '暂无解释')
const metaEntries = computed(() => Object.entries(meta.value))

const formatOptionalNumber = (val?: number | null, emptyText = '--') => {
  if (val === null || val === undefined) return emptyText
  return String(val)
}

const formatMetaValue = (val: any) => {
  if (val === null || val === undefined) return '--'
  if (typeof val === 'number' && Number.isFinite(val)) return String(val)
  if (typeof val === 'object') return JSON.stringify(val)
  return String(val)
}
</script>

<style scoped>
.strategy-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.strategy-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}
.toolbar-left,
.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.version-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
  font-size: 12px;
  font-weight: 700;
}
.strategy-alert {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff7ed;
  color: #9a3412;
  border: 1px solid #fdba74;
  border-radius: 8px;
  padding: 10px 12px;
}
.strategy-skeleton {
  width: 100%;
}
.strategy-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.strategy-main-card {
  background: linear-gradient(120deg, #0f172a, #1e293b);
  color: #e2e8f0;
  padding: 18px;
  border-radius: 14px;
  box-shadow: 0 18px 30px rgba(15, 23, 42, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
.card-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.card-title {
  font-size: 18px;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 8px;
}
.card-sub {
  font-size: 13px;
  color: #cbd5e1;
}
.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.badge {
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px solid rgba(226, 232, 240, 0.4);
  color: #e2e8f0;
  background: rgba(255, 255, 255, 0.08);
}
.badge.state {
  background: rgba(16, 185, 129, 0.18);
  color: #bbf7d0;
}
.badge.window {
  background: rgba(251, 191, 36, 0.16);
  color: #fef3c7;
}
.badge.strength {
  background: rgba(59, 130, 246, 0.16);
  color: #dbeafe;
}
.badge.risk {
  background: rgba(239, 68, 68, 0.16);
  color: #fecaca;
}
.card-tag {
  font-size: 12px;
  padding: 3px 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: #e2e8f0;
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.card-advice {
  margin-top: 12px;
  font-size: 20px;
  font-weight: 800;
  color: #f8fafc;
}
.card-guards {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.exit-line {
  color: #f87171;
  font-weight: 600;
}
.extra-line {
  font-weight: 600;
}
.extra-line.caution {
  color: #facc15;
}
.strategy-actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
}
.action-card {
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  padding: 12px;
  background: #fff;
}
.action-title {
  font-weight: 700;
  color: #0f172a;
}
.action-detail {
  margin-top: 6px;
  color: #475569;
  line-height: 1.55;
}
.strategy-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 10px;
}
.metric-item {
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  background: #fff;
  padding: 12px;
}
.metric-label {
  font-size: 12px;
  color: #64748b;
}
.metric-value {
  margin-top: 8px;
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
}
.strategy-collapse {
  background: #fff;
  border-radius: 12px;
}
.explain-text {
  color: #475569;
  line-height: 1.7;
}
.meta-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 10px;
}
.meta-item {
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  padding: 10px;
}
.meta-key {
  font-size: 12px;
  color: #64748b;
}
.meta-value {
  margin-top: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
  word-break: break-all;
}

@media (max-width: 768px) {
  .card-title {
    flex-wrap: wrap;
  }
}
</style>
