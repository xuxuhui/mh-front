import request from '@/config/axios'

export interface CbgAccount {
  id: number
  regionName: string
  accountName: string
  level: number
  isHuasheng: boolean
  remark?: string
  updatedAt?: number
  createdAt?: number
}

export interface ListAccountsParams {
  page: number
  pageSize: number
  regionName?: string
  accountName?: string
  levelMin?: number
  levelMax?: number
  isHuasheng?: boolean | null
}

export interface ListAccountsResponse {
  items: CbgAccount[]
  total: number
}

export const listAccounts = async (params: ListAccountsParams): Promise<ListAccountsResponse> => {
  const resp = await request.get({
    url: '/cbg/accounts',
    params: {
      regionName: params.regionName,
      accountName: params.accountName,
      levelMin: params.levelMin,
      levelMax: params.levelMax,
      isHuasheng: params.isHuasheng,
      pageNo: params.page,
      pageSize: params.pageSize
    }
  })
  const list = (resp?.list || []) as CbgAccount[]
  const total = resp?.total || 0
  return { items: list, total }
}

export const createAccount = async (payload: Omit<CbgAccount, 'id' | 'createdAt' | 'updatedAt'>): Promise<CbgAccount> => {
  const resp = await request.post<CbgAccount>({
    url: '/cbg/accounts',
    data: payload
  })
  return resp
}

export const updateAccount = async (id: number, payload: Partial<CbgAccount>): Promise<CbgAccount> => {
  const resp = await request.put<CbgAccount>({
    url: `/cbg/accounts/${id}`,
    data: payload
  })
  return resp
}

export const deleteAccount = async (id: number): Promise<boolean> => {
  await request.delete({ url: `/cbg/accounts/${id}` })
  return true
}
