import { computed, type MaybeRefOrGetter, toValue } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Pets, PublicProfile } from '@/api/types'

export interface Fact {
  label: string
  value: string
}

export function petNames(
  pets: Pets[],
  comment: string | null,
  t: (key: string) => string,
): string[] {
  return pets.map((pet) => (pet === 'other' && comment ? comment : t(`profile.pets.${pet}`)))
}

export function useProfileFacts(profile: MaybeRefOrGetter<PublicProfile | null | undefined>) {
  const { t } = useI18n()

  const facts = computed<Fact[]>(() => {
    const user = toValue(profile)
    const tenant = user?.tenant

    if (tenant) {
      const items: (Fact | null)[] = [
        tenant.ageRange
          ? {
              label: t('profile.public.age'),
              value: t('profile.public.ageValue', { range: tenant.ageRange.replace('-', '–') }),
            }
          : null,
        {
          label: t('profile.public.household'),
          value: t(`profile.livingWith.${tenant.livingWith}`),
        },
        { label: t('profile.public.people'), value: String(tenant.peopleCount) },
        {
          label: t('profile.public.pets'),
          value:
            tenant.pets.length > 0
              ? petNames(tenant.pets, tenant.petsComment, t)
                  .map((pet, index) => (index === 0 ? pet : pet.toLowerCase()))
                  .join(', ')
              : t('profile.pets.none'),
        },
        { label: t('profile.public.smoking'), value: t(`profile.smoking.${tenant.smoking}`) },
        tenant.occupation
          ? {
              label: t('profile.public.occupation'),
              value: t(`profile.occupation.${tenant.occupation}`),
            }
          : null,
      ]
      return items.filter((item): item is Fact => item !== null)
    }

    const agent = user?.agent
    const items: (Fact | null)[] = [
      agent?.agency ? { label: t('profile.public.agency'), value: agent.agency } : null,
      agent?.experienceYears != null
        ? {
            label: t('profile.public.experience'),
            value: t('profile.public.experienceValue', { years: agent.experienceYears }),
          }
        : null,
    ]
    return items.filter((item): item is Fact => item !== null)
  })

  const about = computed(() => {
    const user = toValue(profile)
    return user?.tenant?.about ?? user?.agent?.about ?? null
  })

  return { facts, about }
}
