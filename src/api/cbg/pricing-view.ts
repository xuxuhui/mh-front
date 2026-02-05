import request from '@/config/axios'

export interface PricingViewListing {
  listingId: number
  accountId: number
  regionName: string
  accountName: string
  slotNo: number
  petId: number
  petName: string
  skillCount: number
  hasSpecialSkill: boolean
  specialSkills: string[]
  listingPrice: number
  listingDate?: string
  aptitudeAttack?: number
  aptitudeDefense?: number
  growth?: number
}

export interface PricingViewGroup {
  petId: number
  petName: string
  skillCount: number
  hasSpecialSkill: boolean
  minListingPrice: number | null
  listings: PricingViewListing[]
}

export const fetchPricingView = async (): Promise<PricingViewGroup[]> => {
  const resp = await request.get<PricingViewGroup[]>({
    url: '/cbg/listings/pricing-view'
  })
  return resp
}
