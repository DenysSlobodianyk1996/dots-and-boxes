import { describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { ANNA, BOHDAN, openGamePage, savedPlayer, startGame } from '@/test/game-page'

// The Capacitor App plugin, faked at the module boundary: it remembers the back-button listener so
// a test can press the Android back button, and records exitApp()
const app = vi.hoisted(() => ({
  backButton: null as (() => void) | null,
  exitApp: vi.fn(),
}))

vi.mock('@capacitor/app', () => ({
  App: {
    addListener: vi.fn(async (event: string, listener: () => void) => {
      if (event === 'backButton') app.backButton = listener
      return { remove: async () => {} }
    }),
    exitApp: app.exitApp,
  },
}))

// the in-app update check (AR-20) also starts with the native touches: Play has nothing new here
vi.mock('@capawesome/capacitor-app-update', () => ({
  AppUpdate: {
    addListener: vi.fn(async () => ({ remove: async () => {} })),
    getAppUpdateInfo: vi.fn(async () => ({ updateAvailability: 1 })),
  },
  AppUpdateAvailability: { UPDATE_AVAILABLE: 2 },
  FlexibleUpdateInstallStatus: { DOWNLOADED: 11 },
}))

vi.mock('@capacitor/status-bar', () => ({
  StatusBar: { setStyle: vi.fn(async () => {}), setBackgroundColor: vi.fn(async () => {}) },
  Style: { Dark: 'DARK', Light: 'LIGHT' },
}))

// starts the native touches the way main.ts does on Android, for the app mounted last
async function startNative() {
  app.backButton = null
  app.exitApp.mockClear()
  const { startNative } = await import('@/native')
  await startNative()
}

async function pressBack() {
  if (!app.backButton) throw new Error('No back-button listener')
  app.backButton()
  await flushPromises()
}

describe('Android back button (AR-3)', () => {
  it('closes the language menu first, and nothing else', async () => {
    const page = await startGame()
    await page.click('Stop')
    await page.openRules()
    await page.clickLanguageButton()
    await startNative()

    await pressBack()

    expect(page.languageMenu()).toBeNull()
    expect(page.languageFocus()).toBe('button')
    expect(page.isRulesOpen()).toBe(true)
    expect(page.dialog.exists()).toBe(true)
    expect(app.exitApp).not.toHaveBeenCalled()
  })

  it('closes the rules panel first, and nothing else', async () => {
    const page = await startGame()
    await page.click('Stop')
    await page.openRules()
    await startNative()

    await pressBack()

    expect(page.isRulesOpen()).toBe(false)
    expect(page.dialog.exists()).toBe(true)
    expect(app.exitApp).not.toHaveBeenCalled()
  })

  it('closes the Stop dialog when the rules panel is closed, and the game goes on', async () => {
    const page = await startGame()
    await page.click('Stop')
    await startNative()

    await pressBack()

    expect(page.dialog.exists()).toBe(false)
    expect(page.isResultShown).toBe(false)
    expect(app.exitApp).not.toHaveBeenCalled()
  })

  it('goes from Settings to Welcome instead of leaving, keeping the draft (SP-7)', async () => {
    const page = await openGamePage({ onWelcome: true })
    await page.clickStart()
    await page.input('player1.name').setValue('Anna')
    await startNative()

    // a step back in the browser history, which jsdom delivers some tasks later (SP-6)
    await page.afterNavigation(pressBack)

    expect(page.isWelcomeShown).toBe(true)
    expect(page.focusedHeading()).toBe('Welcome to Dots and Boxes')
    expect(app.exitApp).not.toHaveBeenCalled()
    await page.clickStart()
    expect(page.input('player1.name').element.value).toBe('Anna')
  })

  it('leaves the app from a Settings the launch skipped Welcome for (RP-5, SP-7)', async () => {
    const page = await openGamePage({ onWelcome: true, storage: { WELCOME_SEEN: 'true' } })
    await startNative()

    await pressBack()

    expect(page.isSetupShown).toBe(true)
    expect(app.exitApp).toHaveBeenCalledOnce()
  })

  it('goes from Settings to Welcome when the launch opened a saved game, not Settings (RP-3, RP-5, SP-7)', async () => {
    const page = await openGamePage({
      onWelcome: true,
      storage: {
        WELCOME_SEEN: 'true',
        CURRENT_GAME: {
          player1: savedPlayer(ANNA),
          player2: savedPlayer(BOHDAN),
          size: 2,
          currentPlayerName: ANNA.name,
          status: 'playing',
        },
      },
    })
    expect(page.path).toBe('/game')
    await page.stopGame()
    await page.openSettings()
    await startNative()

    await page.afterNavigation(pressBack)

    expect(page.isWelcomeShown).toBe(true)
    expect(app.exitApp).not.toHaveBeenCalled()
  })

  it('goes to Welcome again once Welcome was shown after the skip (RP-6, SP-7)', async () => {
    const page = await openGamePage({ onWelcome: true, storage: { WELCOME_SEEN: 'true' } })
    await page.clickHome()
    await page.clickStart()
    await startNative()

    await page.afterNavigation(pressBack)

    expect(page.isWelcomeShown).toBe(true)
    expect(app.exitApp).not.toHaveBeenCalled()
  })

  it('leaves the app from Welcome (SP-7)', async () => {
    const page = await openGamePage({ onWelcome: true })
    await startNative()

    await pressBack()

    expect(page.isWelcomeShown).toBe(true)
    expect(app.exitApp).toHaveBeenCalledOnce()
  })

  it('leaves the app when neither is open', async () => {
    const page = await startGame()
    await startNative()

    await pressBack()

    expect(page.isRulesOpen()).toBe(false)
    expect(app.exitApp).toHaveBeenCalledOnce()
  })

  it('goes from the privacy screen back to the game instead of leaving (PV-3)', async () => {
    const page = await openGamePage()
    await page.openPrivacy()
    await startNative()

    await page.afterNavigation(pressBack)

    expect(page.privacyScreen()).toBeNull()
    expect(page.footerLinks()?.map((link) => link.text)).toEqual(['Privacy', 'Contact'])
    expect(app.exitApp).not.toHaveBeenCalled()
  })

  it('goes from History back to where it was opened instead of leaving (HS-9, RP-17)', async () => {
    const page = await openGamePage({ path: '/settings' })
    await page.openHistory()
    await startNative()

    await page.afterNavigation(pressBack)

    expect(page.historyScreen()).toBeNull()
    expect(page.path).toBe('/settings')
    expect(app.exitApp).not.toHaveBeenCalled()
  })
})
