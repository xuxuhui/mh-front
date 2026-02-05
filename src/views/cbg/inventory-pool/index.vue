<template>
  <div class="inventory-pool-page">
    <ContentWrap>
      <div class="page-header">
        <div>
          <div class="title">库存池</div>
          <div class="subtitle">管理待补位胚子，支持一键补位、状态自动联动</div>
        </div>
        <div class="header-actions">
          <el-button type="primary" @click="openCreate">
            <Icon icon="ep:plus" class="mr-4px" /> 新增胚子
          </el-button>
        </div>
      </div>

      <el-tabs v-model="activeTab" class="status-tabs" @tab-change="handleTabChange">
        <el-tab-pane label="待补位" name="TO_FILL" />
        <el-tab-pane label="已补位" name="FILLED" />
        <el-tab-pane label="已售出" name="SOLD" />
      </el-tabs>

      <el-alert
        v-if="activeTab === 'TO_FILL'"
        class="tip-bar"
        type="info"
        :closable="false"
        show-icon
        description="补位成功后会自动变为「已补位」，槽位清空会回退为「待补位」，售出会变为「已售出」。"
      />

      <el-form :inline="true" :model="filters" class="filter-row" size="small">
        <el-form-item label="账号">
          <el-select
            v-model="filters.accountId"
            filterable
            remote
            clearable
            placeholder="选择账号"
            :remote-method="loadAccountOptions"
            :loading="accountLoading"
            class="filter-input"
          >
            <el-option
              v-for="item in accountOptions"
              :key="item.id"
              :label="formatAccountLabel(item)"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="自定义名称">
          <el-input
            v-model="filters.customName"
            placeholder="输入自定义名称"
            clearable
            class="filter-input"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="召唤兽名称">
          <el-input
            v-model="filters.petName"
            placeholder="模糊搜索"
            clearable
            class="filter-input"
            @keyup.enter="handleSearch"
          >
            <template #prefix>
              <Icon icon="ep:search" />
            </template>
          </el-input>
        </el-form-item>
        <el-form-item>
          <el-checkbox v-model="filters.onlyUnbound">仅看未绑定账号</el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
          <el-button text type="primary" @click="advancedOpen = !advancedOpen">
            {{ advancedOpen ? '收起高级筛选' : '高级筛选' }}
          </el-button>
        </el-form-item>
      </el-form>

      <el-collapse-transition>
        <div v-show="advancedOpen" class="advanced-filters">
          <el-form :inline="true" size="small" class="advanced-row">
            <el-form-item label="技能数">
              <el-select v-model="filters.skillCount" placeholder="全部" clearable class="mini-input">
                <el-option v-for="num in skillOptions" :key="num" :label="`${num} 技`" :value="num" />
              </el-select>
            </el-form-item>
            <el-form-item label="标签">
              <el-select
                v-model="filters.tags"
                multiple
                filterable
                allow-create
                default-first-option
                placeholder="选择或输入标签"
                class="long-input"
              >
                <el-option v-for="tag in tagSuggestions" :key="tag" :label="tag" :value="tag" />
              </el-select>
            </el-form-item>
            <el-form-item label="是否野生">
              <el-select v-model="filters.isWild" clearable placeholder="全部" class="mini-input">
                <el-option :value="true" label="是" />
                <el-option :value="false" label="否" />
              </el-select>
            </el-form-item>
            <el-form-item label="成本区间">
              <div class="range-input">
                <el-input-number v-model="filters.costRange[0]" :min="0" :step="100" :controls="false" />
                <span class="range-sep">-</span>
                <el-input-number v-model="filters.costRange[1]" :min="0" :step="100" :controls="false" />
              </div>
            </el-form-item>
            <el-form-item label="上架价区间">
              <div class="range-input">
                <el-input-number v-model="filters.listingRange[0]" :min="0" :step="100" :controls="false" />
                <span class="range-sep">-</span>
                <el-input-number v-model="filters.listingRange[1]" :min="0" :step="100" :controls="false" />
              </div>
            </el-form-item>
            <el-form-item label="上架日期">
              <el-date-picker
                v-model="filters.listingDate"
                type="daterange"
                value-format="YYYY-MM-DD"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
              />
            </el-form-item>
          </el-form>
        </div>
      </el-collapse-transition>
    </ContentWrap>

    <div class="summary-grid" v-loading="summaryLoading">
      <el-card shadow="never" class="summary-card">
        <div class="summary-title">总资产</div>
        <div class="summary-value">¥{{ formatMoney(summary.totalAsset) }}</div>
        <div class="summary-sub">记录数：{{ summary.count }}</div>
      </el-card>
      <el-card shadow="never" class="summary-card">
        <div class="summary-title">待补位成本</div>
        <div class="summary-value">¥{{ formatMoney(summary.toFillCostTotal) }}</div>
      </el-card>
      <el-card shadow="never" class="summary-card">
        <div class="summary-title">在售上架价</div>
        <div class="summary-value">¥{{ formatMoney(summary.onSaleListingTotal) }}</div>
      </el-card>
    </div>

    <ContentWrap>
      <div class="table-head">
        <div class="table-title">
          库存池列表
          <span class="table-sub">共 {{ total }} 条</span>
        </div>
        <div class="table-actions">
          <el-button text type="primary" size="small" @click="fetchList">
            <Icon icon="ep:refresh" class="mr-4px" /> 刷新
          </el-button>
        </div>
      </div>

      <el-table
        :data="tableData"
        v-loading="loading"
        row-key="id"
        size="small"
        border
        @row-click="(row) => openDrawer(row, 'detail')"
      >
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" effect="dark" size="small">
              {{ statusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="自定义名称" min-width="160">
          <template #default="{ row }">
            {{ row.customName || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="宠物" min-width="170">
          <template #default="{ row }">
            <div class="pet-cell">
              <div class="pet-name">{{ row.petName }}</div>
              <div class="pet-meta">
                <el-tag size="small" type="info">{{ row.skillCount }}技</el-tag>
                <el-tag v-if="row.isWild" size="small" type="warning">野生</el-tag>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="特殊技能" min-width="220">
          <template #default="{ row }">
            <div class="skill-tags">
              <template v-if="(row.specialSkills || []).length">
                <el-tag v-for="skill in limitedSkills(row.specialSkills || [])" :key="skill" size="small" effect="plain">
                  {{ skill }}
                </el-tag>
                <el-tag v-if="row.specialSkills && row.specialSkills.length > 2" size="small" effect="plain">
                  +{{ row.specialSkills.length - 2 }}
                </el-tag>
              </template>
              <span v-else class="muted">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="归属账号" min-width="180">
          <template #default="{ row }">
            <div class="account-cell">
              <div class="account-name">{{ row.accountName || '未绑定' }}</div>
              <div class="account-region" v-if="row.regionName">{{ row.regionName }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="价格" min-width="200">
          <template #default="{ row }">
            <div class="price-cell">
              <div>成本 ¥{{ formatMoney(row.costPrice) }}</div>
              <div>上架 ¥{{ formatMoney(row.listingPrice) }}</div>
              <div class="profit" :class="row.expectedProfit && row.expectedProfit >= 0 ? 'profit-pos' : 'profit-neg'">
                预期 ¥{{ formatMoney(row.expectedProfit) }}
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="listingDate" label="上架日期" min-width="120">
          <template #default="{ row }">
            {{ row.listingDate || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="销售日期" min-width="120">
          <template #default="{ row }">
            {{ row.saleDate || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="最近动作" min-width="180">
          <template #default="{ row }">
            <div class="action-tags">
              <el-tag v-if="row.slotNo" size="small" effect="plain">
                槽位 {{ row.slotNo }}
              </el-tag>
              <el-tag v-if="row.listingId" size="small" type="info" effect="plain">
                listing {{ row.listingId }}
              </el-tag>
              <el-tag v-if="row.saleRecordId" size="small" type="success" effect="plain">
                sale {{ row.saleRecordId }}
              </el-tag>
              <span v-if="!row.slotNo && !row.listingId && !row.saleRecordId" class="muted">-</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 'TO_FILL'" type="primary" text size="small" @click.stop="openDrawer(row, 'fill')">
              一键补位
            </el-button>
            <el-button
              v-if="row.status === 'TO_FILL'"
              type="primary"
              text
              size="small"
              @click.stop="openDrawer(row, 'edit')"
            >
              编辑
            </el-button>
            <el-button type="primary" text size="small" @click.stop="openDrawer(row, 'detail')">详情</el-button>
            <el-button
              v-if="row.status === 'TO_FILL'"
              type="danger"
              text
              size="small"
              @click.stop="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="table-footer">
        <el-pagination
          v-model:current-page="pagination.pageNo"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50]"
          layout="total, prev, pager, next, sizes"
          :total="total"
          background
          small
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </ContentWrap>

    <el-drawer v-model="drawerVisible" size="720px" :with-header="false">
      <template #default>
        <div v-if="currentItem" class="drawer">
          <div class="drawer-header">
            <div>
              <div class="drawer-title">{{ currentItem.petName }} · {{ currentItem.skillCount }}技</div>
              <div class="drawer-sub">
                {{ currentItem.accountName || '未绑定' }}
                <template v-if="currentItem.regionName"> · {{ currentItem.regionName }}</template>
              </div>
              <div class="drawer-meta inline">
                <span>自定义名称：{{ currentItem.customName || '-' }}</span>
                <span v-if="currentItem.saleDate">销售日期：{{ currentItem.saleDate }}</span>
              </div>
            </div>
            <el-tag :type="statusTagType(currentItem.status)" effect="dark" size="small">
              {{ statusLabel(currentItem.status) }}
            </el-tag>
          </div>
          <div class="drawer-meta">
            <span v-if="currentItem.listingId">listingId: {{ currentItem.listingId }}</span>
            <span v-if="currentItem.saleRecordId">saleRecordId: {{ currentItem.saleRecordId }}</span>
            <span v-if="currentItem.slotNo">槽位 {{ currentItem.slotNo }}</span>
          </div>

          <el-form
            ref="drawerFormRef"
            :model="formModel"
            :rules="formRules"
            label-width="110px"
            label-position="left"
            :disabled="formDisabled"
            class="form-block"
          >
            <el-divider content-position="left">基础信息</el-divider>
            <div class="form-grid two">
              <el-form-item label="召唤兽" prop="petId">
                <el-select
                  v-model="formModel.petId"
                  filterable
                  remote
                  clearable
                  placeholder="搜索召唤兽"
                  :remote-method="searchPets"
                  :loading="petLoading"
                  :disabled="formDisabled"
                  @change="handlePetSelected"
                >
                  <el-option v-for="pet in petOptions" :key="pet.petId" :label="pet.name" :value="pet.petId" />
                </el-select>
              </el-form-item>
              <el-form-item label="技能数" prop="skillCount">
                <el-input-number
                  v-model="formModel.skillCount"
                  :min="0"
                  :max="20"
                  :controls="false"
                  :disabled="formDisabled"
                />
              </el-form-item>
              <el-form-item label="特殊技能">
                <el-select
                  v-model="formModel.specialSkills"
                  multiple
                  filterable
                  allow-create
                  default-first-option
                  :loading="specialSkillLoading"
                  placeholder="选择或输入"
                  :disabled="formDisabled"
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
              <el-form-item label="自定义名称" prop="customName">
                <el-input
                  v-model="formModel.customName"
                  :disabled="formDisabled"
                  maxlength="64"
                  show-word-limit
                  placeholder="可选"
                />
              </el-form-item>
              <el-form-item label="是否野生">
                <el-switch v-model="formModel.isWild" :disabled="formDisabled" />
              </el-form-item>
            </div>

            <el-divider content-position="left">资质信息</el-divider>
            <div class="form-grid three attr-grid">
              <el-form-item label="攻资">
                <el-input-number v-model="formModel.aptitudeAttack" :min="0" :controls="false" :disabled="formDisabled" />
              </el-form-item>
              <el-form-item label="防资">
                <el-input-number
                  v-model="formModel.aptitudeDefense"
                  :min="0"
                  :controls="false"
                  :disabled="formDisabled"
                />
              </el-form-item>
              <el-form-item label="体资">
                <el-input-number v-model="formModel.aptitudeHp" :min="0" :controls="false" :disabled="formDisabled" />
              </el-form-item>
              <el-form-item label="法资">
                <el-input-number v-model="formModel.aptitudeMp" :min="0" :controls="false" :disabled="formDisabled" />
              </el-form-item>
              <el-form-item label="速资">
                <el-input-number v-model="formModel.aptitudeSpeed" :min="0" :controls="false" :disabled="formDisabled" />
              </el-form-item>
              <el-form-item label="成长">
                <el-input-number
                  v-model="formModel.growth"
                  :min="0"
                  :max="1.3"
                  :step="0.001"
                  :precision="3"
                  :controls="false"
                  :disabled="formDisabled"
                />
              </el-form-item>
            </div>

            <el-divider content-position="left">价格信息</el-divider>
            <div class="price-row">
              <div class="price-item">
                <span class="price-label">成本 ¥</span>
                <el-input-number
                  v-model="formModel.costPrice"
                  :min="0"
                  :step="100"
                  :controls="false"
                  :disabled="formDisabled"
                />
              </div>
              <div class="price-item">
                <span class="price-label">上架 ¥</span>
                <el-input-number
                  v-model="formModel.listingPrice"
                  :min="0"
                  :step="100"
                  :controls="false"
                  :disabled="formDisabled"
                />
              </div>
              <div class="price-item">
                <span class="price-label">预期 ¥</span>
                <el-input-number :model-value="expectedProfit" :controls="false" disabled />
              </div>
            </div>

            <el-divider content-position="left">辅助信息</el-divider>
            <div class="form-grid two">
              <el-form-item label="标签">
                <el-select
                  v-model="formModel.tags"
                  multiple
                  filterable
                  allow-create
                  default-first-option
                  placeholder="选择或输入标签"
                  :disabled="formDisabled"
                >
                  <el-option v-for="tag in tagSuggestions" :key="tag" :label="tag" :value="tag" />
                </el-select>
              </el-form-item>
              <el-form-item label="上架日期" prop="listingDate">
                <el-date-picker
                  v-model="formModel.listingDate"
                  type="date"
                  format="YYYY-MM-DD"
                  value-format="YYYY-MM-DD"
                  placeholder="选择日期"
                  :disabled="formDisabled"
                />
              </el-form-item>
            </div>
            <el-form-item label="备注">
              <el-input
                v-model="formModel.remark"
                type="textarea"
                :autosize="{ minRows: 2, maxRows: 4 }"
                placeholder="补充备注"
                :disabled="formDisabled"
              />
            </el-form-item>
          </el-form>

          <div v-if="drawerMode === 'fill'" class="fill-panel">
            <div class="section-title">补位信息</div>
            <div class="fill-form">
              <el-select
                v-model="fillForm.accountId"
                filterable
                remote
                clearable
                placeholder="选择补位账号"
                :remote-method="loadAccountOptions"
                :loading="accountLoading"
                class="filter-input"
                :disabled="fillAccountLocked"
              >
                <el-option
                  v-for="item in accountOptions"
                  :key="item.id"
                  :label="formatAccountLabel(item)"
                  :value="item.id"
                />
              </el-select>
              <el-radio-group v-model="fillForm.slotNo" class="slot-radio" :disabled="slotLoading || !fillForm.accountId">
                <el-radio-button
                  v-for="slot in slotOptions"
                  :key="slot.slotNo"
                  :label="slot.slotNo"
                  :disabled="slot.status === 'OCCUPIED'"
                  :class="slot.status === 'OCCUPIED' ? 'occupied' : 'empty'"
                >
                  <div class="slot-radio__label">
                    槽位 {{ slot.slotNo }}
                    <span v-if="slot.status === 'OCCUPIED'" class="occupied-text">
                      （已占用{{ slot.listing?.petName ? `·${slot.listing.petName}` : '' }}）
                    </span>
                    <span v-else class="empty-text">（空）</span>
                  </div>
                </el-radio-button>
              </el-radio-group>
            </div>
            <div class="form-tip">选择目标账号与槽位，确认后将自动补位并更新库存池状态。</div>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="drawer-footer">
          <el-button @click="drawerVisible = false">关闭</el-button>
          <el-button
            v-if="drawerMode === 'edit'"
            type="primary"
            :loading="saving"
            :disabled="!currentItem || currentItem.status !== 'TO_FILL'"
            @click="handleUpdate"
          >
            保存修改
          </el-button>
          <el-button
            v-if="drawerMode === 'fill'"
            type="primary"
            :loading="saving"
            :disabled="!fillForm.accountId || !fillForm.slotNo || !hasEmptySlot"
            @click="handleFill"
          >
            确认补位
          </el-button>
        </div>
      </template>
    </el-drawer>

    <el-dialog
      v-model="createVisible"
      title="新增胚子"
      width="960px"
      destroy-on-close
      append-to-body
      @closed="resetCreateForm"
    >
      <el-form
        ref="createFormRef"
        :model="createForm"
        :rules="createFormRules"
        label-width="100px"
        class="form-block create-form"
      >
        <el-divider content-position="left">基础信息</el-divider>
        <el-row :gutter="24" class="form-row">
          <el-col :span="12">
            <el-form-item label="召唤兽" prop="petId">
              <el-select
                v-model="createForm.petId"
                filterable
                remote
                clearable
                placeholder="搜索召唤兽"
                :remote-method="searchPets"
                :loading="petLoading"
                @change="(val) => handlePetSelected(val, 'create')"
              >
                <el-option v-for="pet in petOptions" :key="pet.petId" :label="pet.name" :value="pet.petId" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="技能数" prop="skillCount">
              <el-input-number v-model="createForm.skillCount" :min="0" :max="20" :controls="false" class="full-width" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="24" class="form-row">
          <el-col :span="12">
            <el-form-item label="特殊技能">
              <el-select
                v-model="createForm.specialSkills"
                multiple
                filterable
                allow-create
                default-first-option
                :loading="specialSkillLoading"
                placeholder="选择或输入"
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
          </el-col>
          <el-col :span="12">
            <el-form-item label="自定义名称" prop="customName">
              <el-input v-model="createForm.customName" maxlength="64" show-word-limit placeholder="可选" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="24" class="form-row">
          <el-col :span="12">
            <el-form-item label="是否野生">
              <el-switch v-model="createForm.isWild" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">资质信息</el-divider>
        <el-row :gutter="24" class="form-row">
          <el-col :span="12">
            <el-form-item label="攻资">
              <el-input-number v-model="createForm.aptitudeAttack" :min="0" :controls="false" class="full-width" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="防资">
              <el-input-number v-model="createForm.aptitudeDefense" :min="0" :controls="false" class="full-width" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="体资">
              <el-input-number v-model="createForm.aptitudeHp" :min="0" :controls="false" class="full-width" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="法资">
              <el-input-number v-model="createForm.aptitudeMp" :min="0" :controls="false" class="full-width" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="速资">
              <el-input-number v-model="createForm.aptitudeSpeed" :min="0" :controls="false" class="full-width" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="成长">
              <el-input-number
                v-model="createForm.growth"
                :min="0"
                :max="1.3"
                :step="0.001"
                :precision="3"
                :controls="false"
                class="full-width"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">价格信息</el-divider>
        <el-row :gutter="24" class="form-row">
          <el-col :span="12">
            <el-form-item label="成本">
              <el-input-number v-model="createForm.costPrice" :min="0" :step="100" :controls="false" class="full-width" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="上架价">
              <el-input-number
                v-model="createForm.listingPrice"
                :min="0"
                :step="100"
                :controls="false"
                class="full-width"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="预期利润">
              <el-input-number :model-value="createExpectedProfit" :controls="false" disabled class="full-width" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">辅助信息</el-divider>
        <el-row :gutter="24" class="form-row">
          <el-col :span="12">
            <el-form-item label="归属账号" prop="accountId">
              <el-select
                v-model="createForm.accountId"
                filterable
                remote
                clearable
                placeholder="选择账号"
                :remote-method="loadAccountOptions"
                :loading="accountLoading"
              >
                <el-option
                  v-for="item in accountOptions"
                  :key="item.id"
                  :label="formatAccountLabel(item)"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="标签">
              <el-select
                v-model="createForm.tags"
                multiple
                filterable
                allow-create
                default-first-option
                placeholder="选择或输入标签"
              >
                <el-option v-for="tag in tagSuggestions" :key="tag" :label="tag" :value="tag" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注">
              <el-input
                v-model="createForm.remark"
                type="textarea"
                :autosize="{ minRows: 2, maxRows: 4 }"
                placeholder="补充备注"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" :disabled="createDisabled" @click="handleCreate">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue'
import dayjs from 'dayjs'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  createInventory,
  deleteInventory,
  fillInventory,
  getInventoryDetail,
  getInventoryPoolSummary,
  getInventoryPoolPage,
  updateInventory,
  type FillInventoryResponse,
  type InventoryPoolItem,
  type InventoryPoolPayload,
  type InventoryStatus,
  type InventoryPoolSummary
} from '@/api/cbg/inventory-pool'
import { listAccounts, type CbgAccount } from '@/api/cbg/account'
import { fetchAccountSlots, type InventorySlot } from '@/api/cbg/inventory'
import { getPets, type Pet } from '@/api/hc'
import { listSpecialSkills, type SpecialSkill } from '@/api/cbg/special-skill'

const loading = ref(false)
const summaryLoading = ref(false)
const saving = ref(false)
const drawerVisible = ref(false)
const createVisible = ref(false)
const drawerMode = ref<'detail' | 'edit' | 'fill'>('detail')
const activeTab = ref<InventoryStatus | 'ALL'>('TO_FILL')
const advancedOpen = ref(false)

const filters = reactive({
  accountId: undefined as number | undefined,
  customName: '',
  petName: '',
  onlyUnbound: false,
  skillCount: null as number | null,
  tags: [] as string[],
  isWild: null as boolean | null,
  costRange: [null, null] as Array<number | null>,
  listingRange: [null, null] as Array<number | null>,
  listingDate: [] as string[]
})

const pagination = reactive({
  pageNo: 1,
  pageSize: 10
})

const tableData = ref<InventoryPoolItem[]>([])
const total = ref(0)

const accountOptions = ref<CbgAccount[]>([])
const accountLoading = ref(false)
const petOptions = ref<Pet[]>([])
const petLoading = ref(false)
const specialSkillOptions = ref<SpecialSkill[]>([])
const specialSkillLoading = ref(false)
const slotLoading = ref(false)
const slotOptions = ref<InventorySlot[]>([])
const summary = reactive<InventoryPoolSummary>({
  totalAsset: 0,
  toFillCostTotal: 0,
  onSaleListingTotal: 0,
  count: 0
})

const currentItem = ref<InventoryPoolItem | null>(null)
const drawerFormRef = ref<FormInstance>()
const createFormRef = ref<FormInstance>()

const baseForm = () => ({
  accountId: null as number | null,
  customName: '',
  petId: null as number | null,
  petName: '',
  skillCount: null as number | null,
  specialSkills: [] as string[],
  isWild: false,
  aptitudeAttack: null as number | null,
  aptitudeDefense: null as number | null,
  aptitudeHp: null as number | null,
  aptitudeMp: null as number | null,
  aptitudeSpeed: null as number | null,
  growth: null as number | null,
  costPrice: null as number | null,
  listingPrice: null as number | null,
  tags: [] as string[],
  remark: '',
  listingDate: dayjs().format('YYYY-MM-DD'),
  expectedProfit: 0
})

const formModel = reactive(baseForm())
const createBaseForm = () => ({
  accountId: null as number | null,
  customName: '',
  petId: null as number | null,
  petName: '',
  skillCount: null as number | null,
  specialSkills: [] as string[],
  isWild: false,
  aptitudeAttack: null as number | null,
  aptitudeDefense: null as number | null,
  aptitudeHp: null as number | null,
  aptitudeMp: null as number | null,
  aptitudeSpeed: null as number | null,
  growth: null as number | null,
  costPrice: null as number | null,
  listingPrice: null as number | null,
  tags: [] as string[],
  remark: '',
  expectedProfit: 0
})
const createForm = reactive(createBaseForm())
const fillForm = reactive({
  accountId: null as number | null,
  slotNo: null as number | null
})

const customNameRule = [{ max: 64, message: '自定义名称最多 64 个字符', trigger: 'blur' }]

const formRules: FormRules = {
  petId: [{ required: true, message: '请选择召唤兽', trigger: 'change' }],
  skillCount: [{ required: true, message: '请输入技能数', trigger: 'change' }],
  costPrice: [{ required: true, message: '请输入成本', trigger: 'blur' }],
  listingPrice: [{ required: true, message: '请输入上架价', trigger: 'blur' }],
  listingDate: [{ required: true, message: '请选择上架日期', trigger: 'change' }],
  customName: customNameRule
}
const createFormRules: FormRules = {
  accountId: [{ required: true, message: '请选择归属账号', trigger: 'change' }],
  petId: [{ required: true, message: '请选择召唤兽', trigger: 'change' }],
  skillCount: [{ required: true, message: '请输入技能数', trigger: 'change' }],
  costPrice: [{ required: true, message: '请输入成本', trigger: 'blur' }],
  listingPrice: [{ required: true, message: '请输入上架价', trigger: 'blur' }],
  customName: customNameRule
}

const formDisabled = computed(() => drawerMode.value !== 'edit')
const fillAccountLocked = computed(() => drawerMode.value === 'fill' && !!currentItem.value?.accountId)

const statusLabel = (status: InventoryStatus) => {
  if (status === 'FILLED') return '已补位'
  if (status === 'SOLD') return '已售出'
  return '待补位'
}

const statusTagType = (status: InventoryStatus) => {
  if (status === 'FILLED') return 'primary'
  if (status === 'SOLD') return 'success'
  return 'info'
}

const skillOptions = Array.from({ length: 9 }).map((_, idx) => idx + 4)
const tagSuggestions = ['精品', '高连', '高法暴', '高资', '性价比', '新上架']

const expectedProfit = computed(() => Number(formModel.listingPrice || 0) - Number(formModel.costPrice || 0))
const createExpectedProfit = computed(
  () => Number(createForm.listingPrice || 0) - Number(createForm.costPrice || 0)
)

const limitedSkills = (skills: string[]) => skills.slice(0, 2)
const hasEmptySlot = computed(() => slotOptions.value.some((s) => s.status !== 'OCCUPIED'))
const createDisabled = computed(() => {
  return (
    saving.value ||
    !createForm.accountId ||
    !createForm.petId ||
    createForm.skillCount === null ||
    createForm.costPrice === null ||
    createForm.listingPrice === null
  )
})

const formatMoney = (val?: number | null) => {
  const num = Number(val || 0)
  return Number.isFinite(num) ? num.toLocaleString() : '0'
}

const formatAccountLabel = (item: CbgAccount) => `${item.accountName} · ${item.regionName || ''}`.trim()

const mapToForm = (item: InventoryPoolItem, target: any) => {
  target.accountId = item.accountId ?? null
  target.customName = item.customName || ''
  target.petId = item.petId ?? null
  target.petName = item.petName || ''
  target.skillCount = item.skillCount ?? null
  target.specialSkills = [...(item.specialSkills || [])]
  target.isWild = item.isWild ?? false
  target.aptitudeAttack = item.aptitudeAttack ?? null
  target.aptitudeDefense = item.aptitudeDefense ?? null
  target.aptitudeHp = item.aptitudeHp ?? null
  target.aptitudeMp = item.aptitudeMp ?? null
  target.aptitudeSpeed = item.aptitudeSpeed ?? null
  target.growth = item.growth ?? null
  target.costPrice = item.costPrice ?? null
  target.listingPrice = item.listingPrice ?? null
  target.tags = [...(item.tags || [])]
  target.remark = item.remark || ''
  target.listingDate = item.listingDate || dayjs().format('YYYY-MM-DD')
  target.expectedProfit = item.expectedProfit ?? 0
}

const resetForm = (target: any) => {
  Object.assign(target, baseForm())
}

const resetFillForm = () => {
  fillForm.accountId = null
  fillForm.slotNo = null
}

const loadSlotOptions = async (accountId: number) => {
  slotLoading.value = true
  try {
    const resp = await fetchAccountSlots(accountId)
    slotOptions.value = resp.slots || []
    const firstEmpty = slotOptions.value.find((s) => s.status !== 'OCCUPIED')
    fillForm.slotNo = firstEmpty ? firstEmpty.slotNo : null
    if (!firstEmpty) {
      ElMessage.warning('该账号暂无空槽位可补位')
    }
  } catch (err: any) {
    slotOptions.value = []
    ElMessage.error(err?.msg || err?.message || '槽位状态获取失败')
  } finally {
    slotLoading.value = false
  }
}

const loadAccountOptions = async (keyword?: string) => {
  accountLoading.value = true
  try {
    const resp = await listAccounts({ page: 1, pageSize: 30, accountName: keyword, regionName: undefined })
    accountOptions.value = resp.items || []
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '账号列表加载失败')
  } finally {
    accountLoading.value = false
  }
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

const handlePetSelected = (petId: number, mode: 'drawer' | 'create' = 'drawer') => {
  const pet = petOptions.value.find((item) => item.petId === petId)
  if (!pet) return
  if (mode === 'drawer') {
    formModel.petName = pet.name
  } else {
    createForm.petName = pet.name
  }
}

const loadSpecialSkills = async () => {
  if (specialSkillOptions.value.length) return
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

const buildQueryParams = () => {
  const [costMin, costMax] = filters.costRange
  const [listingMin, listingMax] = filters.listingRange
  const [start, end] = filters.listingDate || []
  return {
    status: activeTab.value,
    accountId: filters.accountId,
    customName: filters.customName,
    petName: filters.petName,
    onlyUnbound: filters.onlyUnbound,
    skillCount: filters.skillCount,
    tags: filters.tags,
    isWild: filters.isWild,
    costPriceMin: costMin,
    costPriceMax: costMax,
    listingPriceMin: listingMin,
    listingPriceMax: listingMax,
    listingDateStart: start || null,
    listingDateEnd: end || null,
    pageNo: pagination.pageNo,
    pageSize: pagination.pageSize
  }
}

const fetchSummary = async () => {
  summaryLoading.value = true
  try {
    const resp = await getInventoryPoolSummary({
      status: activeTab.value,
      accountId: filters.accountId || undefined,
      customName: filters.customName || undefined,
      petName: filters.petName || undefined
    })
    summary.totalAsset = resp.totalAsset || 0
    summary.toFillCostTotal = resp.toFillCostTotal || 0
    summary.onSaleListingTotal = resp.onSaleListingTotal || 0
    summary.count = resp.count || 0
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '资产总览加载失败')
  } finally {
    summaryLoading.value = false
  }
}

watch(
  () => fillForm.accountId,
  (val) => {
    fillForm.slotNo = null
    slotOptions.value = []
    if (val) {
      loadSlotOptions(Number(val))
    }
  }
)

const fetchList = async () => {
  loading.value = true
  try {
    const params = buildQueryParams()
    const resp = await getInventoryPoolPage(params)
    tableData.value = resp.list || []
    total.value = resp.total || 0
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '库存池加载失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.pageNo = 1
  fetchSummary()
  fetchList()
}

const handleReset = () => {
  filters.accountId = undefined
  filters.customName = ''
  filters.petName = ''
  filters.onlyUnbound = false
  filters.skillCount = null
  filters.tags = []
  filters.isWild = null
  filters.costRange = [null, null]
  filters.listingRange = [null, null]
  filters.listingDate = []
  handleSearch()
}

const handleTabChange = () => {
  pagination.pageNo = 1
  fetchSummary()
  fetchList()
}

const handlePageChange = (page: number) => {
  pagination.pageNo = page
  fetchList()
}

const handleSizeChange = (size: number) => {
  pagination.pageSize = size
  pagination.pageNo = 1
  fetchList()
}

const openDrawer = async (row: InventoryPoolItem, mode: 'detail' | 'edit' | 'fill') => {
  try {
    const detail = await getInventoryDetail(row.id)
    currentItem.value = detail
    mapToForm(detail, formModel)
    resetFillForm()
    drawerMode.value = mode
    if (mode === 'fill') {
      fillForm.accountId = detail.accountId ?? null
      if (fillForm.accountId) {
        await loadSlotOptions(fillForm.accountId)
      }
    }
    drawerVisible.value = true
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '加载详情失败')
  }
}

const handleUpdate = async () => {
  if (!currentItem.value) return
  if (!drawerFormRef.value) return
  try {
    await drawerFormRef.value.validate()
  } catch {
    ElMessage.error('请完善必填信息')
    return
  }
  saving.value = true
  const payload: InventoryPoolPayload = {
    accountId: formModel.accountId || undefined,
    customName: formModel.customName || undefined,
    petId: Number(formModel.petId),
    petName: formModel.petName,
    skillCount: Number(formModel.skillCount),
    specialSkills: [...(formModel.specialSkills || [])],
    isWild: !!formModel.isWild,
    aptitudeAttack: formModel.aptitudeAttack || 0,
    aptitudeDefense: formModel.aptitudeDefense || 0,
    aptitudeHp: formModel.aptitudeHp || 0,
    aptitudeMp: formModel.aptitudeMp || 0,
    aptitudeSpeed: formModel.aptitudeSpeed || 0,
    growth: formModel.growth || 0,
    costPrice: Number(formModel.costPrice),
    listingPrice: Number(formModel.listingPrice),
    expectedProfit: expectedProfit.value,
    tags: [...(formModel.tags || [])],
    remark: formModel.remark,
    listingDate: formModel.listingDate
  }
  try {
    const resp = await updateInventory(currentItem.value.id, payload)
    currentItem.value = resp
    mapToForm(resp, formModel)
    drawerMode.value = 'detail'
    ElMessage.success('更新成功')
    fetchSummary()
    fetchList()
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '更新失败')
  } finally {
    saving.value = false
  }
}

const handleFill = async () => {
  if (!currentItem.value) return
  if (!fillForm.accountId || !fillForm.slotNo) {
    ElMessage.error('请选择账号和槽位')
    return
  }
  if (!slotOptions.value.find((s) => s.slotNo === fillForm.slotNo && s.status !== 'OCCUPIED')) {
    ElMessage.error('所选槽位不可用，请选择空槽位')
    return
  }
  saving.value = true
  try {
    const resp: FillInventoryResponse = await fillInventory(currentItem.value.id, {
      accountId: Number(fillForm.accountId),
      slotNo: Number(fillForm.slotNo)
    })
    if (resp.inventory) {
      currentItem.value = resp.inventory
      mapToForm(resp.inventory, formModel)
    }
    drawerMode.value = 'detail'
    ElMessage.success('补位成功，状态已更新')
    fetchSummary()
    fetchList()
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '补位失败')
  } finally {
    saving.value = false
  }
}

const handleDelete = (row: InventoryPoolItem) => {
  ElMessageBox.confirm(`确认删除「${row.petName}」吗？`, '提示', {
    type: 'warning'
  })
    .then(async () => {
      try {
        await deleteInventory(row.id)
        ElMessage.success('删除成功')
        fetchSummary()
        fetchList()
      } catch (err: any) {
        ElMessage.error(err?.msg || err?.message || '删除失败')
      }
    })
    .catch(() => {})
}

const handleCreate = async () => {
  if (!createFormRef.value) return
  try {
    await createFormRef.value.validate()
  } catch {
    ElMessage.error('请完善必填信息')
    return
  }
  saving.value = true
  const payload: InventoryPoolPayload = {
    accountId: createForm.accountId || undefined,
    customName: createForm.customName || undefined,
    petId: Number(createForm.petId),
    petName: createForm.petName,
    skillCount: Number(createForm.skillCount),
    specialSkills: [...(createForm.specialSkills || [])],
    isWild: !!createForm.isWild,
    aptitudeAttack: createForm.aptitudeAttack || 0,
    aptitudeDefense: createForm.aptitudeDefense || 0,
    aptitudeHp: createForm.aptitudeHp || 0,
    aptitudeMp: createForm.aptitudeMp || 0,
    aptitudeSpeed: createForm.aptitudeSpeed || 0,
    growth: createForm.growth || 0,
    costPrice: Number(createForm.costPrice),
    listingPrice: Number(createForm.listingPrice),
    expectedProfit: createExpectedProfit.value,
    tags: [...(createForm.tags || [])],
    remark: createForm.remark
  }
  try {
    await createInventory(payload)
    ElMessage.success('新增成功')
    createVisible.value = false
    resetCreateForm()
    fetchSummary()
    fetchList()
  } catch (err: any) {
    ElMessage.error(err?.msg || err?.message || '新增失败')
  } finally {
    saving.value = false
  }
}

const openCreate = () => {
  resetCreateForm()
  createVisible.value = true
}

const resetCreateForm = () => {
  Object.assign(createForm, createBaseForm())
  createFormRef.value?.clearValidate()
}

onMounted(() => {
  searchPets()
  loadSpecialSkills()
  loadAccountOptions()
  fetchSummary()
  fetchList()
})
</script>

<style scoped>
.inventory-pool-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.title {
  font-size: 20px;
  font-weight: 700;
}
.subtitle {
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}
.header-actions {
  display: flex;
  gap: 8px;
}
.status-tabs {
  margin-top: 10px;
}
.summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.summary-card {
  border: 1px solid var(--el-border-color);
}
.summary-title {
  color: var(--el-text-color-secondary);
  margin-bottom: 6px;
}
.summary-value {
  font-size: 20px;
  font-weight: 700;
}
.summary-sub {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  margin-top: 4px;
}
.tip-bar {
  margin-top: 8px;
}
.filter-row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.filter-input {
  width: 200px;
}
.mini-input {
  width: 140px;
}
.long-input {
  min-width: 240px;
}
.advanced-filters {
  margin-top: 8px;
  padding: 10px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
}
.advanced-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
}
.range-input {
  display: flex;
  align-items: center;
  gap: 6px;
}
.range-sep {
  color: var(--el-text-color-secondary);
}
.table-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.table-title {
  font-weight: 600;
}
.table-sub {
  margin-left: 8px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.table-footer {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}
.pet-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.pet-name {
  font-weight: 600;
}
.pet-meta {
  display: flex;
  gap: 6px;
  align-items: center;
}
.skill-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.account-cell {
  display: flex;
  flex-direction: column;
}
.account-region {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.price-cell {
  display: grid;
  grid-template-columns: repeat(3, max-content);
  gap: 6px 10px;
}
.profit {
  font-weight: 600;
}
.profit-pos {
  color: #16a34a;
}
.profit-neg {
  color: #ef4444;
}
.action-tags {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
}
.muted {
  color: var(--el-text-color-secondary);
}
.drawer {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: auto;
  padding-right: 4px;
}
.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--el-border-color);
}
.drawer-title {
  font-size: 18px;
  font-weight: 700;
}
.drawer-sub {
  color: var(--el-text-color-secondary);
  margin-top: 2px;
}
.drawer-meta {
  display: flex;
  gap: 10px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  margin: 10px 0;
}
.form-block {
  margin-top: 6px;
}
.form-grid {
  display: grid;
  gap: 12px 14px;
}
.form-grid.two {
  grid-template-columns: repeat(2, minmax(240px, 1fr));
}
.form-grid.three {
  grid-template-columns: repeat(3, minmax(160px, 1fr));
}
.form-row {
  margin-bottom: 16px;
}
.full-width {
  width: 100%;
}
.create-form :deep(.el-input-number) {
  width: 100%;
}
.create-form :deep(.el-select),
.create-form :deep(.el-input) {
  width: 100%;
}
.attr-grid :deep(.el-input-number) {
  width: 100%;
}
.price-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  align-items: center;
}
.price-item {
  display: flex;
  align-items: center;
  gap: 6px;
}
.price-label {
  color: var(--el-text-color-secondary);
  min-width: 50px;
}
.fill-panel {
  margin-top: 12px;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 10px;
  background: var(--el-fill-color-light);
}
.fill-form {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 6px;
}
.slot-radio {
  display: flex;
  gap: 8px;
}
.slot-radio :deep(.el-radio-button__inner) {
  min-width: 108px;
}
.slot-radio :deep(.el-radio-button.occupied .el-radio-button__inner) {
  color: #9ca3af;
  background: #f9fafb;
  border-color: #e5e7eb;
}
.occupied-text {
  color: #ef4444;
}
.empty-text {
  color: #22c55e;
}
.form-tip {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 8px 0;
}
@media (max-width: 960px) {
  .form-grid.two {
    grid-template-columns: 1fr;
  }
  .form-grid.three {
    grid-template-columns: repeat(2, minmax(160px, 1fr));
  }
}
</style>
