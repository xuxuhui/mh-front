<template>
  <div class="inventory-page">
    <ContentWrap>
      <div class="inventory-header">
        <div>
          <div class="inventory-title">销售管理</div>
          <div class="inventory-subtitle">账号上架位管理 · 快速找出未满 4 个的账号并补位上架</div>
        </div>
      </div>

      <div class="stats-grid">
        <el-card shadow="hover" class="stat-card primary">
          <div class="stat-icon primary">📦</div>
          <div>
            <div class="stat-label">账号总数</div>
            <div class="stat-value">{{ stats.total }}</div>
          </div>
        </el-card>
        <el-card shadow="hover" class="stat-card danger">
          <div class="stat-icon danger">⚠️</div>
          <div>
            <div class="stat-label">缺位账号</div>
            <div class="stat-value danger-text">{{ stats.withGap }}</div>
          </div>
        </el-card>
        <el-card shadow="hover" class="stat-card success">
          <div class="stat-icon success">✅</div>
          <div>
            <div class="stat-label">已满账号</div>
            <div class="stat-value success-text">{{ stats.full }}</div>
          </div>
        </el-card>
        <el-card shadow="hover" class="stat-card warn">
          <div class="stat-icon warn">缺</div>
          <div>
            <div class="stat-label">总缺口数</div>
            <div class="stat-value warn-text">{{ stats.totalGap }}</div>
          </div>
        </el-card>
      </div>

      <div class="filter-bar compact-bar">
        <el-input
          v-model="filters.regionName"
          placeholder="全部区服"
          size="small"
          class="filter-item region"
          clearable
        />
        <el-input
          v-model="filters.accountName"
          placeholder="搜索账号名称"
          size="small"
          class="filter-item account"
          clearable
        >
          <template #prefix>
            <Icon icon="ep:search" />
          </template>
        </el-input>
        <el-select v-model="filters.shortageLevel" placeholder="账号状态" size="small" class="filter-item status">
          <el-option label="全部账号" value="ALL" />
          <el-option label="仅缺口账号" value="SHORTAGE" />
        </el-select>
        <el-select v-model="filters.sortBy" placeholder="排序方式" size="small" class="filter-item sort">
          <el-option label="按缺口降序" value="SHORTAGE_DESC" />
          <el-option label="按缺口升序" value="SHORTAGE_ASC" />
        </el-select>
        <div class="filter-spacer"></div>
        <el-button type="primary" size="small" class="filter-search" :loading="loading || summaryLoading" @click="handleSearch">
          查询
        </el-button>
      </div>

      <div class="inventory-list">
        <div class="inventory-list__head">
          <div class="inventory-list__title">账号上架位总览</div>
          <div class="inventory-list__meta">共 {{ total }} 个账号 · 当前 {{ filteredAccounts.length }} 条</div>
        </div>
        <div v-if="filteredAccounts.length" class="card-grid">
          <el-card
            v-for="account in filteredAccounts"
            :key="account.id"
            shadow="hover"
            :class="['account-card', account.gap > 0 ? gapBorderClass(account.gap) : '']"
          >
            <div class="account-head">
              <div>
                <div class="account-name">{{ account.name }}</div>
                <div class="account-region">
                  <Icon icon="ep:location" class="mr-4px" /> {{ account.region }}
                </div>
              </div>
              <div class="account-tags">
                <el-tag size="small" type="info">{{ account.onSaleCount }} / 4</el-tag>
                <el-tag v-if="account.gap > 0" :type="gapTagType(account.gap)" size="small">缺 {{ account.gap }}</el-tag>
              </div>
            </div>
            <div class="slot-grid">
              <div
                v-for="slot in account.slots"
                :key="slot.slotNo"
                :class="['slot-card', slot.isEmpty ? 'empty' : 'filled']"
              >
                <template v-if="slot.isEmpty">
                  <div class="slot-empty">槽位 {{ slot.slotNo }}</div>
                </template>
                <template v-else>
                  <div class="slot-name">{{ slot.listing?.petName }}</div>
                  <div class="slot-meta">
                    <el-tag size="small" type="success">{{ slot.listing?.skillCount }}技</el-tag>
                    <div class="slot-price">¥{{ slot.listing?.listingPrice?.toLocaleString() }}</div>
                  </div>
                  <div class="slot-skills">
                    <el-tag v-for="skill in slot.listing?.specialSkills || []" :key="skill" size="small" effect="plain">
                      {{ skill.replace('高级', '') }}
                    </el-tag>
                  </div>
                </template>
              </div>
            </div>
            <div class="account-actions">
              <el-button
                v-if="account.gap > 0"
                type="primary"
                size="small"
                class="flex-1"
                @click="openFillSlot(account, account.slots.find((s) => s.isEmpty)?.index ?? 0)"
              >
                <Icon icon="ep:plus" class="mr-4px" />
                补位
              </el-button>
              <el-button size="small" :plain="account.gap > 0" class="flex-1" @click="openViewOnSale(account)">
                <Icon icon="ep:view" class="mr-4px" />
                查看在售
              </el-button>
            </div>
          </el-card>
        </div>
        <div v-else class="empty-block">
          <Icon icon="ep:box" class="empty-icon" />
          <div class="empty-text">没有匹配的账号</div>
          <div class="empty-sub">尝试调整筛选条件或关闭「只看缺口账号」</div>
        </div>
      </div>
    </ContentWrap>

    <el-drawer v-model="drawerOpen" size="700px" :with-header="false">
      <template #default>
        <div v-if="selectedAccount" class="drawer">
          <div class="drawer-header">
            <div>
              <div class="drawer-title">补位操作</div>
              <div class="drawer-sub">
                {{ selectedAccount.name }} · {{ selectedAccount.region }}
              </div>
            </div>
            <el-tag :type="emptySlotCount < 4 ? 'danger' : 'success'" size="small">
              在售 {{ selectedAccount.onSaleCount }} / 4
            </el-tag>
          </div>

          <div class="drawer-section">
            <div class="section-title">当前上架位</div>
            <div class="drawer-slot-grid">
              <div
                v-for="slot in selectedAccount.slots"
                :key="slot.slotNo"
                :class="[
                  'slot-card',
                  slot.isEmpty ? 'empty' : 'filled',
                  slot.isEmpty && targetSlotIndex === slot.index ? 'target' : ''
                ]"
                @click="handleSelectSlot(slot)"
              >
                <template v-if="slot.isEmpty">
                  <div class="slot-empty">空位</div>
                  <div class="slot-label">槽位 {{ slot.slotNo }}</div>
                </template>
                <template v-else>
                  <div class="slot-name">{{ slot.listing?.petName }}</div>
                  <div class="slot-meta">
                    <el-tag size="small" type="success">{{ slot.listing?.skillCount }}技</el-tag>
                    <div class="slot-price">¥{{ slot.listing?.listingPrice?.toLocaleString() }}</div>
                  </div>
                  <div class="slot-skills">
                    <el-tag v-for="skill in slot.listing?.specialSkills || []" :key="skill" size="small" effect="plain">
                      {{ skill.replace('高级', '') }}
                    </el-tag>
                  </div>
                </template>
              </div>
            </div>
          </div>

              <div class="drawer-section">
                <div class="section-title">补位信息</div>
                <div class="form-tip">
                  {{ isEditingSlot ? '编辑已上架的召唤兽信息' : '填写该账号本次上架的召唤兽信息，用于库存、销售与后续分析' }}
                </div>
            <el-form ref="formRef" :model="fillForm" :rules="formRules" label-width="120px" label-position="left">
              <el-divider content-position="left">基础信息</el-divider>
              <div class="form-grid two">
                <el-form-item prop="petId" label="召唤兽">
                  <el-select
                    v-model="fillForm.petId"
                    filterable
                    remote
                    :remote-method="searchPets"
                    :loading="petLoading"
                    placeholder="搜索召唤兽"
                    @change="handlePetSelected"
                  >
                    <el-option v-for="pet in petOptions" :key="pet.petId" :label="pet.name" :value="pet.petId" />
                  </el-select>
                </el-form-item>
                <el-form-item prop="skillCount" label="技能数">
                  <el-input-number
                    v-model="fillForm.skillCount"
                    :min="0"
                    :max="20"
                    controls-position="right"
                    placeholder="请输入技能数"
                  />
                </el-form-item>
                <el-form-item prop="specialSkills" label="特殊技能">
                  <el-select
                    v-model="fillForm.specialSkills"
                    multiple
                    filterable
                    :loading="specialSkillLoading"
                    allow-create
                    default-first-option
                    placeholder="选择或输入特殊技能"
                    :teleported="false"
                    @visible-change="(open) => open && loadSpecialSkills()"
                  >
                    <el-option
                      v-for="skill in specialSkillOptions"
                      :key="skill.id"
                      :label="skill.name"
                      :value="skill.name"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item prop="isWild" label="是否野生">
                  <el-switch v-model="fillForm.isWild" />
                </el-form-item>
              </div>

              <el-divider content-position="left">属性信息</el-divider>
              <div class="form-grid three attr-grid">
                <el-form-item label="攻击" :label-width="attrLabelWidth">
                  <el-input-number v-model="fillForm.aptitudeAttack" :min="0" :controls="false" class="attr-input" />
                </el-form-item>
                <el-form-item label="防御" :label-width="attrLabelWidth">
                  <el-input-number v-model="fillForm.aptitudeDefense" :min="0" :controls="false" class="attr-input" />
                </el-form-item>
                <el-form-item label="体力" :label-width="attrLabelWidth">
                  <el-input-number v-model="fillForm.aptitudeHp" :min="0" :controls="false" class="attr-input" />
                </el-form-item>
                <el-form-item label="法力" :label-width="attrLabelWidth">
                  <el-input-number v-model="fillForm.aptitudeMp" :min="0" :controls="false" class="attr-input" />
                </el-form-item>
                <el-form-item label="速度" :label-width="attrLabelWidth">
                  <el-input-number v-model="fillForm.aptitudeSpeed" :min="0" :controls="false" class="attr-input" />
                </el-form-item>
                <el-form-item label="成长" :label-width="attrLabelWidth">
                  <el-input-number
                    v-model="fillForm.growth"
                    :min="0"
                    :max="1.3"
                    :step="0.001"
                    :precision="3"
                    :controls="false"
                    class="attr-input attr-input--growth"
                  />
                </el-form-item>
              </div>

              <el-divider content-position="left">价格信息</el-divider>
              <div class="price-row">
                <div class="price-item">
                  <span class="price-label">成本 ¥</span>
                  <el-input-number v-model="fillForm.costPrice" :min="0" :step="100" :controls="false" class="price-input" />
                </div>
                <div class="price-item">
                  <span class="price-label">售价 ¥</span>
                  <el-input-number v-model="fillForm.listingPrice" :min="0" :step="100" :controls="false" class="price-input" />
                </div>
                <div class="price-item">
                  <span class="price-label">预期利润 ¥</span>
                  <el-input-number :model-value="expectedProfit" :controls="false" disabled class="price-input" />
                </div>
              </div>


              <el-divider content-position="left">辅助信息</el-divider>
              <div class="form-grid two">
                <el-form-item label="标签">
                  <el-select
                    v-model="fillForm.tags"
                    multiple
                    filterable
                    allow-create
                    default-first-option
                    placeholder="选择或输入标签"
                    :teleported="false"
                  >
                    <el-option v-for="tag in tags" :key="tag" :label="tag" :value="tag" />
                  </el-select>
                </el-form-item>
                <el-form-item label="上架日期">
                  <el-date-picker
                    v-model="fillForm.listingDate"
                    type="date"
                    placeholder="选择日期"
                    format="YYYY-MM-DD"
                    value-format="YYYY-MM-DD"
                  />
                </el-form-item>
              </div>
              <el-form-item label="备注">
                <el-input
                  v-model="fillForm.remark"
                  type="textarea"
                  :autosize="{ minRows: 2, maxRows: 4 }"
                  placeholder="可填写备注信息"
                />
              </el-form-item>
            </el-form>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="drawer-footer">
          <div class="drawer-actions">
            <el-button @click="drawerOpen = false">取消</el-button>
            <el-button v-if="isEditingSlot" type="danger" :loading="submitting" @click="handleClearSlot">
              清空槽位
            </el-button>
            <el-button
              v-if="isEditingSlot"
              type="primary"
              plain
              @click="openSaleDialog"
            >
              售出
            </el-button>
            <el-button type="primary" :disabled="submitDisabled" :loading="submitting" @click="handleSubmit">
              {{ isEditingSlot ? '保存修改' : '确认补位并上架' }}
            </el-button>
          </div>
        </div>
      </template>
    </el-drawer>
    <el-dialog v-model="saleDialogVisible" title="售出信息" width="520px" destroy-on-close append-to-body>
      <el-form ref="saleDialogFormRef" label-width="90px">
        <div class="price-row">
          <div class="price-item">
            <span class="price-label">渠道</span>
            <el-select v-model="saleForm.channel" class="price-input" placeholder="选择渠道">
              <el-option label="藏宝阁" value="TREASURE" />
              <el-option label="其他" value="OTHER" />
            </el-select>
          </div>
          <div class="price-item">
            <span class="price-label">成交价 ¥</span>
            <el-input-number v-model="saleForm.salePrice" :min="0" :controls="false" class="price-input" />
          </div>
          <div class="price-item">
            <span class="price-label">手续费 ¥</span>
            <el-input-number v-model="saleForm.fee" :min="0" :controls="false" class="price-input" :disabled="saleForm.channel === 'TREASURE'" />
          </div>
          <div class="price-item">
            <span class="price-label">售出日期</span>
            <el-date-picker
              v-model="saleForm.saleDate"
              type="date"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              class="price-input"
            />
          </div>
          <div class="price-item price-item--full">
            <span class="price-label">售出备注</span>
            <el-input v-model="saleForm.remark" placeholder="可填写售出备注" class="price-input" />
          </div>
        </div>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="saleDialogVisible = false">取消</el-button>
          <el-button type="primary" :disabled="saleSubmitDisabled" :loading="submitting" @click="handleSale">
            确认售出
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  fetchAccountSlots,
  fetchInventoryAccounts,
  fetchInventorySummary,
  fillAccountSlot,
  updateAccountSlot,
  clearAccountSlot,
  sellAccountSlot,
  type InventoryAccount,
  type InventorySlot
} from '@/api/cbg/inventory'
import { getPets, type Pet } from '@/api/hc'
import { listSpecialSkills, type SpecialSkill } from '@/api/cbg/special-skill'

interface SlotView {
  index: number
  slotNo: number
  isEmpty: boolean
  listing?: {
    id?: number
    petId?: number
    petName?: string
    skillCount?: number
    specialSkills?: string[]
    listingPrice?: number
    costPrice?: number
    expectedProfit?: number
    listingDate?: string
  }
}

interface AccountCard {
  id: number
  name: string
  region: string
  level: number
  isHuasheng: boolean
  slots: SlotView[]
  onSaleCount: number
  gap: number
  updatedAt?: number
}

const loading = ref(false)
const summaryLoading = ref(false)
const accounts = ref<AccountCard[]>([])
const total = ref(0)
const stats = reactive({
  total: 0,
  withGap: 0,
  full: 0,
  totalGap: 0
})

const filters = reactive({
  regionName: '',
  accountName: '',
  onlyShortage: true,
  shortageLevel: 'ALL' as 'ALL' | 'SHORTAGE' | 'FULL',
  sortBy: 'SHORTAGE_DESC' as 'SHORTAGE_DESC' | 'ONSALE_ASC' | 'SHORTAGE_ASC'
})
const pagination = reactive({
  pageNo: 1,
  pageSize: 200
})

const tags = ['精品', '性价比', '力资', '高法暴', '高连', '新上架']
const petOptions = ref<Pet[]>([])
const petLoading = ref(false)
const specialSkillOptions = ref<SpecialSkill[]>([])
const specialSkillLoading = ref(false)

const accountsMapper = (list: InventoryAccount[]): AccountCard[] => {
  return list.map((item) => ({
    id: item.accountId,
    name: item.accountName,
    region: item.regionName,
    level: item.level,
    isHuasheng: item.isHuasheng,
    slots: mapSlots(item.slots || []),
    onSaleCount: item.onSaleCount,
    gap: item.shortage,
    updatedAt: item.updatedAt
  }))
}

const mapSlots = (slots: InventorySlot[]): SlotView[] => {
  const mapped = (slots || []).map((slot) => ({
    index: slot.slotNo - 1,
    slotNo: slot.slotNo,
    isEmpty: slot.status !== 'OCCUPIED',
    listing: slot.listing
      ? {
          id: slot.listing.id,
          petId: slot.listing.petId,
          petName: slot.listing.petName,
          skillCount: slot.listing.skillCount,
          specialSkills: slot.listing.specialSkills || [],
          listingPrice: slot.listing.listingPrice,
          costPrice: slot.listing.costPrice,
          expectedProfit: slot.listing.expectedProfit,
          listingDate: slot.listing.listingDate,
          isWild: slot.listing.isWild,
          aptitudeAttack: slot.listing.aptitudeAttack,
          aptitudeDefense: slot.listing.aptitudeDefense,
          aptitudeHp: slot.listing.aptitudeHp,
          aptitudeMp: slot.listing.aptitudeMp,
          aptitudeSpeed: slot.listing.aptitudeSpeed,
          growth: slot.listing.growth,
          tags: slot.listing.tags || [],
          remark: slot.listing.remark
        }
      : undefined
  }))
  return mapped
}

const fetchSummary = async () => {
  summaryLoading.value = true
  try {
    const resp = await fetchInventorySummary({
      regionName: filters.regionName || undefined,
      onlyShortage: filters.onlyShortage
    })
    stats.total = resp.accountTotal || 0
    stats.withGap = resp.shortageAccountCount || 0
    stats.full = resp.fullAccountCount || 0
    stats.totalGap = resp.totalShortageSlots || 0
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '概要数据加载失败')
  } finally {
    summaryLoading.value = false
  }
}

const fetchAccounts = async () => {
  loading.value = true
  try {
    const resp = await fetchInventoryAccounts({
      regionName: filters.regionName || undefined,
      accountName: filters.accountName || undefined,
      onlyShortage: filters.onlyShortage,
      shortageLevel: filters.shortageLevel,
      sortBy: filters.sortBy,
      pageNo: pagination.pageNo,
      pageSize: pagination.pageSize
    })
    accounts.value = accountsMapper(resp.list || [])
    total.value = resp.total || 0
    // 与概要卡片保持一致，使用列表返回的总数防止接口统计不一致
    stats.total = total.value
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '账号库存加载失败')
  } finally {
    loading.value = false
  }
}

const refreshData = async () => {
  await Promise.all([fetchSummary(), fetchAccounts()])
}

const drawerOpen = ref(false)
const selectedAccount = ref<AccountCard | null>(null)
const targetSlotIndex = ref<number | null>(null)
const editingSlotNo = ref<number | null>(null)
const isEditingSlot = computed(() => editingSlotNo.value !== null)
const saleForm = reactive({
  salePrice: null as number | null,
  fee: 0 as number | null,
  channel: 'TREASURE' as 'TREASURE' | 'OTHER',
  saleDate: dayjs().format('YYYY-MM-DD'),
  remark: ''
})
const saleDialogVisible = ref(false)

const formRef = ref<FormInstance>()
const submitting = ref(false)
const positiveNumberValidator = (_: any, value: number, callback: any) => {
  if (value === null || value === undefined) {
    return callback(new Error('请输入数值'))
  }
  if (Number(value) < 0) {
    return callback(new Error('请输入不小于 0 的数值'))
  }
  return callback()
}
const searchPets = async (keyword?: string) => {
  petLoading.value = true
  try {
    const resp = await getPets({ keyword: keyword?.trim() || undefined, enabled: true, limit: 50, offset: 0 })
    petOptions.value = resp.items || []
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '召唤兽列表加载失败')
  } finally {
    petLoading.value = false
  }
}
const loadSpecialSkills = async () => {
  specialSkillLoading.value = true
  try {
    const list = await listSpecialSkills(true)
    specialSkillOptions.value = list || []
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '特殊技能加载失败')
  } finally {
    specialSkillLoading.value = false
  }
}
const fillForm = reactive({
  petId: null as number | null,
  petName: '',
  skillCount: null as number | null,
  specialSkills: [] as string[],
  isWild: false,
  aptitudeAttack: 0,
  aptitudeDefense: 0,
  aptitudeHp: 0,
  aptitudeMp: 0,
  aptitudeSpeed: 0,
  growth: 0,
  costPrice: null as number | null,
  listingPrice: null as number | null,
  expectedProfit: 0,
  tags: [] as string[],
  remark: '',
  listingDate: dayjs().format('YYYY-MM-DD')
})
const formRules: FormRules = {
  petId: [
    { required: true, message: '请输入召唤兽 ID', trigger: 'blur' },
    { validator: positiveNumberValidator, trigger: 'blur' }
  ],
  skillCount: [{ required: true, message: '请输入技能数', trigger: 'change' }],
  costPrice: [
    { required: true, message: '请输入成本', trigger: 'blur' },
    { validator: positiveNumberValidator, trigger: 'blur' }
  ],
  listingPrice: [
    { required: true, message: '请输入上架售价', trigger: 'blur' },
    { validator: positiveNumberValidator, trigger: 'blur' }
  ]
}

const filteredAccounts = computed(() => accounts.value)

const emptySlotCount = computed(() => {
  if (!selectedAccount.value) return 0
  return selectedAccount.value.slots.filter((s) => s.isEmpty).length
})

const expectedProfit = computed(() => {
  const cost = Number(fillForm.costPrice || 0)
  const listing = Number(fillForm.listingPrice || 0)
  return listing - cost
})

watch(expectedProfit, (val) => {
  fillForm.expectedProfit = val
})

const submitDisabled = computed(() => {
  return (
    !fillForm.petId ||
    !fillForm.skillCount ||
    fillForm.costPrice === null ||
    fillForm.listingPrice === null
  )
})
const saleSubmitDisabled = computed(() => {
  return !saleForm.salePrice || saleForm.salePrice < 0 || saleForm.fee === null || saleForm.fee < 0 || !saleForm.saleDate
})
const openSaleDialog = () => {
  if (saleForm.channel === 'TREASURE') {
    const fee = Math.min(Number(saleForm.salePrice || 0) * 0.05, 1000)
    saleForm.fee = Number.isFinite(fee) ? Math.round(fee * 100) / 100 : 0
  }
  saleDialogVisible.value = true
}

watch(
  () => [saleForm.salePrice, saleForm.channel],
  () => {
    if (saleForm.channel === 'TREASURE') {
      const fee = Math.min(Number(saleForm.salePrice || 0) * 0.05, 1000)
      saleForm.fee = Number.isFinite(fee) ? Math.round(fee * 100) / 100 : 0
    }
  }
)

const gapTagType = (gap: number) => {
  if (gap >= 3) return 'danger'
  if (gap === 2) return 'warning'
  if (gap === 1) return 'info'
  return 'success'
}

const gapBorderClass = (gap: number) => {
  if (gap >= 3) return 'gap-danger'
  if (gap === 2) return 'gap-warn'
  if (gap === 1) return 'gap-info'
  return ''
}

const handlePetSelected = (petId: number) => {
  const pet = petOptions.value.find((item) => item.petId === petId)
  if (!pet) return
  fillForm.petName = pet.name
}

const fillFormFromListing = (slot: SlotView) => {
  const listing = slot.listing
  if (!listing) return
  fillForm.petId = listing.petId || null
  fillForm.petName = listing.petName || ''
  fillForm.skillCount = listing.skillCount || null
  fillForm.specialSkills = [...(listing.specialSkills || [])]
  fillForm.isWild = listing.isWild ?? false
  fillForm.aptitudeAttack = listing.aptitudeAttack ?? 0
  fillForm.aptitudeDefense = listing.aptitudeDefense ?? 0
  fillForm.aptitudeHp = listing.aptitudeHp ?? 0
  fillForm.aptitudeMp = listing.aptitudeMp ?? 0
  fillForm.aptitudeSpeed = listing.aptitudeSpeed ?? 0
  fillForm.growth = listing.growth ?? 0
  fillForm.costPrice = listing.costPrice ?? null
  fillForm.listingPrice = listing.listingPrice ?? null
  fillForm.expectedProfit = listing.expectedProfit ?? 0
  fillForm.tags = listing.tags ? [...listing.tags] : []
  fillForm.remark = listing.remark || ''
  fillForm.listingDate = listing.listingDate || dayjs().format('YYYY-MM-DD')
  saleForm.salePrice = listing.listingPrice ?? null
  if (saleForm.channel === 'TREASURE') {
    const fee = Math.min(Number(saleForm.salePrice || 0) * 0.05, 1000)
    saleForm.fee = Number.isFinite(fee) ? Math.round(fee * 100) / 100 : 0
  }
}

const handleSelectSlot = async (slot: SlotView) => {
  if (slot.isEmpty) {
    targetSlotIndex.value = slot.index
    editingSlotNo.value = null
    resetForm()
    return
  }
  if (selectedAccount.value) {
    await refreshSlots(selectedAccount.value)
    const latest = selectedAccount.value.slots.find((s) => s.slotNo === slot.slotNo)
    if (latest) {
      slot = latest
    }
  }
  targetSlotIndex.value = slot.index
  editingSlotNo.value = slot.slotNo
  fillFormFromListing(slot)
}

const attrLabelWidth = '60px'

const applyAccountUpdate = (accountId: number, updater: (account: AccountCard) => AccountCard) => {
  let updated: AccountCard | null = null
  accounts.value = accounts.value.map((acc) => {
    if (acc.id === accountId) {
      updated = updater(acc)
      return updated
    }
    return acc
  })
  if (selectedAccount.value?.id === accountId && updated) {
    selectedAccount.value = updated
  }
}

const refreshSlots = async (account: AccountCard) => {
  selectedAccount.value = account
  try {
    const resp = await fetchAccountSlots(account.id)
    const slots = mapSlots(resp.slots || [])
    const gap = Math.max(0, 4 - (resp.onSaleCount || 0))
    applyAccountUpdate(account.id, (acc) => ({
      ...acc,
      slots,
      onSaleCount: resp.onSaleCount,
      gap
    }))
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '槽位数据加载失败')
  }
  const latest = accounts.value.find((a) => a.id === account.id)
  if (latest) {
    selectedAccount.value = latest
  }
  // 保持选中槽位的索引同步
  if (targetSlotIndex.value !== null && selectedAccount.value) {
    const slot = selectedAccount.value.slots.find((s) => s.slotNo === (targetSlotIndex.value + 1))
    if (slot) {
      targetSlotIndex.value = slot.index
    }
  }
}

const openFillSlot = async (account: AccountCard, slotIndex?: number | null) => {
  await refreshSlots(account)
  const targetIndex =
    slotIndex !== null && slotIndex !== undefined
      ? slotIndex
      : selectedAccount.value?.slots.find((s) => s.isEmpty)?.index ?? 0
  targetSlotIndex.value = targetIndex
  editingSlotNo.value = null
  resetForm()
  drawerOpen.value = true
}

const openViewOnSale = async (account: AccountCard) => {
  await refreshSlots(account)
  targetSlotIndex.value = null
  editingSlotNo.value = null
  resetForm()
  drawerOpen.value = true
}

const resetForm = () => {
  fillForm.petId = null
  fillForm.petName = ''
  fillForm.skillCount = null
  fillForm.specialSkills = []
  fillForm.isWild = false
  fillForm.aptitudeAttack = 0
  fillForm.aptitudeDefense = 0
  fillForm.aptitudeHp = 0
  fillForm.aptitudeMp = 0
  fillForm.aptitudeSpeed = 0
  fillForm.growth = 0
  fillForm.costPrice = null
  fillForm.listingPrice = null
  fillForm.expectedProfit = 0
  fillForm.tags = []
  fillForm.remark = ''
  fillForm.listingDate = dayjs().format('YYYY-MM-DD')
  editingSlotNo.value = null
  saleForm.salePrice = null
  saleForm.fee = 0
  saleForm.channel = 'TREASURE'
  saleForm.saleDate = dayjs().format('YYYY-MM-DD')
  saleForm.remark = ''
}

watch(drawerOpen, (open) => {
  if (open) {
    resetForm()
  }
})

const handleSubmit = async () => {
  if (!formRef.value || !selectedAccount.value) return
  try {
    await formRef.value.validate()
  } catch {
    ElMessage.error('请完整填写必填项')
    return
  }
  submitting.value = true
  const targetSlot =
    targetSlotIndex.value !== null && targetSlotIndex.value !== undefined
      ? targetSlotIndex.value
      : selectedAccount.value.slots.find((s) => s.isEmpty)?.index ?? 0
  const slotNo = targetSlot + 1
  const payload = {
    petId: Number(fillForm.petId),
    petName: fillForm.petName,
    skillCount: Number(fillForm.skillCount),
    specialSkills: [...fillForm.specialSkills],
    isWild: !!fillForm.isWild,
    aptitudeAttack: Number(fillForm.aptitudeAttack || 0),
    aptitudeDefense: Number(fillForm.aptitudeDefense || 0),
    aptitudeHp: Number(fillForm.aptitudeHp || 0),
    aptitudeMp: Number(fillForm.aptitudeMp || 0),
    aptitudeSpeed: Number(fillForm.aptitudeSpeed || 0),
    growth: Number(fillForm.growth || 0),
    costPrice: Number(fillForm.costPrice),
    listingPrice: Number(fillForm.listingPrice),
    expectedProfit: expectedProfit.value,
    tags: [...fillForm.tags],
    remark: fillForm.remark,
    listingDate: fillForm.listingDate
  }
  try {
    const resp = editingSlotNo.value
      ? await updateAccountSlot(selectedAccount.value.id, slotNo, payload)
      : await fillAccountSlot(selectedAccount.value.id, slotNo, payload)
    const newSlot = mapSlots([resp.slot])[0]
    const gap = resp.shortage ?? Math.max(0, 4 - resp.onSaleCount)
    applyAccountUpdate(resp.accountId, (acc) => {
      const slots = acc.slots.map((s) => (s.slotNo === resp.slotNo ? newSlot : s))
      return { ...acc, slots, onSaleCount: resp.onSaleCount, gap }
    })
    const refreshed = accounts.value.find((a) => a.id === resp.accountId)
    if (refreshed) {
      selectedAccount.value = refreshed
    }
    await fetchSummary()
    if (editingSlotNo.value) {
      ElMessage.success('更新成功')
      editingSlotNo.value = slotNo
      targetSlotIndex.value = newSlot.index
    } else {
      // 自动跳到下一个空槽位
      const nextEmpty = selectedAccount.value?.slots.find((s) => s.isEmpty)
      targetSlotIndex.value = nextEmpty ? nextEmpty.index : null
      if (emptySlotCount.value === 0) {
        ElMessage.success('该账号已满 4 / 4')
        drawerOpen.value = false
      } else {
        ElMessage.success('补位成功')
      }
    }
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '提交失败，请重试')
  } finally {
    submitting.value = false
  }
}

const handleClearSlot = async () => {
  if (!selectedAccount.value || editingSlotNo.value === null) return
  submitting.value = true
  try {
    const resp = await clearAccountSlot(selectedAccount.value.id, editingSlotNo.value)
    const newSlot = mapSlots([resp.slot])[0]
    const gap = resp.shortage ?? Math.max(0, 4 - resp.onSaleCount)
    applyAccountUpdate(resp.accountId, (acc) => {
      const slots = acc.slots.map((s) => (s.slotNo === resp.slotNo ? newSlot : s))
      return { ...acc, slots, onSaleCount: resp.onSaleCount, gap }
    })
    const refreshed = accounts.value.find((a) => a.id === resp.accountId)
    if (refreshed) {
      selectedAccount.value = refreshed
    }
    await fetchSummary()
    ElMessage.success('槽位已清空')
    const nextEmpty = selectedAccount.value?.slots.find((s) => s.isEmpty)
    targetSlotIndex.value = nextEmpty ? nextEmpty.index : null
    editingSlotNo.value = null
    resetForm()
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '清空失败')
  } finally {
    submitting.value = false
  }
}

const handleSale = async () => {
  if (!selectedAccount.value || editingSlotNo.value === null) return
  if (saleSubmitDisabled.value) {
    ElMessage.error('请填写完整售出信息')
    return
  }
  if (saleForm.channel === 'TREASURE') {
    const feeCalc = Math.min(Number(saleForm.salePrice || 0) * 0.05, 1000)
    saleForm.fee = Number.isFinite(feeCalc) ? Math.round(feeCalc * 100) / 100 : 0
  }
  submitting.value = true
  try {
    const payload = {
      salePrice: Number(saleForm.salePrice),
      fee: Number(saleForm.fee || 0),
      channel: saleForm.channel,
      saleDate: saleForm.saleDate,
      remark: saleForm.remark
    }
    const resp = await sellAccountSlot(selectedAccount.value.id, editingSlotNo.value, payload)
    const newSlot = mapSlots([resp.slot])[0]
    const gap = resp.shortage ?? Math.max(0, 4 - resp.onSaleCount)
    applyAccountUpdate(resp.accountId, (acc) => {
      const slots = acc.slots.map((s) => (s.slotNo === resp.slotNo ? newSlot : s))
      return { ...acc, slots, onSaleCount: resp.onSaleCount, gap }
    })
    const refreshed = accounts.value.find((a) => a.id === resp.accountId)
    if (refreshed) {
      selectedAccount.value = refreshed
    }
    await fetchSummary()
    ElMessage.success('售出成功')
    const nextEmpty = selectedAccount.value?.slots.find((s) => s.isEmpty)
    targetSlotIndex.value = nextEmpty ? nextEmpty.index : null
    editingSlotNo.value = null
    resetForm()
    saleDialogVisible.value = false
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '售出失败')
  } finally {
    submitting.value = false
  }
}

const handleSearch = () => {
  pagination.pageNo = 1
  refreshData()
}

onMounted(() => {
  searchPets()
  loadSpecialSkills()
  refreshData()
})
</script>

<style scoped>
.inventory-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.inventory-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.inventory-title {
  font-size: 18px;
  font-weight: 700;
}
.inventory-subtitle {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
}
.stat-card {
  display: flex;
  gap: 10px;
  align-items: center;
}
.stat-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.stat-value {
  font-size: 20px;
  font-weight: 700;
}
.stat-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}
.stat-card.primary .stat-icon {
  background: #e0f2fe;
}
.stat-card.danger .stat-icon {
  background: #fee2e2;
}
.stat-card.success .stat-icon {
  background: #dcfce7;
}
.stat-card.warn .stat-icon {
  background: #fef3c7;
}
.danger-text {
  color: #ef4444;
}
.success-text {
  color: #16a34a;
}
.warn-text {
  color: #f59e0b;
}
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin: 8px 0 4px;
}
.compact-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.compact-bar .filter-item {
  height: 32px;
}
.compact-bar .filter-item.region {
  width: 160px;
}
.compact-bar .filter-item.account {
  width: 200px;
}
.compact-bar .filter-item.status {
  width: 140px;
}
.compact-bar .filter-item.sort {
  width: 160px;
}
.filter-search {
  width: 88px;
}
.filter-spacer {
  flex: 1;
  min-width: 40px;
}
.filter-item {
  min-width: 160px;
}
.filter-item.mini {
  min-width: 120px;
}
.inventory-list__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.inventory-list__title {
  font-weight: 600;
}
.inventory-list__meta {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}
.account-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.gap-danger {
  border: 1px solid rgba(239, 68, 68, 0.35);
}
.gap-warn {
  border: 1px solid rgba(245, 158, 11, 0.35);
}
.gap-info {
  border: 1px solid rgba(59, 130, 246, 0.35);
}
.account-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.account-name {
  font-weight: 600;
}
.account-region {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  display: flex;
  align-items: center;
}
.account-tags {
  display: flex;
  gap: 6px;
  align-items: center;
}
.slot-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.slot-card {
  border: 1px dashed var(--el-border-color);
  border-radius: 10px;
  padding: 10px;
  min-height: 78px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.slot-card.empty {
  cursor: pointer;
}
.slot-card.filled {
  border-style: solid;
}
.slot-card.target {
  border-color: var(--el-color-primary);
}
.slot-card.empty:active,
.slot-card.target {
  box-shadow: 0 0 0 1px var(--el-color-primary);
}
.slot-empty {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.slot-name {
  font-weight: 600;
}
.slot-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.slot-price {
  color: var(--el-text-color-regular);
  font-weight: 600;
}
.slot-skills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.account-actions {
  display: flex;
  gap: 8px;
}
.empty-block {
  border: 1px dashed var(--el-border-color);
  padding: 24px;
  text-align: center;
  color: var(--el-text-color-secondary);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.empty-icon {
  font-size: 28px;
  margin: 0 auto 4px;
}
.empty-text {
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.empty-sub {
  font-size: 12px;
}
.drawer {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid var(--el-border-color);
}
.drawer-title {
  font-size: 16px;
  font-weight: 700;
}
.drawer-sub {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.drawer-section {
  margin-top: 12px;
}
.section-title {
  font-weight: 600;
  margin-bottom: 8px;
}
.drawer-slot-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.slot-label {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.inventory-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}
.form-tip {
  background: var(--el-fill-color-light);
  color: var(--el-text-color-secondary);
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 13px;
  margin-bottom: 10px;
}
.form-grid {
  display: grid;
  gap: 12px 16px;
}
.form-grid.two {
  grid-template-columns: repeat(2, minmax(220px, 1fr));
}
.form-grid.three {
  grid-template-columns: repeat(3, minmax(200px, 1fr));
}
.form-grid.three {
  column-gap: 12px;
}
.form-grid.three .el-input-number {
  width: 100%;
}
.attr-grid :deep(.el-form-item__label) {
  width: 60px;
  padding-right: 6px;
}
.attr-input {
  width: 140px;
}
.attr-input--growth {
  width: 160px;
}
.badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin-bottom: 6px;
}
.badge-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.inventory-list__drawer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 360px;
  overflow: auto;
  padding-right: 4px;
}
.inventory-item {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  gap: 10px;
  align-items: center;
  border: 1px solid var(--el-border-color);
  border-radius: 10px;
  padding: 10px;
}
.inventory-item.selected {
  border-color: var(--el-color-primary);
  background: rgba(64, 158, 255, 0.06);
}
.inventory-item__main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.inventory-item__title {
  display: flex;
  gap: 6px;
  align-items: center;
}
.inventory-item__title .name {
  font-weight: 600;
}
.inventory-item__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.inventory-item__price {
  font-weight: 700;
}
.drawer-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}
.drawer-actions {
  display: flex;
  gap: 8px;
}
.drawer-meta {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
.price-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 14px;
  row-gap: 10px;
}
.price-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.price-item--full {
  width: 100%;
}
.price-item--full .price-label {
  min-width: 70px;
}
.price-label {
  min-width: 60px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
.price-input {
  width: 180px;
}
@media (max-width: 768px) {
  .card-grid {
    grid-template-columns: 1fr;
  }
  .drawer-slot-grid {
    grid-template-columns: 1fr;
  }
}
</style>
