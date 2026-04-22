import assert from 'node:assert/strict'
import test from 'node:test'

import { buildNewStrategyDisplay } from '../src/views/hc/components/strategyMapping.mjs'

test('SPRINT 状态使用后端字段渲染', () => {
  const view = buildNewStrategyDisplay({ state: 'SPRINT', windowType: 'SPRINT', windowLeft: 2 })
  assert.equal(view.stateLabel, '冲刺')
  assert.equal(view.state, 'SPRINT')
  assert.equal(view.windowType, 'SPRINT')
  assert.equal(view.windowLeft, 2)
  assert.equal(view.actionLabel, '冲刺主段')
})

test('HARD_SPRINT 状态映射强冲刺', () => {
  const view = buildNewStrategyDisplay({ state: 'HARD_SPRINT', windowType: 'HARD_SPRINT', windowLeft: 5 })
  assert.equal(view.stateLabel, '强冲刺')
  assert.equal(view.state, 'HARD_SPRINT')
  assert.equal(view.windowType, 'HARD_SPRINT')
  assert.equal(view.windowLeft, 5)
  assert.equal(view.actionLabel, '强冲刺')
})

test('BASE 状态映射铺垫', () => {
  const view = buildNewStrategyDisplay({ state: 'BASE', windowType: 'NONE', windowLeft: 0 })
  assert.equal(view.stateLabel, '铺垫')
  assert.equal(view.state, 'BASE')
  assert.equal(view.windowType, 'NONE')
  assert.equal(view.windowLeft, 0)
  assert.equal(view.actionLabel, '铺垫/低档')
})
