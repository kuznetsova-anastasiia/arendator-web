import { createRouter, createWebHistory, type RouteLocationNormalizedLoaded } from 'vue-router'

import { i18n } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import './meta'
import { resolveAccess } from './access'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    }

    if (to.path === from.path && to.query.page === from.query.page) {
      return false
    }

    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: { titleKey: 'titles.home' },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/auth/RegisterView.vue'),
      meta: { titleKey: 'titles.register', guestOnly: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { titleKey: 'titles.login', guestOnly: true },
    },
    {
      path: '/check-email',
      name: 'check-email',
      component: () => import('@/views/auth/CheckEmailView.vue'),
      meta: { titleKey: 'titles.checkEmail', guestOnly: true },
    },
    {
      path: '/verify-email',
      name: 'verify-email',
      component: () => import('@/views/auth/VerifyEmailView.vue'),
      meta: { titleKey: 'titles.verifyEmail' },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('@/views/auth/ForgotPasswordView.vue'),
      meta: { titleKey: 'titles.forgotPassword', guestOnly: true },
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: () => import('@/views/auth/ResetPasswordView.vue'),
      meta: { titleKey: 'titles.resetPassword', guestOnly: true },
    },
    {
      path: '/my-requests',
      name: 'my-requests',
      component: () => import('@/views/app/MyRequestsView.vue'),
      meta: { titleKey: 'titles.myRequests', roles: ['tenant'] },
    },
    {
      path: '/my-requests/new',
      name: 'listing-new',
      component: () => import('@/views/listings/ListingFormView.vue'),
      meta: { titleKey: 'titles.listingNew', roles: ['tenant'] },
    },
    {
      path: '/my-requests/:id/edit',
      name: 'listing-edit',
      component: () => import('@/views/listings/ListingFormView.vue'),
      meta: { titleKey: 'titles.listingEdit', roles: ['tenant'] },
    },
    {
      path: '/listings/:id',
      name: 'listing',
      component: () => import('@/views/listings/ListingDetailView.vue'),
      meta: { titleKey: 'titles.listing', requiresAuth: true },
    },
    {
      path: '/feed',
      name: 'feed',
      component: () => import('@/views/app/FeedView.vue'),
      meta: { titleKey: 'titles.feed', roles: ['realtor', 'owner'] },
    },
    {
      path: '/onboarding',
      name: 'onboarding',
      component: () => import('@/views/profile/OnboardingView.vue'),
      meta: { titleKey: 'titles.onboarding', requiresAuth: true, onboarding: true },
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('@/views/profile/ProfileView.vue'),
      meta: { titleKey: 'titles.profile', requiresAuth: true },
    },
    {
      path: '/users/:id',
      name: 'public-profile',
      component: () => import('@/views/profile/PublicProfileView.vue'),
      meta: { titleKey: 'titles.publicProfile', requiresAuth: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { titleKey: 'titles.notFound' },
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.init()
  return resolveAccess(to, {
    isAuthenticated: auth.isAuthenticated,
    role: auth.role,
    onboardingCompleted: auth.user?.onboardingCompleted,
  })
})

export function applyTitle(route: RouteLocationNormalizedLoaded): void {
  const appName = i18n.global.t('app.name')
  document.title = route.meta.titleKey
    ? `${i18n.global.t(route.meta.titleKey)} · ${appName}`
    : appName
}

router.afterEach(applyTitle)

export default router
