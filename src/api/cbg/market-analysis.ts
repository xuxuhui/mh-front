import request from '@/config/axios'

export interface MarketLatestBatchRule {
  ruleId: number
  ruleName: string
  successServerCount: number
  totalServerCount: number
  pendingCount: number
  failedCount: number
  hasSuccessData: boolean
  complete: boolean
}

export interface MarketLatestBatch {
  statDate?: string
  totalCount: number
  successCount: number
  pendingCount: number
  runningCount: number
  failedCount: number
  ruleCount: number
  serverCount: number
  completionRate: number
  rules: MarketLatestBatchRule[]
}

export interface MarketServerBoardRow {
  serverId: number
  serverFullName: string
  tierCode?: string
  capturedAt?: string
  resultCount: number
  minPrice?: number
  top3AvgPrice?: number
  avgTopNPrice?: number
  maxRemainingHours?: number
  avgRemainingHours?: number
  timeSampleCount: number
  freshItemCount: number
  freshItemRatio?: number
  priceScore: number
  freshnessScore?: number
  salesValueScore: number
  valueTag: string
  hasTimeData: boolean
}

export interface MarketServerBoard {
  statDate?: string
  ruleId: number
  ruleName: string
  successServerCount: number
  totalServerCount: number
  incomplete: boolean
  rows: MarketServerBoardRow[]
}

export interface MarketServerDetailItem {
  rankNo: number
  sourceListingId: string
  petName?: string
  petLevel?: number
  skillNum?: number
  growth?: number
  price?: number
  priceDesc?: string
  onsaleExpireTime?: string
  onsaleExpireTimeDesc?: string
  remainingHours?: number
  fresh: boolean
}

export interface MarketServerDetail {
  statDate?: string
  ruleId: number
  ruleName: string
  summary: MarketServerBoardRow
  items: MarketServerDetailItem[]
}

export const getLatestMarketBatch = async (): Promise<MarketLatestBatch> => {
  return await request.get<MarketLatestBatch>({
    url: '/cbg/market/analysis/latest-batch'
  })
}

export const getMarketServerBoard = async (params: {
  statDate?: string
  ruleId?: number
  onlyWithTimeData?: boolean
}): Promise<MarketServerBoard> => {
  return await request.get<MarketServerBoard>({
    url: '/cbg/market/analysis/server-board',
    params
  })
}

export const getMarketServerDetail = async (params: {
  statDate?: string
  ruleId: number
  serverId: number
}): Promise<MarketServerDetail> => {
  return await request.get<MarketServerDetail>({
    url: '/cbg/market/analysis/server-detail',
    params
  })
}
