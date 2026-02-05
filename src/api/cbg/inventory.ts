import request from '@/config/axios'

export type SlotStatus = 'EMPTY' | 'OCCUPIED'

export interface SlotListing {
  id: number
  petId: number
  petName: string
  skillCount: number
  specialSkills: string[]
  listingPrice: number
  costPrice?: number
  expectedProfit?: number
  listingDate?: string
  isWild?: boolean
  aptitudeAttack?: number
  aptitudeDefense?: number
  aptitudeHp?: number
  aptitudeMp?: number
  aptitudeSpeed?: number
  growth?: number
  tags?: string[]
  remark?: string
  status?: string
  slotNo?: number
}

export interface InventorySlot {
  slotNo: number
  status: SlotStatus
  listing?: SlotListing
}

export interface InventoryAccount {
  accountId: number
  regionName: string
  accountName: string
  level: number
  isHuasheng: boolean
  onSaleCount: number
  shortage: number
  slots: InventorySlot[]
  updatedAt?: number
}

export interface InventorySummary {
  accountTotal: number
  shortageAccountCount: number
  fullAccountCount: number
  totalShortageSlots: number
}

export interface InventorySummaryParams {
  regionName?: string
  onlyShortage?: boolean
}

export interface InventoryAccountsParams {
  regionName?: string
  accountName?: string
  onlyShortage?: boolean
  shortageLevel?: 'ALL' | 'SHORTAGE' | 'FULL'
  sortBy?: 'SHORTAGE_DESC' | 'ONSALE_ASC' | 'UPDATED_DESC'
  pageNo: number
  pageSize: number
}

export interface InventoryAccountsResponse {
  list: InventoryAccount[]
  total: number
}

export const fetchInventorySummary = async (params: InventorySummaryParams): Promise<InventorySummary> => {
  const resp = await request.get<InventorySummary>({
    url: '/cbg/inventory/summary',
    params
  })
  return resp
}

export const fetchInventoryAccounts = async (
  params: InventoryAccountsParams
): Promise<InventoryAccountsResponse> => {
  const resp = await request.get<InventoryAccountsResponse>({
    url: '/cbg/inventory/accounts',
    params
  })
  return resp
}

export interface AccountSlotsResponse {
  accountId: number
  regionName: string
  accountName: string
  onSaleCount: number
  slots: InventorySlot[]
}

export const fetchAccountSlots = async (accountId: number): Promise<AccountSlotsResponse> => {
  const resp = await request.get<AccountSlotsResponse>({
    url: `/cbg/inventory/accounts/${accountId}/slots`
  })
  return resp
}

export interface FillSlotPayload {
  petId: number
  petName: string
  skillCount: number
  specialSkills: string[]
  isWild: boolean
  aptitudeAttack: number
  aptitudeDefense: number
  aptitudeHp: number
  aptitudeMp: number
  aptitudeSpeed: number
  growth: number
  costPrice: number
  listingPrice: number
  tags: string[]
  remark?: string
  listingDate: string
}

export interface FillSlotResponse {
  accountId: number
  slotNo: number
  onSaleCount: number
  shortage: number
  slot: InventorySlot
  isFull: boolean
}

export const fillAccountSlot = async (
  accountId: number,
  slotNo: number,
  payload: FillSlotPayload
): Promise<FillSlotResponse> => {
  const resp = await request.post<FillSlotResponse>({
    url: `/cbg/inventory/accounts/${accountId}/slots/${slotNo}/fill`,
    data: payload
  })
  return resp
}

export const updateAccountSlot = async (
  accountId: number,
  slotNo: number,
  payload: FillSlotPayload
): Promise<FillSlotResponse> => {
  const resp = await request.put<FillSlotResponse>({
    url: `/cbg/inventory/accounts/${accountId}/slots/${slotNo}`,
    data: payload
  })
  return resp
}

export const clearAccountSlot = async (accountId: number, slotNo: number): Promise<FillSlotResponse> => {
  const resp = await request.delete<FillSlotResponse>({
    url: `/cbg/inventory/accounts/${accountId}/slots/${slotNo}`
  })
  return resp
}

export interface SlotSalePayload {
  salePrice: number
  fee: number
  channel: 'TREASURE' | 'OTHER'
  saleDate: string
  remark?: string
}

export const sellAccountSlot = async (
  accountId: number,
  slotNo: number,
  payload: SlotSalePayload
): Promise<FillSlotResponse> => {
  const resp = await request.post<FillSlotResponse>({
    url: `/cbg/inventory/accounts/${accountId}/slots/${slotNo}/sell`,
    data: payload
  })
  return resp
}
