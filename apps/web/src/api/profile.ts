import { http } from './http'
import type { AgentProfile, Me, PublicProfile, TenantProfile } from './types'

export type TenantProfilePayload = Omit<TenantProfile, 'petsComment' | 'occupation' | 'about'> & {
  petsComment?: string
  occupation?: TenantProfile['occupation']
  about?: string
}

export type AgentProfilePayload = Pick<AgentProfile, 'name' | 'phone'> & {
  agency?: string
  experienceYears?: number
  about?: string
}

export type ProfilePayload = TenantProfilePayload | AgentProfilePayload

export const profileApi = {
  async me(): Promise<Me> {
    const { data } = await http.get<Me>('/me')
    return data
  },

  async save(payload: ProfilePayload): Promise<Me> {
    const { data } = await http.put<Me>('/me/profile', payload)
    return data
  },

  async uploadAvatar(file: File, onProgress?: (percent: number) => void): Promise<Me> {
    const form = new FormData()
    form.append('file', file)

    const { data } = await http.post<Me>('/me/avatar', form, {
      onUploadProgress: (event) => {
        if (event.total) {
          onProgress?.(Math.round((event.loaded / event.total) * 100))
        }
      },
    })
    return data
  },

  async removeAvatar(): Promise<Me> {
    const { data } = await http.delete<Me>('/me/avatar')
    return data
  },

  async publicProfile(id: string): Promise<PublicProfile> {
    const { data } = await http.get<PublicProfile>(`/users/${id}`)
    return data
  },
}
