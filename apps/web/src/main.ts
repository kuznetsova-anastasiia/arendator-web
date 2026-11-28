import './styles/main.css'

import { createPinia } from 'pinia'
import { createApp, watch } from 'vue'

import { configureAuthHandlers } from './api/http'
import App from './App.vue'
import { i18n } from './i18n'
import router, { applyTitle } from './router'
import { useAuthStore } from './stores/auth'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(i18n)

const auth = useAuthStore(pinia)

configureAuthHandlers({
  refresh: () => auth.refreshSession(),
  onSessionExpired: () => {
    auth.clearSession()
    void router.push({
      name: 'login',
      query: { redirect: router.currentRoute.value.fullPath },
    })
  },
})

document.documentElement.lang = i18n.global.locale.value

watch(i18n.global.locale, () => applyTitle(router.currentRoute.value))

app.use(router)
app.mount('#app')
