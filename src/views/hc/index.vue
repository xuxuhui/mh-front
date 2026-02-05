<template>
  <div class="hc-page">
    <ContentWrap>
      <div class="hc-range-bar">
        <div class="hc-range-info">
          <div class="hc-range-title">收益统计（全账号）</div>
          <div class="hc-range-sub">
            <span>区间：</span>
            <el-date-picker
              v-model="cardRangePicker"
              type="daterange"
              unlink-panels
              size="small"
              range-separator=" - "
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              @change="handleCardRangeChange"
            />
          </div>
          <div class="hc-range-meta">
            成本 ¥{{ formatCurrency(rangeSummary.totalCost) }} · 产出 ¥{{ formatCurrency(rangeSummary.totalValue) }} · 记录
            {{ rangeSummary.recordCount }}
          </div>
        </div>
        <div class="hc-range-right">
          <div :class="['hc-range-profit', rangeSummary.totalProfit >= 0 ? 'positive' : 'negative']">
            ¥ {{ formatCurrency(rangeSummary.totalProfit) }}
          </div>
          <el-button size="small" plain type="primary" @click="openDailyDialog">收益明细</el-button>
        </div>
      </div>
    </ContentWrap>

    <ContentWrap>
      <div class="hc-summary">
        <div class="hc-summary__title">
          {{ isToday ? '今日盈亏（全账号）' : `盈亏（全账号） - ${formatDateLabel(selectedDate)}` }}
        </div>
        <div class="hc-summary__numbers">
          <div :class="['hc-profit', summary.totalProfit >= 0 ? 'positive' : 'negative']">
            ¥ {{ summary.totalProfit.toLocaleString() }}
          </div>
          <div class="hc-summary__meta">
            成本 ¥{{ summary.totalCost.toLocaleString() }} · 产出 ¥{{ summary.totalValue.toLocaleString() }} · 记录数
            {{ summary.recordCount }}
          </div>
        </div>
      </div>
    </ContentWrap>

    <ContentWrap>
      <div class="hc-flex-between">
        <el-tabs v-model="accountTab" type="card" class="hc-tabs">
          <el-tab-pane v-for="account in accounts" :key="account.accountId" :label="account.name" :name="`${account.accountId}`" />
        </el-tabs>
        <el-button type="primary" plain @click="addAccountVisible = true">
          <Icon icon="ep:plus" class="mr-5px" /> 新增账号
        </el-button>
      </div>
    </ContentWrap>

    <ContentWrap>
      <div class="hc-section-header hc-combo-header">
        <div class="hc-section-title">常用组合</div>
        <div v-if="hasComboGroups" class="hc-combo-tabs">
          <el-button-group>
            <el-button
              v-for="tab in comboGroupTabs"
              :key="tab.value"
              :type="selectedComboGroupTab === tab.value ? 'primary' : 'default'"
              size="small"
              @click="selectedComboGroupTab = tab.value"
            >
              {{ tab.label }}
            </el-button>
          </el-button-group>
        </div>
      </div>
      <el-scrollbar height="200px" view-class="hc-combo-scroll">
        <div class="hc-combo-list">
          <el-card v-for="combo in filteredCombos" :key="combo.comboId" shadow="hover" class="hc-combo-card">
            <div class="hc-combo-card__head">
              <el-tag type="primary" size="small">组合{{ combo.sort }}</el-tag>
              <el-dropdown trigger="click">
                <span class="el-dropdown-link">
                  <el-button text size="small" :icon="MoreFilled" />
                </span>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="openEditCombo(combo)">编辑</el-dropdown-item>
                    <el-dropdown-item divided @click="handleDeleteCombo(combo.comboId)">删除</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
            <div class="hc-combo-card__body">
              <div class="hc-combo-name">{{ combo.name }}</div>
              <p class="hc-muted">主：{{ combo.mainPetName }} {{ combo.mainSkillCount }}技</p>
              <p class="hc-muted">副：{{ combo.subPetName }} {{ combo.subSkillCount }}技</p>
              <p class="hc-muted">成本：¥{{ combo.cost }}</p>
              <el-button size="small" plain class="w-full mt-10px" @click="handleCopyCombo(combo)">
                复制
              </el-button>
            </div>
          </el-card>
          <div v-if="!filteredCombos.length" class="hc-empty-tip">暂无常用组合</div>
        </div>
      </el-scrollbar>
    </ContentWrap>

    <ContentWrap>
      <div class="hc-section-header">
        <div class="hc-section-title">
          当前账号总盈亏（{{ isToday ? '今日' : formatDateLabel(selectedDate) }}） - {{ currentAccountName }}
        </div>
      <div class="hc-stat-line">
        <span>成本：¥{{ accountSummary.cost.toLocaleString() }}</span>
        <span>产出：¥{{ accountSummary.value.toLocaleString() }}</span>
        <span :class="accountSummary.profit >= 0 ? 'text-green' : 'text-red'">
          {{ accountSummary.profit >= 0 ? '+' : '' }}¥{{ accountSummary.profit.toLocaleString() }}
        </span>
        <span>{{ accountSummary.recordCount }}条</span>
      </div>
    </div>
    <div class="hc-chip-wrap" v-if="records.length">
        <div v-for="record in records" :key="record.recordId" class="hc-chip">
          <div class="hc-chip__badge" :class="resultBadgeColor(record.resultType)">
            {{ resultTypeLabel(record.resultType) }}
          </div>
          <div class="hc-chip__ratio" :class="chipRatioClass(record)">
            {{ record.resultSkillCount }}/{{ record.totalSkillCount }}
          </div>
          <div class="hc-chip-meta">
            <span v-if="record.isWild" class="hc-chip-wild">(野)</span>
            <div class="hc-chip-lock" v-if="record.resultSkillCount >= 6">锁</div>
          </div>
        </div>
      </div>
      <div v-else class="hc-empty-tip">暂无记录</div>
    </ContentWrap>

    <ContentWrap v-if="currentAccountId && isPredictAllowed">
      <div class="hc-section-header">
        <div class="hc-section-title">练妖预测</div>
        <div class="hc-predict-toolbar">
          <span class="hc-muted">未来 N 组</span>
          <el-input-number
            v-model="predictN"
            size="small"
            :min="1"
            :max="30"
            controls-position="right"
            :disabled="predictLoading"
          />
          <el-button text size="small" :loading="predictLoading" @click="fetchPredict">
            <Icon icon="ep:refresh" class="mr-4px" />
            刷新
          </el-button>
        </div>
      </div>
      <div class="hc-predict-card">
        <div v-if="predictError" class="hc-predict-alert">
          <span>获取预测失败</span>
          <el-button text type="primary" size="small" @click="fetchPredict">重试</el-button>
        </div>
        <el-skeleton v-if="predictInitialLoading" animated :rows="3" class="hc-predict-skeleton" />
        <div v-else class="hc-predict-body">
          <div class="hc-predict-grid">
            <div class="hc-predict-block">
              <div class="hc-predict-block__title">下一组</div>
              <div class="hc-predict-metrics">
                <div class="hc-predict-metric">
                  <div class="hc-predict-value">{{ formatProbability(predictDisplay.next1.pMain) }}</div>
                  <div class="hc-predict-label">下一组出主概率</div>
                </div>
                <div class="hc-predict-metric">
                  <div class="hc-predict-value">{{ formatProbability(predictDisplay.next1.pSub) }}</div>
                  <div class="hc-predict-label">下一组出副概率</div>
                </div>
                <div class="hc-predict-metric is-boom">
                  <div class="hc-predict-value">{{ formatProbability(predictDisplay.next1.pBoom) }}</div>
                  <div class="hc-predict-label">下一组爆点概率</div>
                </div>
                <div class="hc-predict-metric is-wild">
                  <div class="hc-predict-value">{{ formatProbability(predictDisplay.next1.pWild) }}</div>
                  <div class="hc-predict-label">野生概率（价值 0）</div>
                </div>
                <div class="hc-predict-metric is-other">
                  <div class="hc-predict-value">{{ formatProbability(predictDisplay.next1.pOther) }}</div>
                  <div class="hc-predict-label">出其他概率（价值 0）</div>
                </div>
              </div>
            </div>
            <div class="hc-predict-block">
              <div class="hc-predict-block__title">未来 {{ predictDisplay.nextN.n }} 组</div>
              <div class="hc-predict-metrics">
                <div class="hc-predict-metric">
                  <div class="hc-predict-value">{{ formatProbability(predictDisplay.nextN.pAtLeast1Main) }}</div>
                  <div class="hc-predict-label">N 组内至少一次出主概率</div>
                </div>
                <div class="hc-predict-metric">
                  <div class="hc-predict-value">{{ formatProbability(predictDisplay.nextN.pAtLeast1Boom) }}</div>
                  <div class="hc-predict-label">N 组内至少一次爆点概率</div>
                </div>
              </div>
            </div>
          </div>
          <div class="hc-predict-advice">
            <div class="hc-predict-advice__label">建议</div>
            <div class="hc-predict-advice__value">{{ predictDisplay.advice || '暂无建议' }}</div>
            <div class="hc-predict-advice__hint">
              规则：野生/其他≥20% 直接不冲刺；否则 爆点≥60% 冲刺，爆点≥35% 小冲刺，其他不冲刺。
            </div>
          </div>
          <div class="hc-predict-metric" v-if="predictDisplay.metric.recordCount !== undefined">
            <div class="hc-predict-metric__head">
              <div class="hc-predict-block__title">今日预测表现</div>
              <div class="hc-predict-metric__meta">
                样本 {{ predictDisplay.metric.recordCount }}
                <span v-if="predictDisplay.metric.recordCount > 0 && predictDisplay.metric.recordCount < METRIC_SAMPLE_LOW_THRESHOLD" class="hc-predict-metric__warn">
                  样本少，误差不稳定
                </span>
              </div>
            </div>
            <div class="hc-predict-metric__grid">
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">MAE 主</div>
                <div class="hc-predict-metric__value">{{ formatMetric(predictDisplay.metric.maeMain) }}</div>
              </div>
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">MAE 爆点</div>
                <div class="hc-predict-metric__value">{{ formatMetric(predictDisplay.metric.maeBoom) }}</div>
              </div>
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">MAE 其他</div>
                <div class="hc-predict-metric__value">{{ formatMetric(predictDisplay.metric.maeOther) }}</div>
              </div>
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">MAE 野生</div>
                <div class="hc-predict-metric__value">{{ formatMetric(predictDisplay.metric.maeWild) }}</div>
              </div>
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">命中 主</div>
                <div class="hc-predict-metric__value">{{ formatProbability(predictDisplay.metric.hitRateMain) }}</div>
              </div>
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">命中 爆点</div>
                <div class="hc-predict-metric__value">{{ formatProbability(predictDisplay.metric.hitRateBoom) }}</div>
              </div>
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">均值 主</div>
                <div class="hc-predict-metric__value">{{ formatMetric(predictDisplay.metric.avgPMain, true) }}</div>
              </div>
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">均值 爆点</div>
                <div class="hc-predict-metric__value">{{ formatMetric(predictDisplay.metric.avgPBoom, true) }}</div>
              </div>
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">均值 其他</div>
                <div class="hc-predict-metric__value">{{ formatMetric(predictDisplay.metric.avgPOther, true) }}</div>
              </div>
              <div class="hc-predict-metric__item">
                <div class="hc-predict-metric__label">均值 野生</div>
                <div class="hc-predict-metric__value">{{ formatMetric(predictDisplay.metric.avgPWild, true) }}</div>
              </div>
            </div>
          </div>
          <div v-if="predictStatusText" class="hc-predict-tip">{{ predictStatusText }}</div>
        </div>
      </div>
    </ContentWrap>

    <ContentWrap v-if="isToday">
      <div class="hc-section-header">
        <div class="hc-section-title">批量录入（待提交）</div>
        <div class="hc-draft-toolbar">
          <el-button size="small" plain :disabled="!draftItems.length" @click="collapseAllDrafts">
            一键折叠
          </el-button>
          <el-button size="small" plain :disabled="!draftItems.length" @click="expandAllDrafts">
            一键展开
          </el-button>
          <el-button plain type="primary" @click="handleAddDraft">
            <Icon icon="ep:plus" class="mr-5px" /> 新增
          </el-button>
        </div>
      </div>
      <div v-if="draftItems.length === 0" class="hc-empty-tip">
        暂无待提交草稿，点击新增或从常用组合中复制
      </div>
      <div v-else class="hc-draft-grid">
        <el-card v-for="(draft, idx) in draftItems" :key="draft.draftId" shadow="never" class="hc-draft-card">
          <div class="hc-draft-head">
            <div class="hc-draft-tags">
              <el-tag size="small" type="info">#{{ idx + 1 }}</el-tag>
              <el-tag v-if="draft.comboSort" size="small" type="primary">组合{{ draft.comboSort }}</el-tag>
            </div>
            <div class="hc-draft-actions">
              <el-button
                text
                type="primary"
                size="small"
                :loading="singleSubmittingId === draft.draftId"
                @click="handleSubmitSingle(draft)"
              >
                <Icon icon="ep:check" class="mr-5px" /> 保存记录
              </el-button>
              <el-button text size="small" class="hc-swap-action" @click="handleSwapPets(draft.draftId)">⇄</el-button>
              <el-button text size="small" @click="openSaveCombo(draft)">
                <Icon icon="ep:collection" class="mr-5px" /> 存为组合
              </el-button>
              <el-button text type="danger" size="small" :icon="Delete" @click="handleRemoveDraft(draft.draftId)" />
            </div>
          </div>

          <div class="hc-draft-body">
            <div v-show="!isDraftCollapsed(draft.draftId)" class="hc-row-grid hc-row-six">
              <div class="hc-field">
                <span>主宠</span>
                <el-select v-model="draft.mainPetId" filterable @change="(val) => handlePetChange(draft.draftId, 'main', Number(val))">
                  <el-option v-for="pet in pets" :key="pet.petId" :label="pet.name" :value="pet.petId" />
                </el-select>
              </div>
              <div class="hc-field">
                <span>主宠技能</span>
                <el-input-number v-model="draft.mainSkillCount" :min="0" :max="20" @change="(val) => handleUpdateDraft(draft.draftId, { mainSkillCount: Number(val) })" />
              </div>
              <div class="hc-field">
                <span>主宠垫数</span>
                <el-input-number
                  v-model="draft.mainPadRequiredCount"
                  :min="0"
                  :max="20"
                  @change="(val) => handleUpdateDraft(draft.draftId, { mainPadRequiredCount: Number(val) })"
                />
              </div>
              <div class="hc-field">
                <span>副宠</span>
                <el-select v-model="draft.subPetId" filterable @change="(val) => handlePetChange(draft.draftId, 'sub', Number(val))">
                  <el-option v-for="pet in pets" :key="pet.petId" :label="pet.name" :value="pet.petId" />
                </el-select>
              </div>
              <div class="hc-field">
                <span>副宠技能</span>
                <el-input-number v-model="draft.subSkillCount" :min="0" :max="20" @change="(val) => handleUpdateDraft(draft.draftId, { subSkillCount: Number(val) })" />
              </div>
              <div class="hc-field">
                <span>副宠垫数</span>
                <el-input-number
                  v-model="draft.subPadRequiredCount"
                  :min="0"
                  :max="20"
                  @change="(val) => handleUpdateDraft(draft.draftId, { subPadRequiredCount: Number(val) })"
                />
              </div>
            </div>

            <div class="hc-row-grid hc-row-five hc-row-divider">
              <div class="hc-field">
                <span>结果类型</span>
                <el-radio-group v-model="draft.resultType" size="small" @change="(val) => handleResultTypeChange(draft.draftId, val)">
                  <el-radio-button label="MAIN">主</el-radio-button>
                  <el-radio-button label="SUB">副</el-radio-button>
                  <el-radio-button label="OTHER">其他</el-radio-button>
                </el-radio-group>
              </div>
              <div class="hc-field">
                <span>野生</span>
                <el-switch v-model="draft.isWild" />
              </div>
              <div class="hc-field">
                <span>产物技能数</span>
                <el-input-number v-model="draft.resultSkillCount" :min="0" :max="20" class="hc-input-wide" />
              </div>
              <div class="hc-field">
                <span>成本 ¥</span>
                <el-input-number v-model="draft.cost" :min="0" :step="100" class="hc-input-wide" />
              </div>
              <div class="hc-field">
                <span>产出 ¥</span>
                <el-input-number v-model="draft.value" :min="0" :step="100" class="hc-input-wide" />
              </div>
            </div>
          </div>

        </el-card>
      </div>
      <div v-if="draftItems.length" class="hc-submit-actions">
        <el-button plain size="large" :loading="submitting" @click="handleBatchSubmit(true)">
          批量提交并重复使用组合 ({{ draftItems.length }} 条)
        </el-button>
        <el-button type="primary" size="large" :loading="submitting" @click="handleBatchSubmit(false)">
          批量提交 ({{ draftItems.length }} 条)
        </el-button>
      </div>
    </ContentWrap>

    <ContentWrap>
      <div class="hc-section-header">
        <div class="hc-section-title">
          {{ isToday ? '当日记录' : `历史记录（${formatDateLabel(selectedDate)}）` }}
        </div>
        <div class="hc-date-filter">
          <el-date-picker v-model="selectedDate" type="date" placeholder="选择日期" />
          <el-button v-if="!isToday" size="small" @click="selectedDate = new Date()">返回今日</el-button>
        </div>
      </div>
      <el-skeleton v-if="recordsLoading" animated :rows="4" />
      <div v-else>
        <div class="hc-record-grid">
          <el-card v-for="record in records" :key="record.recordId" class="hc-record-card" shadow="hover">
            <div class="hc-record-head">
              <div class="hc-record-tags">
                <el-tag :type="resultTag(record.resultType)" size="small">
                  {{ record.resultType === 'OTHER' ? record.otherName || '其他' : resultTypeLabel(record.resultType) }}
                </el-tag>
                <el-tag v-if="record.isWild" type="warning" size="small">野生</el-tag>
              </div>
              <el-button text size="small" :icon="Edit" @click="openEditRecord(record)" />
            </div>
            <div class="hc-record-ratio">
              <el-tag :type="tagColor(record.tag)" class="hc-ratio-tag">
                {{ record.resultSkillCount }} / {{ record.totalSkillCount }}
              </el-tag>
            </div>
            <div class="hc-record-profit" :class="record.profit >= 0 ? 'text-green' : 'text-red'">
              {{ record.profit >= 0 ? '+' : '' }}¥{{ record.profit.toLocaleString() }}
            </div>
            <div class="hc-muted small">
              成本 ¥{{ record.cost }} · 产出 ¥{{ record.value }}
            </div>
          </el-card>
        </div>
        <div v-if="!records.length" class="hc-empty-tip">暂无记录</div>
      </div>
    </ContentWrap>

    <el-dialog v-model="dailyDialogVisible" title="收益明细（日）" width="780px">
      <div class="hc-dialog-line">
        <span>区间：</span>
        <el-date-picker
          v-model="dailyRangePicker"
          type="daterange"
          unlink-panels
          size="small"
          range-separator=" - "
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          @change="handleDailyRangeChange"
        />
      </div>
      <el-table :data="dailyProfits" v-loading="dailyLoading" border size="small">
        <el-table-column prop="date" label="日期" width="120">
          <template #default="{ row }">
            {{ formatDateLabel(row.date) }}
          </template>
        </el-table-column>
        <el-table-column prop="totalProfit" label="收益 ¥" width="140">
          <template #default="{ row }">
            <span :class="row.totalProfit >= 0 ? 'text-green' : 'text-red'">{{ formatCurrency(row.totalProfit) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="totalCost" label="成本 ¥" width="140">
          <template #default="{ row }">
            {{ formatCurrency(row.totalCost) }}
          </template>
        </el-table-column>
        <el-table-column prop="totalValue" label="产出 ¥" width="140">
          <template #default="{ row }">
            {{ formatCurrency(row.totalValue) }}
          </template>
        </el-table-column>
        <el-table-column prop="recordCount" label="记录数" width="100" />
      </el-table>
    </el-dialog>

    <!-- 新增账号 -->
    <el-dialog v-model="addAccountVisible" title="新增游戏账号" width="400px">
      <el-input v-model="newAccountName" placeholder="请输入账号名称" @keyup.enter="handleCreateAccount" />
      <template #footer>
        <el-button @click="addAccountVisible = false">取消</el-button>
        <el-button type="primary" :loading="creatingAccount" @click="handleCreateAccount">确定</el-button>
      </template>
    </el-dialog>

    <!-- 组合复制 -->
    <el-dialog v-model="copyDialogVisible" title="批量复制组合" width="400px">
      <div class="hc-dialog-line">组合：{{ copyCombo?.name }}</div>
      <el-input-number v-model="copyCount" :min="1" :max="200" />
      <template #footer>
        <el-button @click="copyDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirmCopy">确定复制 {{ copyCount }} 组</el-button>
      </template>
    </el-dialog>

    <!-- 组合编辑 -->
    <el-dialog v-model="editComboVisible" title="编辑组合" width="480px">
      <el-form label-width="80px" :model="editComboForm">
        <el-form-item label="名称">
          <el-input v-model="editComboForm.name" />
        </el-form-item>
        <el-form-item label="主宠">
          <el-select v-model="editComboForm.mainPetId" filterable>
            <el-option v-for="pet in pets" :key="pet.petId" :label="pet.name" :value="pet.petId" />
          </el-select>
        </el-form-item>
        <el-form-item label="主宠技能">
          <el-input-number v-model="editComboForm.mainSkillCount" :min="0" :max="20" />
        </el-form-item>
        <el-form-item label="主宠垫书">
          <el-input-number v-model="editComboForm.mainPadCount" :min="0" />
        </el-form-item>
        <el-form-item label="副宠">
          <el-select v-model="editComboForm.subPetId" filterable>
            <el-option v-for="pet in pets" :key="pet.petId" :label="pet.name" :value="pet.petId" />
          </el-select>
        </el-form-item>
        <el-form-item label="副宠技能">
          <el-input-number v-model="editComboForm.subSkillCount" :min="0" :max="20" />
        </el-form-item>
        <el-form-item label="副宠垫书">
          <el-input-number v-model="editComboForm.subPadCount" :min="0" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="editComboForm.groupId" clearable placeholder="未分类">
            <el-option label="未分类" :value="0" />
            <el-option v-for="group in comboGroups" :key="group.id" :label="group.name" :value="group.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="成本">
          <el-input-number v-model="editComboForm.cost" :min="0" :step="100" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editComboVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirmEditCombo">保存</el-button>
      </template>
    </el-dialog>

    <!-- 存为组合 -->
    <el-dialog v-model="saveComboVisible" title="保存为常用组合" width="420px">
      <el-form label-width="80px">
        <el-form-item label="组合名称">
          <el-input v-model="saveComboName" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="saveComboGroupId" clearable placeholder="未分类">
            <el-option label="未分类" :value="0" />
            <el-option v-for="group in comboGroups" :key="group.id" :label="group.name" :value="group.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="预览" v-if="savingDraft">
          <div class="hc-muted">
            <div>主宠：{{ savingDraft.mainPetName }} {{ savingDraft.mainSkillCount }}技</div>
            <div>副宠：{{ savingDraft.subPetName }} {{ savingDraft.subSkillCount }}技</div>
            <div>成本：¥{{ savingDraft.cost }}</div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="saveComboVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingCombo" @click="handleConfirmSaveCombo">保存</el-button>
      </template>
    </el-dialog>

    <!-- 记录编辑 -->
    <el-dialog v-model="editRecordVisible" title="编辑记录" width="420px">
      <el-form label-width="80px">
        <el-form-item label="结果类型">
          <el-radio-group v-model="editRecordForm.resultType" size="small" @change="handleEditRecordTypeChange">
            <el-radio-button label="MAIN">主</el-radio-button>
            <el-radio-button label="SUB">副</el-radio-button>
            <el-radio-button label="OTHER">其他</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="其他名称" v-if="editRecordForm.resultType === 'OTHER'">
          <el-input v-model="editRecordForm.otherName" placeholder="请输入产物名称" />
        </el-form-item>
        <el-form-item label="野生" v-else>
          <el-switch v-model="editRecordForm.isWild" />
        </el-form-item>
        <el-form-item label="产物技能数">
          <el-input-number v-model="editRecordForm.resultSkillCount" :min="0" :max="20" />
        </el-form-item>
        <el-form-item label="产出">
          <el-input-number v-model="editRecordForm.value" :min="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editRecordVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveEditRecord">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { Delete, Edit, MoreFilled } from '@element-plus/icons-vue'
import { useMessage } from '@/hooks/web/useMessage'
import { useUserStore } from '@/store/modules/user'
import {
  createAccount,
  createCombo,
  deleteCombo,
  getAccountRecords,
  getAccountRecordsSummary,
  getAccounts,
  getCombos,
  getPets,
  getRecordsSummary,
  updateCombo,
  updateRecord,
  batchSubmitRecords,
  getAccountPredict,
  getComboGroups,
  createRecord,
  type Account,
  type AccountSummary,
  type Combo,
  type ComboGroup,
  type Pet,
  type RangeProfitSummary,
  type DailyProfit,
  type RecordItem,
  type Summary,
  getRangeProfitSummary,
  getDailyProfits,
  type PredictResponse
} from '@/api/hc'

defineOptions({ name: 'HcWealth' })

const message = useMessage()
const userStore = useUserStore()

const skillCountOrder = [3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 12, 13, 14, 15, 16, 17, 18, 19, 20]

interface DraftItem {
  draftId: string
  comboId?: number
  comboSort?: number
  mainPetId?: number
  mainPetName: string
  mainSkillCount: number
  mainPadRequiredCount: number
  subPetId?: number
  subPetName: string
  subSkillCount: number
  subPadRequiredCount: number
  cost: number
  resultType: 'MAIN' | 'SUB' | 'OTHER'
  otherName?: string
  resultSkillCount: number
  isWild: boolean
  value: number
}

const accounts = ref<Account[]>([])
const combos = ref<Combo[]>([])
const loadedComboGroupId = ref<string | number>('all')
const comboGroups = ref<ComboGroup[]>([])
const pets = ref<Pet[]>([])
const records = ref<RecordItem[]>([])
const draftItems = ref<DraftItem[]>([])
const collapsedDraftIds = ref<string[]>([])

const summary = ref<Summary>({
  date: dayjs().format('YYYY-MM-DD'),
  totalProfit: 0,
  totalCost: 0,
  totalValue: 0,
  recordCount: 0
})
const accountSummary = ref<AccountSummary>({
  accountId: 0,
  date: dayjs().format('YYYY-MM-DD'),
  profit: 0,
  cost: 0,
  value: 0,
  recordCount: 0
})
const rangeStart = ref<Date>(dayjs().startOf('month').toDate())
const rangeEnd = ref<Date>(dayjs().endOf('month').toDate())
const rangeSummary = ref<RangeProfitSummary>({
  startDate: '',
  endDate: '',
  totalProfit: 0,
  totalCost: 0,
  totalValue: 0,
  recordCount: 0
})
const cardRangePicker = ref<[Date, Date]>([rangeStart.value, rangeEnd.value])
const dailyRangeStart = ref<Date>(dayjs().startOf('month').toDate())
const dailyRangeEnd = ref<Date>(dayjs().endOf('month').toDate())
const dailyRangePicker = ref<[Date, Date]>([dailyRangeStart.value, dailyRangeEnd.value])
const currentAccountId = ref<number | null>(null)
const selectedDate = ref<Date | null>(new Date())
const nextComboSort = ref(1)
const predictN = ref(4)
const predictData = ref<PredictResponse | null>(null)
const predictLoading = ref(false)
const predictError = ref<Error | null>(null)
let predictTimer: ReturnType<typeof setTimeout> | null = null
const singleSubmittingId = ref<string | null>(null)

const addAccountVisible = ref(false)
const newAccountName = ref('')
const creatingAccount = ref(false)

const copyDialogVisible = ref(false)
const copyCombo = ref<Combo | null>(null)
const copyCount = ref(1)

const editComboVisible = ref(false)
const editingCombo = ref<Combo | null>(null)
const editComboForm = reactive({
  sort: 1,
  name: '',
  mainPetId: 0,
  mainSkillCount: 0,
  mainPadCount: 0,
  subPetId: 0,
  subSkillCount: 0,
  subPadCount: 0,
  cost: 0,
  groupId: null as number | null
})

const saveComboVisible = ref(false)
const savingDraft = ref<DraftItem | null>(null)
const saveComboName = ref('')
const saveComboGroupId = ref<number | null>(null)
const savingCombo = ref(false)

const editRecordVisible = ref(false)
const editingRecord = ref<RecordItem | null>(null)
const editRecordForm = reactive({
  resultType: 'MAIN' as RecordItem['resultType'],
  otherName: '',
  resultSkillCount: 0,
  isWild: false,
  value: 0
})

const recordsLoading = ref(false)
const submitting = ref(false)
const dailyDialogVisible = ref(false)
const dailyProfits = ref<DailyProfit[]>([])
const dailyLoading = ref(false)

const accountTab = computed({
  get: () => (currentAccountId.value ? `${currentAccountId.value}` : ''),
  set: (val: string) => {
    currentAccountId.value = Number(val)
  }
})

const isToday = computed(() => !selectedDate.value || dayjs(selectedDate.value).isSame(dayjs(), 'day'))

const currentAccountName = computed(() => accounts.value.find((item) => item.accountId === currentAccountId.value)?.name || '')

const hasComboGroups = computed(() => comboGroups.value.length > 0)
const selectedComboGroupTab = ref<string | number>('all')
const comboGroupTabs = computed(() => {
  const tabs: { label: string; value: string | number }[] = [{ label: '全部', value: 'all' }]
  tabs.push({ label: '未分类', value: 0 })
  comboGroups.value.forEach((group) => {
    tabs.push({ label: group.name, value: group.id })
  })
  return tabs
})

const filteredCombos = computed(() => {
  if (!hasComboGroups.value) return combos.value
  if (loadedComboGroupId.value === selectedComboGroupTab.value) return combos.value
  if (selectedComboGroupTab.value === 'all') return combos.value
  if (selectedComboGroupTab.value === 0) {
    return combos.value.filter((item) => !item.groupId || item.groupId === 0)
  }
  return combos.value.filter((item) => item.groupId === selectedComboGroupTab.value)
})

const formatDateLabel = (date: Date | string | null) => {
  if (!date) return ''
  return dayjs(date).format('YYYY年MM月DD日')
}

const formatDateParam = (date: Date | null) => dayjs(date || new Date()).format('YYYY-MM-DD')
const formatCurrency = (val: number) => Number(val || 0).toLocaleString()
const formatProbability = (val?: number | null) => {
  if (val === null || val === undefined) return '--'
  const percent = Math.round(val * 1000) / 10
  return `${percent.toFixed(1)}% (${val.toFixed(3)})`
}
const formatMetric = (val?: number | null, showProb = false) => {
  if (val === null || val === undefined) return '--'
  if (showProb) return formatProbability(val)
  return val.toFixed(3)
}

const isPredictAllowed = computed(() => {
  const nickname = (userStore.user?.nickname || '').toLowerCase()
  const rawUser = userStore.user as any
  const username = (rawUser?.username || rawUser?.userName || '').toLowerCase()
  return nickname === 'damon' || username === 'damon'
})

const PREDICT_SAMPLE_LOW_THRESHOLD = 20
const METRIC_SAMPLE_LOW_THRESHOLD = 10

const predictDisplay = computed(() => {
  const next1 = predictData.value?.next1 || {}
  const nextN = predictData.value?.nextN || {}
  const metric = predictData.value?.metric || {}
  return {
    next1: {
      pMain: next1.pMain ?? 0.5,
      pSub: next1.pSub ?? 0.5,
      pBoom: next1.pBoom ?? 0.5,
      pOther: next1.pOther ?? 0,
      pWild: next1.pWild ?? 0
    },
    nextN: {
      n: nextN.n ?? predictN.value,
      pAtLeast1Main: nextN.pAtLeast1Main ?? 0.5,
      pAtLeast1Boom: nextN.pAtLeast1Boom ?? 0.5
    },
    advice: predictData.value?.advice || '',
    metric: {
      recordCount: metric.recordCount ?? 0,
      maeMain: metric.maeMain ?? null,
      maeBoom: metric.maeBoom ?? null,
      maeOther: metric.maeOther ?? null,
      maeWild: metric.maeWild ?? null,
      hitRateMain: metric.hitRateMain ?? null,
      hitRateBoom: metric.hitRateBoom ?? null,
      avgPMain: metric.avgPMain ?? null,
      avgPBoom: metric.avgPBoom ?? null,
      avgPOther: metric.avgPOther ?? null,
      avgPWild: metric.avgPWild ?? null
    }
  }
})

const predictInitialLoading = computed(() => predictLoading.value && !predictData.value)

const predictStatusText = computed(() => {
  if (!predictData.value) return ''
  if (predictData.value.meta?.sampleSize === 0) return '暂无记录，使用默认概率'
  if (!predictData.value.meta) return '暂无记录或样本不足，使用默认/平滑概率（仅供参考）'
  const sampleSize = predictData.value.meta?.sampleSize
  if (typeof sampleSize === 'number' && sampleSize > 0 && sampleSize < PREDICT_SAMPLE_LOW_THRESHOLD) {
    return '样本少，预测波动大'
  }
  const nVal = predictData.value.nextN?.n ?? predictN.value
  return `基于该账号最近记录计算（N=${nVal}）`
})

const resultBadgeColor = (type: RecordItem['resultType']) => {
  if (type === 'MAIN') return 'badge-main'
  if (type === 'SUB') return 'badge-sub'
  return 'badge-other'
}
const resultTypeLabel = (type: RecordItem['resultType']) => {
  if (type === 'MAIN') return '主'
  if (type === 'SUB') return '副'
  return '其他'
}
const tagColor = (tag: RecordItem['tag']) => {
  if (tag === 'BOOM_WILD') return 'danger'
  if (tag === 'BOOM') return 'warning'
  if (tag === 'TRASH') return 'info'
  return 'success'
}
const chipRatioClass = (record: RecordItem) => {
  if (record.tag === 'BOOM' || record.tag === 'BOOM_WILD') return 'boom'
  if (record.tag === 'TRASH') return 'trash'
  return 'normal'
}
const resultTag = (type: RecordItem['resultType']) => {
  if (type === 'MAIN') return 'success'
  if (type === 'SUB') return 'info'
  return 'warning'
}

const loadSummary = async () => {
  summary.value = await getRecordsSummary(formatDateParam(selectedDate.value))
}

const loadAccountSummary = async () => {
  if (!currentAccountId.value) return
  accountSummary.value = await getAccountRecordsSummary(currentAccountId.value, formatDateParam(selectedDate.value))
}

const loadRangeSummary = async () => {
  try {
    rangeSummary.value = await getRangeProfitSummary(formatDateParam(rangeStart.value), formatDateParam(rangeEnd.value))
  } catch (err) {
    message.error('收益统计加载失败')
    throw err
  }
}

const loadDailyProfits = async () => {
  dailyLoading.value = true
  try {
    dailyProfits.value = await getDailyProfits({
      startDate: formatDateParam(dailyRangeStart.value),
      endDate: formatDateParam(dailyRangeEnd.value)
    })
  } finally {
    dailyLoading.value = false
  }
}

const openDailyDialog = async () => {
  dailyDialogVisible.value = true
  await loadDailyProfits()
}

const handleCardRangeChange = async (val: [Date, Date] | null) => {
  if (!val || val.length !== 2) return
  rangeStart.value = val[0]
  rangeEnd.value = val[1]
  cardRangePicker.value = val
  await loadRangeSummary()
}

const handleDailyRangeChange = async (val: [Date, Date] | null) => {
  if (!val || val.length !== 2) return
  dailyRangeStart.value = val[0]
  dailyRangeEnd.value = val[1]
  dailyRangePicker.value = val
  await loadDailyProfits()
}

const loadRecords = async () => {
  if (!currentAccountId.value) {
    records.value = []
    return
  }
  recordsLoading.value = true
  try {
    const resp = await getAccountRecords(currentAccountId.value, {
      date: formatDateParam(selectedDate.value),
      limit: 200,
      offset: 0
    })
    const list = (resp as any)?.items || (resp as any)?.list || []
    records.value = list.sort((a: any, b: any) => {
      const sortA = a.comboSort ?? 0
      const sortB = b.comboSort ?? 0
      if (sortA !== sortB) return sortA - sortB
      return (b.createdAt || 0) - (a.createdAt || 0)
    })
  } finally {
    recordsLoading.value = false
  }
}

const normalizePredict = (data: any): PredictResponse => {
  const next1 = data?.next1 || {}
  const nextN = data?.nextN || {}
  return {
    next1: {
      pMain: next1.pMain ?? next1.pmain ?? 0.5,
      pSub: next1.pSub ?? next1.psub ?? 0.5,
      pBoom: next1.pBoom ?? next1.pboom ?? 0.5,
      pOther: next1.pOther ?? next1.pother ?? 0,
      pWild: next1.pWild ?? next1.pwild ?? 0
    },
    nextN: {
      n: nextN.n ?? predictN.value,
      pAtLeast1Main: nextN.pAtLeast1Main ?? nextN.patLeast1Main ?? 0.5,
      pAtLeast1Boom: nextN.pAtLeast1Boom ?? nextN.patLeast1Boom ?? 0.5
    },
    advice: data?.advice || '',
    metric: data?.metric,
    meta: data?.meta
  }
}

const fetchPredict = async () => {
  if (!currentAccountId.value || !isPredictAllowed.value) return
  predictLoading.value = true
  predictError.value = null
  try {
    const resp = await getAccountPredict(currentAccountId.value, { n: predictN.value })
    predictData.value = normalizePredict(resp)
  } catch (err: any) {
    predictError.value = err as Error
  } finally {
    predictLoading.value = false
  }
}

const reloadByDate = async () => {
  await Promise.all([loadSummary(), loadAccountSummary(), loadRecords()])
}

const assignComboSort = () => {
  const val = nextComboSort.value
  nextComboSort.value += 1
  return val
}

const loadPets = async () => {
  const petResp = await getPets({ limit: 200, offset: 0, enabled: true })
  const list = Array.isArray(petResp) ? petResp : petResp?.items || []
  pets.value = list
}

const resolveComboGroupId = (tabValue: string | number) => {
  if (tabValue === 'all') return undefined
  const id = Number(tabValue)
  if (Number.isNaN(id)) return undefined
  return id
}

const loadCombos = async (tabValue?: string | number) => {
  const groupId = resolveComboGroupId(tabValue ?? selectedComboGroupTab.value)
  const params: { limit: number; offset: number; groupId?: number } = { limit: 50, offset: 0 }
  if (groupId !== undefined) {
    params.groupId = groupId
  }
  const comboResp = await getCombos(params)
  combos.value = comboResp?.items || []
  loadedComboGroupId.value = groupId === undefined ? 'all' : groupId
}

const loadComboGroups = async () => {
  try {
    comboGroups.value = await getComboGroups()
    if (!comboGroups.value.length) {
      selectedComboGroupTab.value = 'all'
    }
  } catch (err) {
    message.error('加载组合分类失败')
    throw err
  }
}

const loadInitial = async () => {
  const [accountList] = await Promise.all([getAccounts(), loadCombos()])
  accounts.value = accountList
  await Promise.all([loadPets(), loadComboGroups()])
  if (accountList.length) {
    currentAccountId.value = accountList[0].accountId
  } else {
    await loadSummary()
  }
}

onMounted(async () => {
  await Promise.all([loadInitial(), loadRangeSummary()])
})

watch([currentAccountId, selectedDate], async () => {
  predictData.value = null
  if (predictTimer) {
    clearTimeout(predictTimer)
    predictTimer = null
  }
  await Promise.all([reloadByDate(), fetchPredict()])
})

watch(
  isPredictAllowed,
  (val) => {
    if (!val) {
      predictData.value = null
      return
    }
    if (currentAccountId.value) {
      fetchPredict()
    }
  },
  { immediate: true }
)
watch(
  draftItems,
  (list) => {
    const ids = list.map((item) => item.draftId)
    collapsedDraftIds.value = collapsedDraftIds.value.filter((id) => ids.includes(id))
  },
  { deep: true }
)

watch(selectedComboGroupTab, async (val) => {
  await loadCombos(val)
})

watch(predictN, () => {
  if (predictTimer) {
    clearTimeout(predictTimer)
  }
  predictTimer = setTimeout(() => {
    fetchPredict()
  }, 300)
})

const handleCreateAccount = async () => {
  if (!newAccountName.value.trim()) {
    message.warning('请输入账号名称')
    return
  }
  creatingAccount.value = true
  try {
    const account = await createAccount(newAccountName.value.trim())
    accounts.value.push(account)
    currentAccountId.value = account.accountId
    addAccountVisible.value = false
    newAccountName.value = ''
    message.success('账号创建成功')
  } finally {
    creatingAccount.value = false
  }
}

const handlePetChange = (draftId: string, type: 'main' | 'sub', petId: number) => {
  const pet = pets.value.find((item) => item.petId === petId)
  if (!pet) return
  if (type === 'main') {
    handleUpdateDraft(draftId, { mainPetId: petId, mainPetName: pet.name, mainSkillCount: pet.requiredSkillCount })
  } else {
    handleUpdateDraft(draftId, { subPetId: petId, subPetName: pet.name, subSkillCount: pet.requiredSkillCount })
  }
}

const handleAddDraft = async () => {
  if (!pets.value.length) {
    try {
      await loadPets()
    } catch {
      message.error('加载宠物列表失败')
      return
    }
    if (!pets.value.length) {
      message.warning('请先加载可用宠物')
      return
    }
  }
  const defaultPet = pets.value[0]
  draftItems.value.push({
    draftId: `draft-${Date.now()}`,
    mainPetId: defaultPet?.petId,
    mainPetName: defaultPet?.name || '',
    mainSkillCount: defaultPet?.requiredSkillCount || 0,
    mainPadRequiredCount: 0,
    subPetId: defaultPet?.petId,
    subPetName: defaultPet?.name || '',
    subSkillCount: defaultPet?.requiredSkillCount || 0,
    subPadRequiredCount: 0,
    comboSort: assignComboSort(),
    cost: 0,
    resultType: 'MAIN',
    otherName: '',
    resultSkillCount: 0,
    isWild: false,
    value: 0
  })
}

const handleGenerateDrafts = (drafts: DraftItem[]) => {
  draftItems.value = [...draftItems.value, ...drafts]
  message.success(`已添加 ${drafts.length} 条草稿`)
}

const collapseAllDrafts = () => {
  collapsedDraftIds.value = draftItems.value.map((item) => item.draftId)
}

const expandAllDrafts = () => {
  collapsedDraftIds.value = []
}

const isDraftCollapsed = (draftId: string) => collapsedDraftIds.value.includes(draftId)

const handleUpdateDraft = (draftId: string, updates: Partial<DraftItem>) => {
  draftItems.value = draftItems.value.map((item) => (item.draftId === draftId ? { ...item, ...updates } : item))
}

const handleSwapPets = (draftId: string) => {
  const draft = draftItems.value.find((item) => item.draftId === draftId)
  if (!draft) return
  const {
    mainPetId,
    mainPetName,
    mainSkillCount,
    mainPadRequiredCount,
    subPetId,
    subPetName,
    subSkillCount,
    subPadRequiredCount
  } = draft
  handleUpdateDraft(draftId, {
    mainPetId: subPetId,
    mainPetName: subPetName,
    mainSkillCount: subSkillCount,
    mainPadRequiredCount: subPadRequiredCount,
    subPetId: mainPetId,
    subPetName: mainPetName,
    subSkillCount: mainSkillCount,
    subPadRequiredCount: mainPadRequiredCount
  })
}

const handleRemoveDraft = (draftId: string) => {
  draftItems.value = draftItems.value.filter((item) => item.draftId !== draftId)
}

const handleResultTypeChange = (draftId: string, value: string) => {
  const updates: Partial<DraftItem> = { resultType: value as DraftItem['resultType'] }
  if (value === 'OTHER') {
    updates.otherName = '龟/泡'
  } else {
    updates.otherName = ''
  }
  handleUpdateDraft(draftId, updates)
}

const openSaveCombo = (draft: DraftItem) => {
  savingDraft.value = draft
  saveComboName.value = `${draft.mainPetName}${draft.mainSkillCount}+${draft.subPetName}${draft.subSkillCount}`
  saveComboGroupId.value = null
  saveComboVisible.value = true
}

const handleEditRecordTypeChange = (value: RecordItem['resultType']) => {
  if (value === 'OTHER') {
    editRecordForm.isWild = false
  } else {
    editRecordForm.otherName = ''
  }
}

const handleConfirmSaveCombo = async () => {
  if (!savingDraft.value || !saveComboName.value.trim()) {
    message.warning('请输入组合名称')
    return
  }
  savingCombo.value = true
  try {
    const newCombo = await createCombo({
      name: saveComboName.value.trim(),
      sort: combos.value.length + 1,
      mainPetId: savingDraft.value.mainPetId || 0,
      mainPetName: savingDraft.value.mainPetName,
      mainSkillCount: savingDraft.value.mainSkillCount,
      mainPadCount: savingDraft.value.mainPadRequiredCount ?? 0,
      subPetId: savingDraft.value.subPetId || 0,
      subPetName: savingDraft.value.subPetName,
      subSkillCount: savingDraft.value.subSkillCount,
      subPadCount: savingDraft.value.subPadRequiredCount ?? 0,
      cost: savingDraft.value.cost,
      groupId: saveComboGroupId.value === 0 ? 0 : saveComboGroupId.value ?? null
    })
    await loadCombos()
    saveComboVisible.value = false
    message.success('组合已保存')
  } finally {
    savingCombo.value = false
  }
}

const handleBatchSubmit = async (keepCombos: boolean) => {
  if (!currentAccountId.value) return
  if (!draftItems.value.length) {
    message.warning('没有待提交的草稿')
    return
  }
  const missingPet = draftItems.value.filter((item) => !item.mainPetId || !item.subPetId)
  if (missingPet.length) {
    message.warning(`有 ${missingPet.length} 条草稿未选择主宠或副宠`)
    return
  }
  if (draftItems.value.length > 200) {
    message.warning('单次提交数量不能超过 200 条')
    return
  }
  const invalid = draftItems.value.filter((item) => item.value < 0 || item.cost < 0)
  if (invalid.length) {
    message.warning(`有 ${invalid.length} 条草稿的成本或产出未填写正确`)
    return
  }
  const otherInvalid = draftItems.value.filter((item) => item.resultType === 'OTHER' && !item.otherName?.trim())
  if (otherInvalid.length) {
    message.warning(`有 ${otherInvalid.length} 条「其他」产物未填写名称`)
    return
  }

  const payload = {
    accountId: currentAccountId.value,
    date: formatDateParam(selectedDate.value),
    items: draftItems.value.map((item) => ({
      comboId: item.comboId,
      comboSort: item.comboSort,
      mainPetId: item.mainPetId || 0,
      mainSkillCount: item.mainSkillCount,
      mainPadRequiredCount: item.mainPadRequiredCount ?? 0,
      subPetId: item.subPetId || 0,
      subSkillCount: item.subSkillCount,
      subPadRequiredCount: item.subPadRequiredCount ?? 0,
      cost: item.cost,
      resultType: item.resultType,
      otherName: item.resultType === 'OTHER' ? item.otherName?.trim() || '' : undefined,
      resultSkillCount: item.resultSkillCount,
      isWild: item.resultType === 'OTHER' ? false : item.isWild,
      value: item.value
    }))
  }

  submitting.value = true
  try {
    const resp = await batchSubmitRecords(payload)
    if (resp?.summary) {
      summary.value = resp.summary.all
      accountSummary.value = resp.summary.account
    }
    await loadRecords()
    await loadAccountSummary()
    await loadRangeSummary()
    await fetchPredict()
    if (dailyDialogVisible.value) {
      await loadDailyProfits()
    }
    if (keepCombos) {
      draftItems.value = draftItems.value.map((draft) => ({
        ...draft,
        draftId: `draft-${Date.now()}-${Math.random()}`,
        resultType: 'MAIN',
        resultSkillCount: 0,
        isWild: false,
        otherName: '',
        value: 0
      }))
      message.success(`已成功提交 ${draftItems.value.length} 条记录，组合已保留`)
    } else {
      const count = draftItems.value.length
      draftItems.value = []
      message.success(`已成功提交 ${count} 条记录`)
    }
  } finally {
    submitting.value = false
  }
}

const handleSubmitSingle = async (draft: DraftItem) => {
  if (!currentAccountId.value) return
  if (singleSubmittingId.value) return
  if (!draft.mainPetId || !draft.subPetId) {
    message.warning('请选择主宠和副宠')
    return
  }
  if (draft.value < 0 || draft.cost < 0) {
    message.warning('成本或产出未填写正确')
    return
  }
  if (draft.resultType === 'OTHER' && !draft.otherName?.trim()) {
    message.warning('「其他」产物请填写名称')
    return
  }
  singleSubmittingId.value = draft.draftId
  try {
    const payload = {
      date: formatDateParam(selectedDate.value),
      n: predictN.value,
      accountId: currentAccountId.value,
      comboId: draft.comboId,
      comboSort: draft.comboSort,
      mainPetId: draft.mainPetId || 0,
      mainSkillCount: draft.mainSkillCount,
      mainPadRequiredCount: draft.mainPadRequiredCount ?? 0,
      subPetId: draft.subPetId || 0,
      subSkillCount: draft.subSkillCount,
      subPadRequiredCount: draft.subPadRequiredCount ?? 0,
      cost: draft.cost,
      resultType: draft.resultType,
      otherName: draft.resultType === 'OTHER' ? draft.otherName?.trim() || '' : undefined,
      resultSkillCount: draft.resultSkillCount,
      isWild: draft.resultType === 'OTHER' ? false : draft.isWild,
      value: draft.value
    }
    const resp = await createRecord(currentAccountId.value, payload as any)
    draftItems.value = draftItems.value.filter((item) => item.draftId !== draft.draftId)
    await reloadByDate()
    if (resp?.predict) {
      predictData.value = normalizePredict(resp.predict)
    } else {
      await fetchPredict()
    }
    message.success('记录已保存')
  } finally {
    singleSubmittingId.value = null
  }
}

const openEditCombo = (combo: Combo) => {
  editingCombo.value = combo
  editComboForm.sort = combo.sort
  editComboForm.name = combo.name
  editComboForm.mainPetId = combo.mainPetId
  editComboForm.mainSkillCount = combo.mainSkillCount
  editComboForm.mainPadCount = combo.mainPadCount ?? 0
  editComboForm.subPetId = combo.subPetId
  editComboForm.subSkillCount = combo.subSkillCount
  editComboForm.subPadCount = combo.subPadCount ?? 0
  editComboForm.cost = combo.cost
  editComboForm.groupId = combo.groupId ?? null
  editComboVisible.value = true
}

const handleConfirmEditCombo = async () => {
  if (!editingCombo.value) return
  const mainPet = pets.value.find((item) => item.petId === editComboForm.mainPetId)
  const subPet = pets.value.find((item) => item.petId === editComboForm.subPetId)
  await updateCombo(editingCombo.value.comboId, {
    sort: editComboForm.sort,
    name: editComboForm.name,
    mainPetId: editComboForm.mainPetId,
    mainPetName: mainPet?.name || '',
    mainSkillCount: editComboForm.mainSkillCount,
    mainPadCount: editComboForm.mainPadCount ?? 0,
    subPetId: editComboForm.subPetId,
    subPetName: subPet?.name || '',
    subSkillCount: editComboForm.subSkillCount,
    subPadCount: editComboForm.subPadCount ?? 0,
    cost: editComboForm.cost,
    groupId: editComboForm.groupId === 0 ? 0 : editComboForm.groupId ?? undefined
  })
  await loadCombos()
  editComboVisible.value = false
  message.success('组合已更新')
}

const handleDeleteCombo = async (id: number) => {
  await message.delConfirm()
  await deleteCombo(id)
  await loadCombos()
  message.success('组合已删除')
}

const handleCopyCombo = (combo: Combo) => {
  copyCombo.value = combo
  copyCount.value = 1
  copyDialogVisible.value = true
}

const handleConfirmCopy = () => {
  if (!copyCombo.value || copyCount.value <= 0) return
  const combo = copyCombo.value
  const drafts: DraftItem[] = Array.from({ length: copyCount.value }).map((_, idx) => ({
    draftId: `${combo.comboId}-${Date.now()}-${idx}`,
    comboId: combo.comboId,
    comboSort: assignComboSort(),
    mainPetId: combo.mainPetId,
    mainPetName: combo.mainPetName,
    mainSkillCount: combo.mainSkillCount,
    subPetId: combo.subPetId,
    subPetName: combo.subPetName,
    subSkillCount: combo.subSkillCount,
    cost: combo.cost,
    resultType: 'MAIN',
    mainPadRequiredCount: combo.mainPadCount ?? 0,
    subPadRequiredCount: combo.subPadCount ?? 0,
    otherName: '',
    resultSkillCount: 0,
    isWild: false,
    value: 0
  }))
  handleGenerateDrafts(drafts)
  copyDialogVisible.value = false
}

const openEditRecord = (record: RecordItem) => {
  editingRecord.value = record
  editRecordForm.resultType = record.resultType
  editRecordForm.otherName = record.otherName || ''
  editRecordForm.resultSkillCount = record.resultSkillCount
  editRecordForm.isWild = record.resultType === 'OTHER' ? false : record.isWild
  editRecordForm.value = record.value
  editRecordVisible.value = true
}

const handleSaveEditRecord = async () => {
  if (!editingRecord.value) return
  await updateRecord(editingRecord.value.recordId, {
    resultType: editRecordForm.resultType,
    otherName: editRecordForm.resultType === 'OTHER' ? editRecordForm.otherName?.trim() || '' : undefined,
    resultSkillCount: editRecordForm.resultSkillCount,
    isWild: editRecordForm.resultType === 'OTHER' ? false : editRecordForm.isWild,
    value: editRecordForm.value
  })
  await reloadByDate()
  await fetchPredict()
  editRecordVisible.value = false
  message.success('记录已更新')
}
</script>

<style scoped>
.hc-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.hc-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.hc-summary__title {
  font-weight: 600;
  font-size: 16px;
}
.hc-summary__numbers {
  text-align: right;
}
.hc-summary__meta {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.hc-range-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.hc-range-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.hc-range-title {
  font-size: 15px;
  font-weight: 600;
}
.hc-range-sub {
  font-size: 13px;
  color: var(--el-text-color-regular);
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
}
.hc-range-meta {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hc-range-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.hc-range-profit {
  font-size: 22px;
  font-weight: 700;
}
.hc-range-profit.positive {
  color: #16a34a;
}
.hc-range-profit.negative {
  color: #dc2626;
}
.hc-profit {
  font-size: 24px;
  font-weight: 700;
}
.hc-profit.positive {
  color: #16a34a;
}
.hc-profit.negative {
  color: #dc2626;
}
.hc-flex-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.hc-tabs {
  flex: 1;
}
.hc-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 6px;
}
.hc-combo-header {
  justify-content: flex-start;
}
.hc-combo-header .hc-combo-tabs {
  margin-left: 12px;
}
.hc-section-title {
  font-size: 15px;
  font-weight: 600;
}
.hc-draft-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.hc-stat-line {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
  font-size: 13px;
}
.hc-combo-scroll {
  padding: 4px 2px;
}
.hc-combo-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
}
.hc-combo-list {
  display: flex;
  gap: 12px;
  min-height: 160px;
}
.hc-combo-card {
  width: 220px;
  flex-shrink: 0;
}
.hc-combo-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.hc-combo-card__body {
  margin-top: 6px;
}
.hc-combo-name {
  font-weight: 600;
  margin-bottom: 6px;
}
.hc-muted {
  color: var(--el-text-color-secondary);
}
.hc-muted.small {
  font-size: 12px;
}
.hc-empty-tip {
  color: var(--el-text-color-secondary);
  padding: 12px 0;
}
.hc-chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.hc-chip {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
}
.hc-chip__badge {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
}
.badge-main {
  background: #10b981;
}
.badge-sub {
  background: #38bdf8;
}
.badge-other {
  background: #6b7280;
}
.hc-chip__ratio {
  min-width: 42px;
  padding: 4px 6px;
  border-radius: 6px;
  color: #fff;
  font-size: 12px;
  text-align: center;
}
.hc-chip__ratio.boom {
  background: #ef4444;
}
.hc-chip__ratio.trash {
  background: #94a3b8;
}
.hc-chip__ratio.normal {
  background: #22c55e;
}
.hc-chip-meta {
  display: flex;
  gap: 4px;
  align-items: center;
  min-height: 16px;
}
.hc-chip-wild {
  color: #f97316;
  font-size: 12px;
  line-height: 1;
  font-weight: 600;
  display: inline-block;
}
.hc-chip-lock {
  color: #ef4444;
  font-size: 12px;
  line-height: 1;
}
.hc-draft-grid {
  display: grid;
  gap: 12px;
}
.hc-draft-card {
  border: 1px dashed var(--el-border-color);
}
.hc-draft-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.hc-draft-tags {
  display: flex;
  gap: 6px;
}
.hc-draft-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.hc-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hc-swap-action {
  padding: 4px 6px;
  font-weight: 700;
}
.hc-row-divider {
  padding-top: 4px;
  border-top: 1px solid var(--el-border-color);
}
.hc-draft-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.hc-grid-compact :deep(.el-input),
.hc-grid-compact :deep(.el-input-number),
.hc-grid-compact :deep(.el-select) {
  width: 100%;
}
.hc-row-grid {
  display: grid;
  gap: 12px 16px;
  align-items: end;
}
.hc-row-grid--with-swap :deep(.el-select .el-input__wrapper),
.hc-row-grid--with-swap :deep(.el-input-number .el-input__wrapper) {
  height: 34px;
}
.hc-row-grid .hc-field {
  min-width: 0;
}
.hc-row-six {
  grid-template-columns: repeat(6, minmax(130px, 1fr));
}
.hc-row-five {
  grid-template-columns: repeat(5, minmax(120px, 1fr));
}
@media (max-width: 1200px) {
  .hc-row-six {
    grid-template-columns: repeat(5, minmax(140px, 1fr));
  }
}
@media (max-width: 1100px) {
  .hc-row-five {
    grid-template-columns: repeat(4, minmax(140px, 1fr));
  }
}
@media (max-width: 960px) {
  .hc-row-six,
  .hc-row-five {
    grid-template-columns: repeat(3, minmax(150px, 1fr));
  }
}
@media (max-width: 720px) {
  .hc-row-six,
  .hc-row-five {
    grid-template-columns: repeat(2, minmax(140px, 1fr));
  }
}
@media (max-width: 480px) {
  .hc-row-six,
  .hc-row-five {
    grid-template-columns: 1fr;
  }
  .hc-row-grid :deep(.el-input-number) {
    width: 100%;
  }
  .hc-input-wide {
    width: 100% !important;
  }
}
.hc-row-grid :deep(.el-input-number) {
  width: 120px;
}
.hc-input-wide {
  width: 160px !important;
}
.hc-collapsed-tip {
  color: var(--el-text-color-secondary);
  font-size: 13px;
  padding: 4px 0 2px;
}
.hc-skill-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.hc-draft-card {
  border: 1px dashed var(--el-border-color) !important;
  box-shadow: none;
  background: #f9fafb;
}
.hc-draft-card + .hc-draft-card {
  margin-top: 12px;
}
.hc-row-divider {
  border-top: 2px dashed var(--el-border-color);
  margin-top: 4px;
  padding-top: 8px;
}
.hc-submit-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 12px;
  flex-wrap: wrap;
}
.hc-date-filter {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.hc-record-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 12px;
}
.hc-record-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.hc-record-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.hc-record-tags {
  display: flex;
  gap: 6px;
  align-items: center;
}
.hc-record-ratio {
  display: flex;
  justify-content: center;
}
.hc-ratio-tag {
  padding: 8px 12px;
  font-size: 16px;
}
.hc-record-profit {
  font-size: 20px;
  font-weight: 700;
  text-align: center;
}
.text-green {
  color: #16a34a;
}
.text-red {
  color: #dc2626;
}
.hc-dialog-line {
  margin-bottom: 12px;
  color: var(--el-text-color-secondary);
}
.hc-predict-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.hc-predict-card {
  border: 1px solid var(--el-border-color);
  border-radius: 10px;
  padding: 12px;
  background: #fff;
}
.hc-predict-alert {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid #fecdd3;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 13px;
  margin-bottom: 10px;
}
.hc-predict-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.hc-predict-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 12px;
}
.hc-predict-block {
  border: 1px dashed var(--el-border-color);
  border-radius: 10px;
  padding: 10px 12px;
  background: #f9fafb;
}
.hc-predict-block__title {
  font-weight: 600;
  margin-bottom: 10px;
}
.hc-predict-metrics {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.hc-predict-metric {
  flex: 1;
  min-width: 160px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--el-border-color);
  background: #fff;
}
.hc-predict-metric.is-boom {
  border-color: #fdba74;
  background: #fff7ed;
}
.hc-predict-metric.is-boom .hc-predict-value {
  color: #c2410c;
}
.hc-predict-metric.is-wild {
  border-color: #bfdbfe;
  background: #eff6ff;
}
.hc-predict-metric.is-wild .hc-predict-value {
  color: #1d4ed8;
}
.hc-predict-metric.is-other {
  border-color: #fecdd3;
  background: #fff1f2;
}
.hc-predict-metric.is-other .hc-predict-value {
  color: #be123c;
}
.hc-predict-value {
  font-size: 20px;
  font-weight: 700;
}
.hc-predict-label {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  margin-top: 4px;
}
.hc-predict-metric {
  border: 1px dashed var(--el-border-color);
  border-radius: 10px;
  padding: 10px 12px;
  background: #f9fafb;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.hc-predict-metric__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.hc-predict-metric__meta {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  display: flex;
  align-items: center;
  gap: 8px;
}
.hc-predict-metric__warn {
  color: #c2410c;
}
.hc-predict-metric__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
}
.hc-predict-metric__item {
  padding: 8px 10px;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  background: #fff;
}
.hc-predict-metric__label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hc-predict-metric__value {
  font-size: 16px;
  font-weight: 700;
}
.hc-predict-advice {
  border: 1px dashed var(--el-border-color);
  border-radius: 10px;
  padding: 10px 12px;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.hc-predict-advice__label {
  font-weight: 600;
  color: var(--el-text-color-regular);
}
.hc-predict-advice__value {
  font-size: 16px;
  font-weight: 700;
}
.hc-predict-advice__hint {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.hc-predict-tip {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.hc-predict-skeleton {
  margin-top: 4px;
}
</style>
