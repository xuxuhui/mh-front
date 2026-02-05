<template>
  <div class="pricing-view-page">
    <ContentWrap>
      <div class="page-header">
        <div>
          <div class="title">定价辅助视图</div>
          <div class="subtitle">
            本页面按【召唤兽类型 + 技能数 + 是否有特殊技能】归类展示，仅用于辅助定价判断。
          </div>
        </div>
        <div class="header-actions">
          <el-button size="small" :loading="loading" @click="fetchData">
            <Icon icon="ep:refresh" class="mr-4px" />
            刷新
          </el-button>
        </div>
      </div>

      <el-skeleton :loading="loading" animated :rows="6">
        <template #template>
          <div class="group-list skeleton">
            <div v-for="n in 3" :key="n" class="group-card-skeleton"></div>
          </div>
        </template>
        <template #default>
          <div v-if="groups.length" class="group-list">
            <el-card
              v-for="(group, index) in groups"
              :key="groupKey(group, index)"
              shadow="hover"
              class="group-card"
              :body-style="{ padding: '0' }"
            >
              <div class="group-header" @click="toggleCollapse(groupKey(group, index))">
                <div>
                  <div class="group-title">
                    {{ group.petName }} · {{ group.skillCount }} 技 · {{ group.hasSpecialSkill ? '有特殊技能' : '无特殊技能' }}
                  </div>
                  <div class="group-subtitle">
                    最低价：{{ formatMinPrice(group) }}
                  </div>
                </div>
                <div class="group-actions">
                  <el-tag size="small" effect="plain">{{ group.listings.length }} 条</el-tag>
                  <Icon
                    :icon="isCollapsed(groupKey(group, index)) ? 'ep:arrow-down' : 'ep:arrow-up'"
                    class="collapse-icon"
                  />
                </div>
              </div>

              <transition name="fold">
                <div v-show="!isCollapsed(groupKey(group, index))" class="group-body">
                  <div class="list-header">
                    <div class="col price">价格</div>
                    <div class="col account">账号</div>
                    <div class="col slot">槽位</div>
                    <div class="col skills">特殊技能</div>
                    <div class="col attr">攻资</div>
                    <div class="col attr">防资</div>
                    <div class="col attr">成长</div>
                    <div class="col date">上架日期</div>
                    <div class="col days">在售天数</div>
                  </div>
                  <div class="list-body">
                    <div
                      v-for="(item, idx) in group.listings"
                      :key="item.listingId"
                      :class="['list-row', priceClass(item, group), repeatClass(group.listings, idx)]"
                    >
                      <div class="col price">
                        <div class="price-text">{{ formatPrice(item.listingPrice) }}</div>
                      </div>
                      <div class="col account">
                        <div class="account-region">{{ item.regionName }}</div>
                        <div class="account-name">{{ item.accountName }}</div>
                      </div>
                      <div class="col slot">
                        槽位 {{ item.slotNo }}
                      </div>
                      <div class="col skills">
                        <div class="skill-tags">
                          <el-tag v-for="skill in item.specialSkills" :key="skill" size="small" effect="plain">
                            {{ skill }}
                          </el-tag>
                          <span v-if="!item.specialSkills?.length" class="skill-empty">—</span>
                        </div>
                      </div>
                      <div class="col attr">{{ formatAttr(item.aptitudeAttack) }}</div>
                      <div class="col attr">{{ formatAttr(item.aptitudeDefense) }}</div>
                      <div class="col attr">{{ formatGrowth(item.growth) }}</div>
                      <div class="col date">{{ formatDate(item.listingDate) }}</div>
                      <div class="col days">{{ formatDays(item.listingDate) }}</div>
                    </div>
                  </div>
                </div>
              </transition>
            </el-card>
          </div>
          <div v-else class="empty-wrap">
            <el-empty>
              <template #description>
                <div class="empty-text">暂无在售胚子</div>
                <div class="empty-sub">当前账号没有在售胚子</div>
              </template>
            </el-empty>
          </div>
        </template>
      </el-skeleton>
    </ContentWrap>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { fetchPricingView, type PricingViewGroup, type PricingViewListing } from '@/api/cbg/pricing-view'

const loading = ref(false)
const groups = ref<PricingViewGroup[]>([])
const collapsedKeys = ref<Set<string>>(new Set())

const fetchData = async () => {
  loading.value = true
  try {
    const resp = await fetchPricingView()
    groups.value = resp || []
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '加载失败，请重试')
    groups.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})

const groupKey = (group: PricingViewGroup, index: number) =>
  `${group.petId}-${group.skillCount}-${group.hasSpecialSkill ? 's' : 'n'}-${index}`

const toggleCollapse = (key: string) => {
  const next = new Set(collapsedKeys.value)
  if (next.has(key)) {
    next.delete(key)
  } else {
    next.add(key)
  }
  collapsedKeys.value = next
}

const isCollapsed = (key: string) => collapsedKeys.value.has(key)

const formatPrice = (price?: number | null) => {
  if (price === null || price === undefined) return '—'
  const num = Number(price)
  return `¥${num.toLocaleString()}`
}

const formatMinPrice = (group: PricingViewGroup) => {
  if (group.minListingPrice === null || group.minListingPrice === undefined) return '—'
  return formatPrice(group.minListingPrice)
}

const formatAttr = (val?: number | null) => {
  if (val === null || val === undefined) return '—'
  return Number(val)
}

const formatGrowth = (val?: number | null) => {
  if (val === null || val === undefined) return '—'
  const num = Number(val)
  if (Number.isNaN(num)) return '—'
  return num.toFixed(3)
}

const formatDate = (val?: string | null) => {
  if (!val) return '—'
  const d = dayjs(val)
  if (!d.isValid()) return '—'
  return d.format('YYYY-MM-DD')
}

const formatDays = (val?: string | null) => {
  if (!val) return '—'
  const d = dayjs(val)
  if (!d.isValid()) return '—'
  const diff = dayjs().diff(d, 'day')
  return Math.max(diff, 0)
}

const getMinPrice = (group: PricingViewGroup) => {
  if (group.minListingPrice !== null && group.minListingPrice !== undefined) return Number(group.minListingPrice)
  const first = group.listings?.[0]?.listingPrice
  return first !== undefined ? Number(first) : null
}

const priceClass = (item: PricingViewListing, group: PricingViewGroup) => {
  const minPrice = getMinPrice(group)
  if (!minPrice) return ''
  if (Number(item.listingPrice) === minPrice) return 'price-min'
  if (Number(item.listingPrice) >= minPrice * 1.2) return 'price-weak'
  return ''
}

const repeatClass = (list: PricingViewListing[], index: number) => {
  if (index === 0) return ''
  const prev = list[index - 1]
  return prev.accountId === list[index].accountId ? 'repeat-account' : ''
}
</script>

<style scoped>
.pricing-view-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.title {
  font-size: 20px;
  font-weight: 700;
  color: #222;
}
.subtitle {
  margin-top: 4px;
  color: #909399;
  font-size: 13px;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.group-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.group-card {
  overflow: hidden;
}
.group-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  cursor: pointer;
}
.group-title {
  font-size: 16px;
  font-weight: 700;
  color: #1f2d3d;
}
.group-subtitle {
  margin-top: 4px;
  color: #666;
  font-size: 13px;
}
.group-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #909399;
}
.collapse-icon {
  font-size: 14px;
}
.group-body {
  border-top: 1px solid #f0f2f5;
}
.list-header {
  display: grid;
  grid-template-columns: 120px 1.1fr 90px 1fr 80px 80px 90px 120px 100px;
  padding: 10px 16px;
  background: #f7f9fb;
  color: #909399;
  font-size: 13px;
}
.list-body {
  display: flex;
  flex-direction: column;
}
.list-row {
  display: grid;
  grid-template-columns: 120px 1.1fr 90px 1fr 80px 80px 90px 120px 100px;
  padding: 12px 16px;
  align-items: center;
  gap: 8px;
  border-top: 1px solid #f5f7fa;
}
.list-row:first-of-type {
  border-top: none;
}
.col.price .price-text {
  font-size: 18px;
  font-weight: 700;
}
.col.account {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.account-region {
  color: #606266;
  font-size: 13px;
}
.account-name {
  font-size: 14px;
  font-weight: 600;
}
.col.slot {
  color: #606266;
  font-size: 13px;
}
.col.attr {
  text-align: center;
  color: #303133;
}
.col.attr .value-weak {
  color: #c0c4cc;
}
.col.date,
.col.days {
  color: #606266;
  font-size: 13px;
}
.col.skills .skill-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.skill-empty {
  color: #c0c4cc;
  font-size: 13px;
}
.price-min {
  background: #f0f9eb;
}
.price-min .price-text {
  color: #52c41a;
}
.price-weak {
  opacity: 0.6;
}
.repeat-account {
  background: linear-gradient(90deg, #fafafa 0%, #f9fbff 100%);
}
.empty-wrap {
  padding: 48px 0;
}
.empty-text {
  font-size: 15px;
  color: #666;
}
.empty-sub {
  margin-top: 6px;
  color: #999;
  font-size: 13px;
}
.group-list.skeleton {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}
.group-card-skeleton {
  height: 180px;
  background: #f5f7fa;
  border-radius: 8px;
}
.fold-enter-active,
.fold-leave-active {
  transition: all 0.15s ease;
}
.fold-enter-from,
.fold-leave-to {
  opacity: 0;
  transform: translateY(-2px);
}
@media (max-width: 900px) {
  .list-header,
  .list-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-rows: auto auto auto auto;
    grid-auto-flow: row;
  }
  .col.slot,
  .col.skills {
    margin-top: 6px;
  }
}
</style>
