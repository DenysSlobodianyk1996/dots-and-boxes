import { describe, expect, it, vi } from 'vitest'
import { ANNA, BOHDAN, openGamePage, savedPlayer } from '@/test/game-page'

const seen = { WELCOME_SEEN: 'true' }

// A player who pressed Start once skips Welcome on later launches at / (RP-1..RP-10)
describe('Returning players', () => {
  it('opens Welcome until Start is pressed, then Settings at /settings (RP-1, RP-2, RP-7)', async () => {
    let page = await openGamePage({ onWelcome: true })
    expect(page.isWelcomeShown).toBe(true)

    page = await page.reload({ onWelcome: true })
    expect(page.isWelcomeShown).toBe(true)

    await page.clickStart()
    page = await page.reload({ onWelcome: true })

    expect(page.isWelcomeShown).toBe(false)
    expect(page.isSetupShown).toBe(true)
    expect(page.path).toBe('/settings')
    expect(page.canGoBack).toBe(false)
  })

  it('still opens a saved game (RP-3)', async () => {
    const savedGame = {
      player1: savedPlayer(ANNA),
      player2: savedPlayer(BOHDAN),
      size: 2,
      currentPlayerName: ANNA.name,
      status: 'playing',
    }
    const page = await openGamePage({
      onWelcome: true,
      storage: { ...seen, CURRENT_GAME: savedGame },
    })

    expect(page.path).toBe('/game')
    expect(page.isWelcomeShown).toBe(false)
  })

  it.each(['/settings', '/history', '/privacy-policy'])(
    'opens %s as it is (RP-9)',
    async (path) => {
      const page = await openGamePage({ path, storage: seen })

      expect(page.path).toBe(path)
    },
  )

  it('shows Welcome with Home and with Back from the skipped-to Settings (RP-4)', async () => {
    const page = await openGamePage({ onWelcome: true, storage: seen })

    await page.clickHome()
    expect(page.isWelcomeShown).toBe(true)
    expect(page.path).toBe('/')

    await page.clickStart()
    await page.clickSetupBack()
    expect(page.isWelcomeShown).toBe(true)
    expect(page.path).toBe('/')
  })

  it('opens Welcome on the first launch after the update (RP-10)', async () => {
    const page = await openGamePage({ onWelcome: true, storage: { GAME_MODE: 'computer' } })

    expect(page.isWelcomeShown).toBe(true)
  })

  it('opens Settings on Start even when the device refuses to save (RP-1, WL-11)', async () => {
    const page = await openGamePage({ onWelcome: true })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    await page.clickStart()

    expect(page.isSetupShown).toBe(true)
    expect(page.path).toBe('/settings')
  })
})
