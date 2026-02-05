import request from '@/config/axios'

export interface MonthlySaleSummary {
  month: number
  netAmount: number
  costAmount: number
  profit: number
  fee: number
  rechargeAmount?: number
}

export interface YearlySaleSummary {
  year: number
  months: MonthlySaleSummary[]
}

export const getYearlySaleSummary = async (year: number): Promise<YearlySaleSummary> => {
  const resp = await request.get<YearlySaleSummary>({
    url: '/cbg/sales/summary/yearly',
    params: { year }
  })
  return resp
}
