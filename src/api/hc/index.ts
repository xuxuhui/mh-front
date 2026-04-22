import request from '@/config/axios'

const unwrap = <T>(resp: any): T => (resp && typeof resp === 'object' && 'data' in resp ? resp.data : resp)

export interface Account {
  accountId: number
  name: string
}

export interface Pet {
  petId: number
  name: string
  requiredSkillCount: number
  battleLevel?: number
  enabled?: boolean
  iconUrl?: string
}

export interface Combo {
  comboId: number
  sort: number
  gear: ComboGear
  name: string
  mainPetId: number
  mainPetName: string
  mainSkillCount: number
  mainPadCount?: number
  subPetId: number
  subPetName: string
  subSkillCount: number
  subPadCount?: number
  cost: number
  groupId?: number | null
}

export interface RecordItem {
  recordId: number
  createdAt: string
  comboId?: number
  comboSort?: number
  mainPetId: number
  mainPetName: string
  mainSkillCount: number
  mainPadRequiredCount: number
  subPetId: number
  subPetName: string
  subSkillCount: number
  subPadRequiredCount: number
  resultType: 'MAIN' | 'SUB' | 'OTHER'
  otherName?: string
  resultSkillCount: number
  isWild: boolean
  cost: number
  value: number
  profit: number
  totalSkillCount: number
  ratio: number
  tag: 'NORMAL' | 'BOOM' | 'BOOM_WILD' | 'TRASH'
}

export interface Summary {
  date: string
  totalProfit: number
  totalCost: number
  totalValue: number
  recordCount: number
}

export interface AccountSummary {
  accountId: number
  date: string
  profit: number
  cost: number
  value: number
  recordCount: number
}

export interface RangeProfitSummary {
  startDate: string
  endDate: string
  totalProfit: number
  totalCost: number
  totalValue: number
  recordCount: number
}

export interface DailyProfit {
  date: string
  totalProfit: number
  totalCost: number
  totalValue: number
  recordCount: number
}

export type DailyRhythm = 'COLD' | 'HIGH_FREQUENCY' | 'CYCLIC' | 'SPIKE'
export type ComboGear = 'LOW' | 'MID' | 'HIGH'
export type StrategyGear = 'LOW' | 'MID' | 'HIGH'
export type StrategyPhase = 'PREPARE' | 'SMALL_PUSH' | 'BIG_PUSH'
export type StrategyState =
  | 'BASE'
  | 'PROBE'
  | 'HOT_PROBE'
  | 'SPRINT'
  | 'HARD_SPRINT'
  | 'COOL_DOWN'
  | 'PREPARE'
  | 'TAIL_SPRINT'
  | 'BLOCKED'
export type StrategyWindowType =
  | 'NONE'
  | 'COOL_DOWN'
  | 'COLD_PROBE'
  | 'PROBE'
  | 'SPRINT'
  | 'HARD_SPRINT'
  | 'EARLY'
  | 'PRIMARY'
  | 'ADAPTIVE'
  | 'TAIL'
  | 'AVOID'

export type StrategyActionType = 'PLAY' | 'PHASE' | 'WARN' | string

export interface StrategyAction {
  type: StrategyActionType
  label: string
  detail: string
}

export interface StrategyMeta {
  rhythmWindow?: number
  boomRatio?: number
  skillBreakDelta?: number
  [k: string]: any
}

export interface StrategyThresholdMeta {
  coolDownHands?: number
  coldThreshold?: number
  probeEveryHands?: number
  sprintWindow?: number
  hardSprintHands?: number
  hardSprintMaxHands?: number
  brakeEmptyStreak?: number
  sprintPassR?: number
  hardSprintExtendR?: number
  [k: string]: any
}

export interface AccountNewStrategy {
  version?: string
  state?: StrategyState
  windowType?: StrategyWindowType
  windowLeft?: number
  coldStreak?: number
  emptyStreak?: number
  relativeStrength?: number
  signals?: string[]
  meta?: StrategyThresholdMeta
}

export interface AccountStrategy {
  dailyRhythm: DailyRhythm
  currentGear: StrategyGear
  currentPhase: StrategyPhase
  advice: string
  actions?: StrategyAction[]
  meta?: StrategyMeta
  explain?: string
  recordCount?: number
  boomCount?: number
  riskCount?: number
  lastBoomIndex?: number | null
  distanceToLastBoom?: number | null
  newStrategy?: AccountNewStrategy | null
}

export interface PredictNext1 {
  pMain: number
  pSub: number
  pBoom: number
  pOther: number
  pWild: number
}

export interface PredictNextN {
  n: number
  pAtLeast1Main: number
  pAtLeast1Boom: number
}

export interface PredictMetric {
  recordCount: number
  maeMain?: number
  maeBoom?: number
  maeOther?: number
  maeWild?: number
  hitRateMain?: number
  hitRateBoom?: number
  avgPMain?: number
  avgPBoom?: number
  avgPOther?: number
  avgPWild?: number
}

export interface PredictResponse {
  next1: PredictNext1
  nextN: PredictNextN
  advice?: string
  metric?: PredictMetric
  meta?: {
    sampleSize?: number
  }
}

export interface ComboGroup {
  id: number
  name: string
  key: string
  sort: number
  enabled: boolean
  comboCount: number
}

export interface RecordCreateRequest extends BatchSubmitItem {
  date?: string
  n?: number
  accountId?: number
}

export interface RecordCreateResponse {
  recordId: number
  predict?: PredictResponse
}

export interface BatchSubmitItem {
  comboId?: number
  comboSort?: number
  mainPetId: number
  mainSkillCount: number
  mainPadRequiredCount: number
  subPetId: number
  subSkillCount: number
  subPadRequiredCount: number
  cost: number
  resultType: 'MAIN' | 'SUB' | 'OTHER'
  otherName?: string
  resultSkillCount: number
  isWild: boolean
  value: number
}

export interface BatchSubmitRequest {
  accountId: number
  date: string
  items: BatchSubmitItem[]
}

export interface BatchSubmitResponse {
  created: number
  recordIds: number[]
  summary: {
    all: Summary
    account: AccountSummary
  }
}

export const getAccounts = async () => unwrap<Account[]>(await request.get({ url: '/hc/accounts' }))

export const createAccount = async (name: string) =>
  unwrap<Account>(await request.post({ url: '/hc/accounts', data: { name } }))

type ListResult<T> = { items: T[]; total: number } | { list: T[]; total: number }

export const getPets = async (params?: { keyword?: string; enabled?: boolean; limit?: number; offset?: number }) => {
  const resp = unwrap<ListResult<Pet> | Pet[]>(await request.get({ url: '/hc/pets', params }))
  if (Array.isArray(resp)) return { items: resp, total: resp.length }
  if ('list' in resp) return { items: resp.list, total: resp.total }
  return { items: (resp as any).items || [], total: (resp as any).total || 0 }
}

export const getCombos = async (params?: { limit?: number; offset?: number; groupId?: number | null; gear?: ComboGear }) => {
  const resp = unwrap<{ items: Combo[]; total: number } | { list: Combo[]; total: number }>(
    await request.get({ url: '/hc/combos', params })
  )
  if ('list' in resp) return { items: resp.list, total: resp.total }
  return resp
}

type ComboCreateRequest = Omit<Combo, 'comboId'>
type ComboUpdateRequest = Partial<Pick<Combo, 'gear'>> & Omit<Combo, 'comboId' | 'gear'>

export const createCombo = async (data: ComboCreateRequest) =>
  unwrap<Combo>(await request.post({ url: '/hc/combos', data }))

export const updateCombo = async (comboId: number, data: ComboUpdateRequest) =>
  unwrap<Combo>(await request.put({ url: `/hc/combos/${comboId}`, data }))

export const getComboGroups = async () => unwrap<ComboGroup[]>(await request.get({ url: '/hc/combo-groups' }))

export const createComboGroup = async (data: Omit<ComboGroup, 'id' | 'comboCount'>) =>
  unwrap<ComboGroup>(await request.post({ url: '/hc/combo-groups', data }))

export const updateComboGroup = async (id: number, data: Omit<ComboGroup, 'id' | 'comboCount'>) =>
  unwrap<ComboGroup>(await request.put({ url: `/hc/combo-groups/${id}`, data }))

export const deleteComboGroup = async (id: number) =>
  unwrap<boolean>(await request.delete({ url: `/hc/combo-groups/${id}` }))

export const sortComboGroups = async (items: { id: number; sort: number }[]) =>
  unwrap<boolean>(await request.put({ url: '/hc/combo-groups/sort', data: { items } }))

export const deleteCombo = async (comboId: number) => unwrap(await request.delete({ url: `/hc/combos/${comboId}` }))

export const getRecordsSummary = async (date: string) =>
  unwrap<Summary>(await request.get({ url: '/hc/records/summary', params: { date } }))

export const getAccountRecordsSummary = async (accountId: number, date: string) => {
  const resp = unwrap<any>(await request.get({ url: `/hc/accounts/${accountId}/records/summary`, params: { date } }))
  return {
    accountId: resp.accountId,
    date: resp.date,
    profit: resp.totalProfit ?? resp.profit ?? 0,
    cost: resp.totalCost ?? resp.cost ?? 0,
    value: resp.totalValue ?? resp.value ?? 0,
    recordCount: resp.recordCount ?? 0
  } as AccountSummary
}

export const getAccountRecords = async (
  accountId: number,
  params: { date: string; limit?: number; offset?: number }
) => {
  const resp = unwrap<{ items: RecordItem[]; total: number } | { list: RecordItem[]; total: number }>(
    await request.get({ url: `/hc/accounts/${accountId}/records`, params })
  )
  if ('list' in resp) return { items: resp.list, total: resp.total }
  return resp
}

export const batchSubmitRecords = async (data: BatchSubmitRequest) =>
  unwrap<BatchSubmitResponse>(await request.post({ url: '/hc/records/batch-submit', data }))

export const updateRecord = async (
  recordId: number,
  data: Partial<Pick<RecordItem, 'resultType' | 'otherName' | 'resultSkillCount' | 'isWild' | 'value'>>
) => unwrap<RecordItem>(await request.put({ url: `/hc/records/${recordId}`, data }))

export const getRangeProfitSummary = async (startDate: string, endDate: string) =>
  unwrap<RangeProfitSummary>(
    await request.get({ url: '/hc/records/profits/range-summary', params: { startDate, endDate } })
  )

export const getDailyProfits = async (params: { startDate: string; endDate: string }) =>
  unwrap<DailyProfit[]>(await request.get({ url: '/hc/records/profits/daily', params }))

export const getAccountPredict = async (accountId: number, params?: { n?: number }) =>
  unwrap<PredictResponse>(await request.get({ url: `/hc/accounts/${accountId}/records/predict`, params }))

export const createRecord = async (accountId: number, data: RecordCreateRequest) =>
  unwrap<RecordCreateResponse>(await request.post({ url: `/hc/accounts/${accountId}/records`, data }))

export const getAccountStrategy = async (accountId: number, params?: { date?: string }) =>
  unwrap<AccountStrategy>(await request.get({ url: `/hc/accounts/${accountId}/strategy`, params }))

export const getAccountStrategyV2 = async (accountId: number, params?: { date?: string }) =>
  unwrap<AccountStrategy>(await request.get({ url: `/hc/accounts/${accountId}/strategy-v2`, params }))

export const getAccountStrategyV3 = async (accountId: number, params?: { date?: string }) =>
  unwrap<AccountStrategy>(await request.get({ url: `/hc/accounts/${accountId}/strategy-v3`, params }))
