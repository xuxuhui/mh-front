// @ts-check

/**
 * @typedef {'BASE' | 'PROBE' | 'SPRINT' | 'HARD_SPRINT' | 'COOL_DOWN' | 'UNKNOWN'} StrategyStateLike
 * @typedef {'NONE' | 'COOL_DOWN' | 'COLD_PROBE' | 'PROBE' | 'SPRINT' | 'HARD_SPRINT' | 'UNKNOWN'} StrategyWindowTypeLike
 * @typedef {import('@/api/hc').AccountNewStrategy | null | undefined} MaybeAccountNewStrategy
 */

/** @type {Record<StrategyStateLike, string>} */
export const strategyStateLabelMap = {
  BASE: '铺垫',
  PROBE: '试探',
  SPRINT: '冲刺',
  HARD_SPRINT: '强冲刺',
  COOL_DOWN: '冷却',
  UNKNOWN: '未知'
}

/** @type {Record<StrategyStateLike, string>} */
export const strategyActionLabelMap = {
  BASE: '铺垫/低档',
  PROBE: '中档试探',
  SPRINT: '冲刺主段',
  HARD_SPRINT: '强冲刺',
  COOL_DOWN: '风险冷却',
  UNKNOWN: '策略执行'
}

/** @type {Record<StrategyWindowTypeLike, string>} */
export const strategyWindowTypeLabelMap = {
  NONE: '无窗口',
  COOL_DOWN: '冷却窗口',
  COLD_PROBE: '冷段试探',
  PROBE: '试探窗口',
  SPRINT: '冲刺窗口',
  HARD_SPRINT: '强冲窗口',
  UNKNOWN: '未知窗口'
}

/**
 * 把后端的新策略字段统一成前端展示用的快照，避免老的 phase/gear 逻辑覆盖。
 * @param {MaybeAccountNewStrategy} strategy
 */
export const buildNewStrategyDisplay = (strategy) => {
  /** @type {StrategyStateLike} */
  const state = (strategy?.state || 'UNKNOWN')
  /** @type {StrategyWindowTypeLike} */
  const windowType = (strategy?.windowType || 'NONE')
  const windowLeft =
    strategy?.windowLeft === null || strategy?.windowLeft === undefined ? 0 : strategy.windowLeft

  return {
    state,
    stateLabel: strategyStateLabelMap[state] || strategyStateLabelMap.UNKNOWN,
    actionLabel: strategyActionLabelMap[state] || strategyActionLabelMap.UNKNOWN,
    windowType,
    windowTypeLabel: strategyWindowTypeLabelMap[windowType] || strategyWindowTypeLabelMap.UNKNOWN,
    windowLeft
  }
}
