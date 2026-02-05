import request from '@/config/axios'

export interface SpecialSkill {
  id: number
  name: string
  iconUrl?: string
  enabled: boolean
}

export const listSpecialSkills = async (enabled?: boolean): Promise<SpecialSkill[]> => {
  const resp = await request.get<SpecialSkill[]>({
    url: '/cbg/special-skills',
    params: enabled === undefined ? {} : { enabled }
  })
  return resp
}
