import request from '@/config/axios'

export type InventoryStatus = 'TO_FILL' | 'FILLED' | 'SOLD'

export interface InventoryPoolItem {
  id: number
  status: InventoryStatus
  customName?: string | null
  accountId?: number | null
  accountName?: string
  regionName?: string
  slotNo?: number | null
  listingId?: number | null
  saleRecordId?: number | null
  saleDate?: string | null
  petId: number
  petName: string
  skillCount: number
  specialSkills?: string[]
  isWild?: boolean
  aptitudeAttack?: number
  aptitudeDefense?: number
  aptitudeHp?: number
  aptitudeMp?: number
  aptitudeSpeed?: number
  growth?: number
  costPrice: number
  listingPrice: number
  expectedProfit?: number
  tags?: string[]
  remark?: string
  listingDate: string
  createdAt?: string
  updatedAt?: string
}

export interface InventoryPoolPageParams {
  status?: InventoryStatus | 'ALL'
  accountId?: number | null
  customName?: string
  petName?: string
  onlyUnbound?: boolean
  skillCount?: number | null
  skillCountMin?: number | null
  skillCountMax?: number | null
  tags?: string[]
  isWild?: boolean | null
  costPriceMin?: number | null
  costPriceMax?: number | null
  listingPriceMin?: number | null
  listingPriceMax?: number | null
  listingDateStart?: string | null
  listingDateEnd?: string | null
  pageNo: number
  pageSize: number
}

export interface InventoryPoolPageResult {
  list: InventoryPoolItem[]
  total: number
}

export interface InventoryPoolSummary {
  totalAsset: number
  toFillCostTotal: number
  onSaleListingTotal: number
  count?: number
}

export const getInventoryPoolPage = async (params: InventoryPoolPageParams): Promise<InventoryPoolPageResult> => {
  const {
    status,
    accountId,
    customName,
    petName,
    pageNo,
    pageSize,
    onlyUnbound,
    skillCount,
    skillCountMin,
    skillCountMax,
    tags,
    isWild,
    costPriceMin,
    costPriceMax,
    listingPriceMin,
    listingPriceMax,
    listingDateStart,
    listingDateEnd
  } = params
  const resp = await request.get<InventoryPoolPageResult>({
    url: '/cbg/inventories',
    params: {
      status: status && status !== 'ALL' ? status : undefined,
      accountId: onlyUnbound ? null : accountId || undefined,
      customName: customName?.trim() || undefined,
      petName: petName?.trim() || undefined,
      skillCount,
      skillCountMin,
      skillCountMax,
      tags,
      isWild,
      costPriceMin,
      costPriceMax,
      listingPriceMin,
      listingPriceMax,
      listingDateStart,
      listingDateEnd,
      pageNo,
      pageSize
    }
  })
  return {
    list: resp.list || [],
    total: resp.total || 0
  }
}

export const getInventoryPoolSummary = async (
  params: Pick<InventoryPoolPageParams, 'status' | 'accountId' | 'customName' | 'petName'>
): Promise<InventoryPoolSummary> => {
  const resp = await request.get<InventoryPoolSummary>({
    url: '/cbg/inventories/summary',
    params: {
      status: params.status && params.status !== 'ALL' ? params.status : undefined,
      accountId: params.accountId || undefined,
      customName: params.customName?.trim() || undefined,
      petName: params.petName?.trim() || undefined
    }
  })
  return resp
}

export const getInventoryDetail = async (id: number): Promise<InventoryPoolItem> => {
  const resp = await request.get<InventoryPoolItem>({ url: `/cbg/inventories/${id}` })
  return resp
}

export type InventoryPoolPayload = Omit<
  InventoryPoolItem,
  | 'id'
  | 'status'
  | 'listingId'
  | 'saleRecordId'
  | 'slotNo'
  | 'expectedProfit'
  | 'createdAt'
  | 'updatedAt'
  | 'regionName'
  | 'accountName'
  | 'customName'
> & { expectedProfit?: number; customName?: string | null }

export const createInventory = async (data: InventoryPoolPayload): Promise<InventoryPoolItem> => {
  const resp = await request.post<InventoryPoolItem>({
    url: '/cbg/inventories',
    data
  })
  return resp
}

export const updateInventory = async (id: number, data: InventoryPoolPayload): Promise<InventoryPoolItem> => {
  const resp = await request.put<InventoryPoolItem>({
    url: `/cbg/inventories/${id}`,
    data
  })
  return resp
}

export const deleteInventory = async (id: number): Promise<void> => {
  await request.delete({ url: `/cbg/inventories/${id}` })
}

export interface FillInventoryPayload {
  accountId: number
  slotNo: number
}

export interface FillInventoryResponse {
  inventory: InventoryPoolItem
}

export const fillInventory = async (id: number, data: FillInventoryPayload): Promise<FillInventoryResponse> => {
  const resp = await request.post<FillInventoryResponse>({
    url: `/cbg/inventories/${id}/fill`,
    data
  })
  return resp
}
