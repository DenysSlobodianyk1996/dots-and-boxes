import { describe, expect, it } from 'vitest'
import { ANNA, BOHDAN, openGamePage, startGame, type DotPosition } from '@/test/game-page'

// a whole 2x2 game, Anna first: eight lines that close nothing, then Anna closes two squares,
// draws a line that closes nothing, and Bohdan closes the other two (TR-1)
const FULL_GAME_DRAW: [DotPosition, DotPosition][] = [
  [
    [0, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 0],
  ],
  [
    [1, 0],
    [2, 0],
  ],
  [
    [2, 0],
    [2, 1],
  ],
  [
    [0, 1],
    [1, 1],
  ],
  [
    [1, 1],
    [2, 1],
  ],
  [
    [1, 1],
    [1, 2],
  ],
  [
    [1, 2],
    [0, 2],
  ],
  [
    [1, 0],
    [1, 1],
  ], // Anna closes squares 0,0 and 1,0 and draws again
  [
    [1, 2],
    [2, 2],
  ], // Anna, closes nothing: Bohdan's turn
  [
    [0, 2],
    [0, 1],
  ], // Bohdan closes square 0,1 and draws again
  [
    [2, 1],
    [2, 2],
  ], // Bohdan closes square 1,1
]

// Bohdan closes the top-left square and draws again (TR-1)
const BOHDAN_OWNS_ONE: [DotPosition, DotPosition][] = [
  [
    [0, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 0],
  ],
  [
    [0, 1],
    [1, 1],
  ],
  [
    [1, 0],
    [1, 1],
  ],
]

// Anna against Bohdan on 2x2, Anna first
const TWO_PLAYERS_2X2 = {
  mode: 'twoPlayers',
  player1: ANNA,
  player2: BOHDAN,
  size: 2,
  first: 1,
} as const

describe("History from a finished game's result panel (RP-11..RP-15)", () => {
  it('offers History under Rematch and Settings on a finished game (RP-11)', async () => {
    const page = await startGame()
    await page.stopGame()

    expect(page.resultButtons()).toEqual([
      { label: 'Rematch', shownInFull: true },
      { label: 'Settings', shownInFull: true },
      { label: 'History', shownInFull: true },
    ])
  })

  it.each([
    ['uk', 'Історія'],
    ['de', 'Verlauf'],
    ['fr', 'Historique'],
    ['it', 'Cronologia'],
    ['es', 'Historial'],
  ] as const)('names it as the History screen in %s (RP-15)', async (locale, label) => {
    const page = await startGame()
    await page.stopGame()

    await page.switchLanguage(locale)

    expect(page.resultButtons()[2]).toEqual({ label, shownInFull: true })
  })

  it('opens History with the just-finished game on top and expanded (RP-12)', async () => {
    const page = await startGame()
    await page.drawLines(BOHDAN_OWNS_ONE)
    await page.stopGame()
    await page.openSettings()
    await page.submitSetup(TWO_PLAYERS_2X2)
    await page.drawLines(FULL_GAME_DRAW)

    await page.openHistoryFromResult()

    const rows = page.historyScreen()?.rows
    expect(rows).toHaveLength(2)
    expect(rows?.[0]).toEqual(expect.objectContaining({ score: '2 : 2', draw: 'Draw' }))
    expect(page.expandedHistoryResult()).toBe(0)
    expect(page.expandedHistoryContent()).toEqual(
      expect.objectContaining({ headline: 'Draw', buttons: [], lineCount: 12 }),
    )
  })

  it('clears the finished game, so a relaunch opens no game (RP-13)', async () => {
    const page = await startGame()
    await page.drawLines(FULL_GAME_DRAW)

    await page.openHistoryFromResult()
    const relaunched = await page.reload()

    expect(relaunched.isResultShown).toBe(false)
    expect(relaunched.lineCount).toBe(0)
    expect(relaunched.isWelcomeShown || relaunched.isSetupShown).toBe(true)
  })

  it('shows History at /history in place of /game, so Back skips the game (RP-14)', async () => {
    const page = await openGamePage({ onWelcome: true })
    await page.clickStart()
    await page.submitSetup(TWO_PLAYERS_2X2)
    await page.drawLines(FULL_GAME_DRAW)
    expect(page.path).toBe('/game')

    await page.openHistoryFromResult()

    expect(page.path).toBe('/history')
    expect(page.previousPath).not.toBeNull()
    expect(page.previousPath).not.toBe('/game')

    await page.afterNavigation(() => window.history.back())

    expect(page.historyScreen()).toBeNull()
    expect(page.path).not.toBe('/game')
    expect(page.isResultShown).toBe(false)
  })

  it.each([
    ['a launch that skipped Welcome', { onWelcome: true, storage: { WELCOME_SEEN: 'true' } }],
    ['a launch on Welcome, then Start', { onWelcome: true }],
  ] as const)(
    'steps back from History to Settings, the screen before the game, after %s (RP-14, END-10)',
    async (launch, options) => {
      const page = await openGamePage(options)
      if (launch.includes('Start')) await page.clickStart()
      await page.submitSetup(TWO_PLAYERS_2X2)
      await page.drawLines(FULL_GAME_DRAW)
      await page.openHistoryFromResult()
      expect(page.previousPath).toBe('/settings')

      await page.afterNavigation(() => window.history.back())

      expect(page.historyScreen()).toBeNull()
      expect(page.isSetupShown).toBe(true)
      expect(page.path).toBe('/settings')
    },
  )

  it("opens Settings with History's Settings button (RP-16)", async () => {
    const page = await startGame()
    await page.drawLines(FULL_GAME_DRAW)
    await page.openHistoryFromResult()

    await page.openSettingsFromHistory()

    expect(page.historyScreen()).toBeNull()
    expect(page.isResultShown).toBe(false)
    expect(page.isSetupShown).toBe(true)
    expect(page.path).toBe('/settings')
  })
})
