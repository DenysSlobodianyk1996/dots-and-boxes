import { nextTick } from 'vue'
import { createRouter, createWebHistory, START_LOCATION } from 'vue-router'
import DotsAndBoxesGamePage from '@/pages/dots-and-boxes'
import HistoryPage from '@/pages/history'
import PrivacyPage from '@/pages/privacy'
import { DotsAndBoxesGame } from '@/models'
import { CURRENT_GAME, WELCOME_SEEN } from '@/static/storage-keys'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // one page owns the game and shows the screen for its address (WL-1..WL-3)
    { path: '/', name: 'welcome', component: DotsAndBoxesGamePage },
    { path: '/settings', name: 'settings', component: DotsAndBoxesGamePage },
    { path: '/game', name: 'game', component: DotsAndBoxesGamePage },
    // the in-app privacy screen (PV-2). Not /privacy: that folder is the static store page
    // (privacy/index.html), which the service worker serves itself (NOT_THE_APP_PAGES)
    {
      path: '/privacy-policy',
      name: 'privacy',
      component: PrivacyPage,
    },
    // the saved results, opened from the header on Welcome and Settings (HS-8)
    { path: '/history', name: 'history', component: HistoryPage },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

// whether this launch skipped Welcome and Welcome hasn't shown since (RP-5, RP-6, SP-7)
let welcomeSkipped = false

// A launch at / opens Settings once Start was pressed on Welcome (RP-1, RP-7, RP-9, WL-1). Only
// the first navigation: Home and Back still reach Welcome (RP-4). The first navigation replaces
// the address, so browser Back doesn't show Welcome. A launch with a saved game opens the game
// instead (Page.vue; RP-3), so Welcome wasn't skipped for Settings then (RP-5)
router.beforeEach((to, from) => {
  if (to.name === 'welcome') {
    if (from === START_LOCATION && hasSeenWelcome() && !hasSavedGame()) {
      welcomeSkipped = true
      return { name: 'settings' }
    }
    welcomeSkipped = false
  }
})

function hasSeenWelcome() {
  try {
    return localStorage.getItem(WELCOME_SEEN) !== null
  } catch {
    return false
  }
}

// whether a started game is saved, which the launch opens (Page.vue)
function hasSavedGame() {
  try {
    const saved = localStorage.getItem(CURRENT_GAME)
    return !!saved && new DotsAndBoxesGame(JSON.parse(saved)).isGameStarted
  } catch {
    return false
  }
}

/** Whether this launch skipped Welcome for Settings and Welcome hasn't shown since (RP-5, RP-6). */
export function isWelcomeSkipped() {
  return welcomeSkipped
}

// History's button and Back leave with the screen they're on, so focus moves to the new screen's
// heading, as Start and Home move it (WL-11, HS-9). Not when the app opens (WL-1)
router.afterEach(async (to, from, failure) => {
  if (failure || from === START_LOCATION) return
  if (to.name !== 'history' && from.name !== 'history') return
  await nextTick()
  document.querySelector<HTMLElement>('[data-screen-heading]')?.focus()
})

// the screens left with Back, browser Back or Android back for where they were opened from
// (PV-3, HS-9)
export const LEAVABLE_SCREENS: readonly string[] = ['privacy', 'history']

// back to the screen the privacy page or History was opened from, or to the start on a direct
// visit, which leads to the game when there is one (PV-3, WL-15, HS-9)
export function leaveScreen() {
  if (window.history.state?.back) router.back()
  else void router.push({ name: 'welcome' })
}

// Settings back to Welcome (Home, Back and Android back; WL-12, SP-6, SP-7): a step back in the
// browser history when Start opened Settings from Welcome, otherwise in place of Settings, so
// browser Back from Welcome never reopens Settings
export function backToWelcome() {
  const welcome = router.resolve({ name: 'welcome' }).fullPath
  if (window.history.state?.back === welcome) router.back()
  else void router.replace({ name: 'welcome' })
}

export default router
