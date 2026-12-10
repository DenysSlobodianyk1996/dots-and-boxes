import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ANNA,
  BOHDAN,
  openGamePage,
  startComputerGame,
  startGame,
  stubReducedMotion,
  stubScreen,
  watchHistoryScrolls,
  type DotPosition,
} from '@/test/game-page'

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

// the game's clock: only Date is faked, so the page's own timers keep running
function setClock(date: Date) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(date)
}

afterEach(() => {
  vi.useRealTimers()
})

// a result as History saved it, from a drawn 2x2 game, with the app closed again
async function savedResult(): Promise<{ id: string; endedAt: string; game: object }> {
  const page = await startGame()
  await page.drawLines(FULL_GAME_DRAW)
  const [entry] = JSON.parse(localStorage.getItem('GAME_HISTORY')!)
  page.wrapper.unmount()
  localStorage.clear()
  return entry
}

describe('game history', () => {
  it('saves a completed game and lists it on History, opened from Settings (HS-1, HS-8, HS-12)', async () => {
    setClock(new Date(2026, 2, 5, 14, 30))
    const page = await startGame()
    await page.drawLines(FULL_GAME_DRAW)
    await page.openSettings()

    await page.openHistory()

    expect(page.historyScreen()).toEqual({
      title: 'History',
      subtitle: 'The last 20 games are kept.',
      settings: 'Settings',
      empty: null,
      rows: [
        {
          date: 'Mar 5, 2026, 2:30 PM',
          player1: { name: 'Anna', color: 'coral', trophy: false, robot: false },
          score: '2 : 2',
          player2: { name: 'Bohdan', color: 'sky', trophy: false, robot: false },
          draw: 'Draw',
          size: '2 × 2',
          opponent: null,
          stopped: null,
        },
      ],
    })
  })

  it('saves a stopped game with its winner and the Stopped tag (HS-1, HS-12)', async () => {
    const page = await startGame()
    await page.drawLines(BOHDAN_OWNS_ONE)
    await page.stopGame()
    await page.openSettings()

    await page.openHistory()

    expect(page.historyScreen()?.rows).toEqual([
      expect.objectContaining({
        player1: { name: 'Anna', color: 'coral', trophy: false, robot: false },
        score: '0 : 1',
        player2: { name: 'Bohdan', color: 'sky', trophy: true, robot: false },
        draw: null,
        stopped: 'Stopped',
      }),
    ])
  })

  it('leaves out a game stopped before any line (HS-2) and says History is empty (HS-10)', async () => {
    const page = await startGame()
    await page.stopGame()
    await page.openSettings()

    await page.openHistory()

    expect(page.historyScreen()).toEqual({
      title: 'History',
      subtitle: 'The last 20 games are kept.',
      settings: 'Settings',
      empty: 'Finished games will appear here.',
      rows: [],
    })
  })

  it('keeps each Rematch as its own result, newest first, and only the last 20 (HS-3, HS-4, HS-11)', async () => {
    setClock(new Date(2026, 0, 1, 12, 0))
    const page = await startGame()
    for (let day = 1; day <= 21; day++) {
      vi.setSystemTime(new Date(2026, 0, day, 12, 0))
      await page.drawLine([0, 0], [0, 1])
      await page.stopGame()
      if (day < 21) await page.rematch()
    }
    await page.openSettings()

    await page.openHistory()

    const dates = page.historyScreen()!.rows.map((row) => row.date)
    expect(dates).toHaveLength(20)
    expect(dates[0]).toBe('Jan 21, 2026, 12:00 PM')
    expect(dates[19]).toBe('Jan 2, 2026, 12:00 PM')
  })

  it('does not save a finished game again when it is reopened (HS-5, HS-6)', async () => {
    const first = await startGame()
    await first.drawLines(FULL_GAME_DRAW)

    const page = await first.reload()
    expect(page.isResultShown).toBe(true)
    await page.openSettings()
    await page.openHistory()

    expect(page.historyScreen()?.rows).toHaveLength(1)
  })

  it.each([
    ['unreadable', 'not json'],
    ['not a list', '{"id":"x"}'],
  ])('reads %s saved history as empty, and the game goes on (HS-6)', async (_, saved) => {
    const page = await openGamePage({ storage: { GAME_HISTORY: saved } })
    await page.openHistory()
    expect(page.historyScreen()?.empty).toBe('Finished games will appear here.')
    await page.openSettingsFromHistory()

    await page.submitSetup({
      mode: 'twoPlayers',
      player1: ANNA,
      player2: BOHDAN,
      size: 2,
      first: 1,
    })
    await page.drawLines(FULL_GAME_DRAW)
    await page.openSettings()
    await page.openHistory()

    expect(page.historyScreen()?.rows).toHaveLength(1)
  })

  it('leaves out saved results that are not a finished game (HS-6)', async () => {
    const result = await savedResult()
    const page = await openGamePage({
      storage: {
        GAME_HISTORY: [
          { id: 'empty', endedAt: result.endedAt, game: {} },
          { id: 'playing', endedAt: result.endedAt, game: { ...result.game, status: 'playing' } },
          result,
        ],
      },
    })

    await page.openHistory()

    expect(page.historyScreen()?.rows).toHaveLength(1)
  })

  it('drops unreadable saved results instead of counting them toward the 20 (HS-3, HS-6)', async () => {
    const result = await savedResult()
    const broken = [{ id: 'no date' }, { id: 'no game', endedAt: result.endedAt }, 'junk']
    const kept = Array.from({ length: 19 }, (_, n) => ({ ...result, id: `kept-${n}` }))
    const first = await openGamePage({ storage: { GAME_HISTORY: [...broken, ...kept] } })
    await first.submitSetup({
      mode: 'twoPlayers',
      player1: ANNA,
      player2: BOHDAN,
      size: 2,
      first: 1,
    })
    await first.drawLines(FULL_GAME_DRAW)

    const page = await first.reload()
    await page.openSettings()
    await page.openHistory()

    expect(page.historyScreen()?.rows).toHaveLength(20)
  })

  it('finishes the game even when the history cannot be saved (HS-6)', async () => {
    const setItem = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (key === 'GAME_HISTORY') throw new DOMException('Full', 'QuotaExceededError')
      setItem.call(this, key, value)
    })
    const page = await startGame()

    await page.drawLines(FULL_GAME_DRAW)

    expect(page.resultHeadline()).toBe('Draw')
  })

  it('shows a computer game with its translated name, robot and difficulty (HS-12, HS-13)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const page = await startComputerGame({ difficulty: 'normal', first: 1 })
    await page.drawAnyLine()
    await page.waitForComputer()
    await page.stopGame()
    await page.openSettings()

    await page.openHistory()

    expect(page.historyScreen()?.rows).toEqual([
      expect.objectContaining({
        player1: { name: 'Anna', color: 'coral', trophy: false, robot: false },
        score: '0 : 0',
        player2: expect.objectContaining({ name: 'Computer', robot: true }),
        draw: 'Draw',
        opponent: 'vs Computer · Normal',
        stopped: 'Stopped',
      }),
    ])
  })
})

describe('opening History', () => {
  it('has a history button on Welcome and Settings, after Home (HS-8)', async () => {
    const page = await openGamePage({ onWelcome: true })
    expect(page.headerButtonLabels()).toEqual([
      'History',
      'Dark theme',
      'Rules',
      'Language: English',
    ])

    await page.clickStart()

    expect(page.headerButtonLabels()).toEqual([
      'Home',
      'History',
      'Dark theme',
      'Rules',
      'Language: English',
    ])
  })

  it.each([
    ['Welcome', '/'],
    ['Settings', '/settings'],
  ])(
    "moves focus to History's heading, then to Settings' on History's Settings button, opened on %s (WL-11, HS-9, RP-16)",
    async (_, path) => {
      const page = await openGamePage({ path })

      await page.openHistory()
      expect(page.focusedHeading()).toBe('History')

      await page.openSettingsFromHistory()
      expect(page.focusedHeading()).toBe('Settings')
    },
  )

  it("moves focus back to the screen's heading on the browser Back button (WL-11, HS-9)", async () => {
    const page = await openGamePage({ path: '/settings' })
    await page.openHistory()

    await page.afterNavigation(() => window.history.back())

    expect(page.focusedHeading()).toBe('Settings')
  })

  it('leaves focus alone when the app opens on History (WL-1)', async () => {
    const page = await openGamePage({ path: '/history' })

    expect(page.focusedHeading()).toBeNull()
  })

  it('has no history button on the game screen or on History itself (HS-8)', async () => {
    const page = await startGame()
    expect(page.historyButtonLabel()).toBeNull()

    await page.drawLines(FULL_GAME_DRAW)
    expect(page.historyButtonLabel()).toBeNull()

    await page.openSettings()
    await page.openHistory()
    expect(page.historyButtonLabel()).toBeNull()
  })

  it("hides the game's name on narrow phones on Settings only, keeping it for screen readers (HS-23)", async () => {
    const page = await openGamePage({ onWelcome: true })
    expect(page.headerTitleShown()).toEqual({ text: 'Dots and Boxes', hiddenBelow: null })

    await page.clickStart()

    expect(page.headerTitleShown()).toEqual({ text: 'Dots and Boxes', hiddenBelow: 360 })
  })

  it.each([
    ['Welcome', '/'],
    ['Settings', '/settings'],
    ['the address', '/history'],
  ])(
    "opens Settings with History's Settings button, opened from %s (HS-9, RP-16)",
    async (_, path) => {
      const page = await openGamePage({ path })
      if (path !== '/history') await page.openHistory()
      expect(page.path).toBe('/history')

      await page.openSettingsFromHistory()

      expect(page.historyScreen()).toBeNull()
      expect(page.isSetupShown).toBe(true)
      expect(page.path).toBe('/settings')
    },
  )

  it('still steps back to Welcome with the browser Back button (HS-9, RP-17)', async () => {
    const page = await openGamePage({ path: '/' })
    await page.openHistory()

    await page.afterNavigation(() => window.history.back())

    expect(page.historyScreen()).toBeNull()
    expect(page.isWelcomeShown).toBe(true)
    expect(page.path).toBe('/')
  })

  it('goes back with the browser Back button (HS-9)', async () => {
    const page = await openGamePage({ path: '/settings' })
    await page.openHistory()

    await page.afterNavigation(() => window.history.back())

    expect(page.historyScreen()).toBeNull()
    expect(page.path).toBe('/settings')
  })

  it("steps back to the Settings it was opened from with History's Settings button, so Home's step back from Settings still leaves no way forward to it (HS-9, RP-16, SP-6)", async () => {
    const page = await openGamePage({ onWelcome: true })
    await page.clickStart()
    await page.openHistory()

    await page.openSettingsFromHistory()
    expect(page.isSetupShown).toBe(true)
    expect(page.focusedHeading()).toBe('Settings')
    expect(page.previousPath).toBe('/')

    await page.clickHome()
    expect(page.isWelcomeShown).toBe(true)
    expect(page.canGoBack).toBe(false)
  })
})

describe('History in every language (HS-21)', () => {
  it.each([
    [
      'en',
      'History',
      'The last 20 games are kept.',
      'Settings',
      'Finished games will appear here.',
    ],
    [
      'uk',
      'Історія',
      'Зберігаються останні 20 ігор.',
      'Налаштування',
      'Тут з’являться завершені ігри.',
    ],
    [
      'de',
      'Verlauf',
      'Die letzten 20 Spiele werden gespeichert.',
      'Einstellungen',
      'Beendete Spiele erscheinen hier.',
    ],
    [
      'fr',
      'Historique',
      'Les 20 dernières parties sont conservées.',
      'Paramètres',
      'Les parties terminées apparaîtront ici.',
    ],
    [
      'it',
      'Cronologia',
      'Vengono conservate le ultime 20 partite.',
      'Impostazioni',
      'Le partite finite appariranno qui.',
    ],
    [
      'es',
      'Historial',
      'Se guardan las últimas 20 partidas.',
      'Ajustes',
      'Las partidas terminadas aparecerán aquí.',
    ],
  ] as const)('%s', async (locale, title, subtitle, settings, empty) => {
    const page = await openGamePage()
    await page.switchLanguage(locale)
    // the button is named as the screen it opens (HS-8)
    expect(page.historyButtonLabel()).toBe(title)

    await page.openHistory()

    expect(page.historyScreen()).toEqual({ title, subtitle, settings, empty, rows: [] })
  })

  it('shows the rows in the language too (HS-12, HS-13)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    vi.setSystemTime(new Date(2026, 2, 5, 14, 30))
    const page = await startComputerGame({ difficulty: 'easy', first: 1 })
    await page.drawAnyLine()
    await page.waitForComputer()
    await page.stopGame()
    await page.openSettings()
    await page.switchLanguage('uk')

    await page.openHistory()

    expect(page.historyScreen()?.rows).toEqual([
      expect.objectContaining({
        date: '5 бер. 2026 р., 14:30',
        player2: expect.objectContaining({ name: 'Комп’ютер', robot: true }),
        draw: 'Нічия',
        size: '2 × 2',
        opponent: 'проти комп’ютера · Легко',
        stopped: 'Зупинено',
      }),
    ])
  })
})

describe('viewing a result', () => {
  // two results: a 2x2 draw, then a stopped game Bohdan leads by one square
  async function twoResults() {
    const page = await startGame()
    await page.drawLines(FULL_GAME_DRAW)
    await page.rematch()
    await page.drawLines(BOHDAN_OWNS_ONE)
    await page.stopGame()
    await page.openSettings()
    await page.openHistory()
    return page
  }

  it('expands the newest result on open, its board read-only with its result, in a region named by its header (HS-16, HS-17, HS-25, HS-33)', async () => {
    setClock(new Date(2026, 2, 5, 14, 30))
    const page = await twoResults()

    expect(page.expandedHistoryResult()).toBe(0)
    expect(page.expandedHistoryContent()).toEqual({
      name: expect.stringContaining('Mar 5, 2026, 2:30 PM'),
      namedByExpandedHeader: true,
      controlledByExpandedHeader: true,
      headline: 'Bohdan wins',
      card: { icon: 'trophy', score: '1 : 0', entrance: 'motion-safe' },
      reason: 'The game was stopped.',
      buttons: [],
      lineCount: 4,
      locked: true,
    })
    expect(page.square([0, 0])).toEqual({ initial: 'B', color: 'rgb(79, 147, 209)' })
  })

  it('expands the newest result again after leaving History with none expanded (HS-25)', async () => {
    stubReducedMotion()
    const page = await twoResults()
    await page.toggleHistoryResult(0)
    expect(page.expandedHistoryResult()).toBeNull()

    await page.openSettingsFromHistory()
    await page.openHistory()

    expect(page.expandedHistoryResult()).toBe(0)
  })

  it("expands a tapped result's board and result and collapses the other; its board ignores clicks (HS-16, HS-17, HS-24, HS-26)", async () => {
    stubReducedMotion()
    const page = await twoResults()

    await page.toggleHistoryResult(1)

    expect(page.expandedHistoryResult()).toBe(1)
    expect(page.expandedHistoryContent()).toEqual(
      expect.objectContaining({
        namedByExpandedHeader: true,
        controlledByExpandedHeader: true,
        headline: 'Draw',
        card: { icon: null, score: '2 : 2', entrance: 'motion-safe' },
        reason: 'All squares are filled.',
        buttons: [],
        lineCount: 12,
        locked: true,
      }),
    )
    expect(page.square([1, 0])).toEqual({ initial: 'A', color: 'rgb(232, 115, 90)' })
    expect(page.line([0, 0], [0, 1])).toEqual({ color: 'rgb(232, 115, 90)' })

    await page.clickDot([0, 0])
    expect(page.expandedHistoryContent()?.locked).toBe(true)
    expect(page.dotsIn('selected')).toEqual([])
  })

  it('collapses the expanded result when its header is tapped, leaving none expanded (HS-28)', async () => {
    stubReducedMotion()
    const page = await twoResults()

    await page.toggleHistoryResult(0)

    expect(page.expandedHistoryResult()).toBeNull()
    expect(page.expandedHistoryContent()).toBeNull()
  })

  it("points only the expanded header's aria-controls at its content, as only that content is rendered (HS-33)", async () => {
    stubReducedMotion()
    const page = await twoResults()
    expect(page.historyHeaderControls()).toEqual(['content', null])

    await page.toggleHistoryResult(1)
    expect(page.historyHeaderControls()).toEqual([null, 'content'])

    await page.toggleHistoryResult(1)
    expect(page.historyHeaderControls()).toEqual([null, null])
  })

  it('switches instantly and scrolls without animation when the device asks for reduced motion (HS-29, HS-30)', async () => {
    stubReducedMotion()
    const scrolls = watchHistoryScrolls()
    const page = await twoResults()

    await page.toggleHistoryResult(1)

    expect(page.expandedHistoryResult()).toBe(1)
    expect(scrolls).toEqual(['auto'])
    expect(page.focusedHistoryResult()).toBe(1)
  })

  it('fits a 10 × 10 board inside the expanded result card on a 320 px phone (HS-31, RP-18)', async () => {
    stubScreen({ width: 320, sideBySide: false })
    const page = await startGame({ size: 10 })
    await page.drawLine([0, 0], [0, 1])
    await page.stopGame()
    await page.openSettings()

    await page.openHistory()

    // 320 px less the shell's 8 px gutters, then the card's 1 px outline and 12 px padding on
    // each side: 278 px for the board, border included
    expect(page.boardSize().width).toBeLessThanOrEqual(278)
    expect(page.boardSize().cell).toBe(24)
  })

  it('words a computer game for the person, as the game did (HS-17)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const page = await startComputerGame({ difficulty: 'normal', first: 1 })
    // the computer's choices among equal lines are random: fixed, so it never gives the person a
    // square once safe lines run out on this small board
    vi.spyOn(Math, 'random').mockReturnValue(0)
    // the person draws the top-left square's sides until the computer can claim it; on Normal the
    // computer never draws a third side itself while it has a safe line, so the claim is the
    // computer's
    const sides: [DotPosition, DotPosition][] = [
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
    for (const [from, to] of sides) {
      if (page.square([0, 0])) break
      if (page.line(from, to)) continue
      await page.drawLine(from, to)
      await page.waitForComputer()
      await page.waitForComputer()
    }
    expect(page.square([0, 0])).not.toBeNull()
    await page.stopGame()
    await page.openSettings()

    await page.openHistory()

    expect(page.expandedHistoryContent()).toEqual(
      expect.objectContaining({
        headline: 'Computer won',
        card: expect.objectContaining({ icon: 'robot' }),
        buttons: [],
      }),
    )
  })
})

describe('switching results with motion (HS-27, HS-30)', () => {
  // three results, newest first: 0 and 1 are stopped games, 2 the drawn 2x2 game; the steps'
  // fallback timers are faked, as jsdom fires no transitionend
  async function threeResults() {
    const page = await startGame()
    await page.drawLines(FULL_GAME_DRAW)
    await page.rematch()
    await page.drawLines(BOHDAN_OWNS_ONE)
    await page.stopGame()
    await page.rematch()
    await page.drawLine([0, 0], [0, 1])
    await page.stopGame()
    await page.openSettings()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    await page.openHistory()
    return page
  }

  it('collapses the expanded result, then expands the tapped one, then scrolls its header smoothly into view (HS-27, HS-30)', async () => {
    const scrolls = watchHistoryScrolls()
    const page = await threeResults()

    await page.toggleHistoryResult(2)
    expect(page.expandedHistoryResult()).toBe(0)

    await page.finishHistoryStep()
    expect(page.expandedHistoryResult()).toBe(2)
    expect(page.expandedHistoryContent()?.headline).toBe('Draw')
    expect(scrolls).toEqual([])

    await page.finishHistoryStep()
    expect(page.expandedHistoryResult()).toBe(2)
    expect(scrolls).toEqual(['smooth'])
    expect(page.focusedHistoryResult()).toBe(2)
  })

  it('collapses the expanded result when its header is tapped, scrolling nothing (HS-27, HS-28, HS-30)', async () => {
    const scrolls = watchHistoryScrolls()
    const page = await threeResults()

    await page.toggleHistoryResult(0)
    expect(page.expandedHistoryResult()).toBe(0)

    await page.finishHistoryStep()
    expect(page.expandedHistoryResult()).toBeNull()
    expect(page.expandedHistoryContent()).toBeNull()
    expect(scrolls).toEqual([])
    expect(page.focusedHistoryResult()).toBe(0)
  })

  it('expands the result tapped last during a collapse (HS-27)', async () => {
    const scrolls = watchHistoryScrolls()
    const page = await threeResults()

    await page.toggleHistoryResult(1)
    await page.toggleHistoryResult(2)
    await page.finishHistoryStep()
    expect(page.expandedHistoryResult()).toBe(2)

    await page.finishHistoryStep()
    expect(page.expandedHistoryResult()).toBe(2)
    expect(scrolls).toEqual(['smooth'])
  })

  it('collapses the expanding result and expands the one tapped during its expand (HS-27)', async () => {
    const scrolls = watchHistoryScrolls()
    const page = await threeResults()
    await page.toggleHistoryResult(1)
    await page.finishHistoryStep()
    expect(page.expandedHistoryResult()).toBe(1)

    await page.toggleHistoryResult(2)
    expect(page.expandedHistoryResult()).toBe(1)
    await page.finishHistoryStep()
    expect(page.expandedHistoryResult()).toBe(2)
    await page.finishHistoryStep()

    expect(page.expandedHistoryResult()).toBe(2)
    expect(scrolls).toEqual(['smooth'])
  })

  it('expands the collapsing result again when its header is tapped mid-switch, the last tap winning (HS-27)', async () => {
    const scrolls = watchHistoryScrolls()
    const page = await threeResults()

    await page.toggleHistoryResult(1)
    await page.toggleHistoryResult(0)
    await page.finishHistoryStep()
    expect(page.expandedHistoryResult()).toBe(0)

    await page.finishHistoryStep()
    expect(page.expandedHistoryResult()).toBe(0)
    expect(page.expandedHistoryContent()?.headline).not.toBeNull()
    expect(scrolls).toEqual(['smooth'])
  })

  it('expands the collapsing result again when its header is tapped a second time (HS-27, HS-28)', async () => {
    const scrolls = watchHistoryScrolls()
    const page = await threeResults()

    await page.toggleHistoryResult(0)
    await page.toggleHistoryResult(0)
    await page.finishHistoryStep()
    await page.finishHistoryStep()

    expect(page.expandedHistoryResult()).toBe(0)
    expect(scrolls).toEqual(['smooth'])
  })

  it('leaves none expanded when the expanding header is tapped mid-switch (HS-27, HS-28)', async () => {
    const scrolls = watchHistoryScrolls()
    const page = await threeResults()
    await page.toggleHistoryResult(1)
    await page.finishHistoryStep()

    await page.toggleHistoryResult(1)
    expect(page.expandedHistoryResult()).toBe(1)
    await page.finishHistoryStep()
    await page.finishHistoryStep()

    expect(page.expandedHistoryResult()).toBeNull()
    expect(scrolls).toEqual([])
  })
})
