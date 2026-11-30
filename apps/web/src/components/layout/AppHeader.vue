<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouterLink, useRouter } from 'vue-router'

import BaseButton from '@/components/ui/BaseButton.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import { homeFor } from '@/router/access'
import { useAuthStore } from '@/stores/auth'
import { useFeedStore } from '@/stores/feed'
import { useListingsStore } from '@/stores/listings'
import { useProfileStore } from '@/stores/profile'
import LanguageSwitcher from './LanguageSwitcher.vue'

const { t } = useI18n()
const auth = useAuthStore()
const profile = useProfileStore()
const listings = useListingsStore()
const feed = useFeedStore()
const router = useRouter()

async function logout(): Promise<void> {
  try {
    await auth.logout()
  } finally {
    profile.reset()
    listings.reset()
    feed.reset()
    await router.push({ name: 'home' })
  }
}
</script>

<template>
  <header class="header">
    <div class="container header__inner">
      <RouterLink class="logo" :to="{ name: 'home' }">
        <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
          <rect width="32" height="32" rx="8" fill="var(--color-primary)" />
          <path
            d="M8 16.5 16 9l8 7.5V24h-5v-5h-6v5H8z"
            fill="none"
            stroke="var(--color-on-primary)"
            stroke-width="2"
            stroke-linejoin="round"
          />
          <circle cx="22.5" cy="9.5" r="2.5" fill="var(--color-accent)" />
        </svg>
        <span class="logo__text">{{ t('app.name') }}</span>
      </RouterLink>

      <nav class="header__actions">
        <LanguageSwitcher />
        <template v-if="auth.user">
          <RouterLink class="header__link" :to="homeFor(auth.user.role)">
            {{ t('nav.cabinet') }}
          </RouterLink>
          <RouterLink class="header__cabinet" :to="{ name: 'profile' }" :title="t('nav.profile')">
            <UserAvatar :src="auth.user.avatarUrl" :size="36" />
            <span class="header__who">
              <span class="header__role">{{ t(`roles.${auth.user.role}`) }}</span>
              <span class="header__email">{{ auth.user.email }}</span>
            </span>
          </RouterLink>
          <BaseButton variant="secondary" @click="logout">{{ t('nav.logout') }}</BaseButton>
        </template>
        <template v-else-if="auth.initialized">
          <BaseButton variant="ghost" :to="{ name: 'login' }">{{ t('nav.login') }}</BaseButton>
          <BaseButton :to="{ name: 'register' }">{{ t('nav.register') }}</BaseButton>
        </template>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 10;
  border-bottom: 1px solid var(--color-border);
  background: rgb(255 255 255 / 92%);
  backdrop-filter: blur(8px);
}

.header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 64px;
}

.logo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
  font-size: var(--text-lg);
  font-weight: 800;
  letter-spacing: -0.01em;
  text-decoration: none;
}

.logo:hover {
  color: var(--color-text);
}

.header__actions {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.header__link {
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: 600;
  text-decoration: none;
}

.header__link:hover,
.header__link.router-link-active {
  color: var(--color-primary);
}

.header__cabinet {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
  text-decoration: none;
  line-height: 1.25;
}

.header__who {
  display: grid;
}

.header__role {
  color: var(--color-primary);
  font-size: var(--text-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.header__email {
  max-width: 220px;
  overflow: hidden;
  font-size: var(--text-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 640px) {
  .header__who {
    display: none;
  }

  .header__actions {
    gap: var(--space-2);
  }

  .header__actions :deep(.button) {
    min-height: 38px;
    padding-inline: var(--space-3);
    font-size: var(--text-sm);
  }
}

@media (max-width: 420px) {
  .logo__text {
    display: none;
  }
}
</style>
