import request from '@/config/axios'

export interface RechargeRecord {
  id: number
  rechargeDate: string
  amount: number
  remark?: string
  createdAt: string
}

export interface RechargePageResp {
  list: RechargeRecord[]
  total: number
}

export const createRecharge = async (data: Omit<RechargeRecord, 'id' | 'createdAt'>) => {
  const resp = await request.post<RechargeRecord>({
    url: '/cbg/recharge',
    data
  })
  return resp
}

export const updateRecharge = async (id: number, data: Omit<RechargeRecord, 'id' | 'createdAt'>) => {
  const resp = await request.put<RechargeRecord>({
    url: `/cbg/recharge/${id}`,
    data
  })
  return resp
}

export const deleteRecharge = async (id: number) => {
  await request.delete({ url: `/cbg/recharge/${id}` })
  return true
}

export const pageRecharge = async (params: { startDate?: string; endDate?: string; pageNo: number; pageSize: number }) => {
  const resp = await request.get<RechargePageResp>({
    url: '/cbg/recharge/page',
    params
  })
  return resp
}
