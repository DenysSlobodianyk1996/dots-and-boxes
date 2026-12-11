import { afterEach, describe, expect, it, vi } from 'vitest'
import { CURRENT_GAME } from '@/static'
import { COMPUTER_NAME } from '@/models/computer-player.model'
import { LANGUAGES } from '@/i18n/languages'
import {
  ANNA,
  BOHDAN,
  COMPUTER,
  COMPUTER_CLAIMED,
  openGamePage,
  savedPlayer,
  startComputerGame,
  startGame,
  YOUR_TURN,
  type DotPosition,
} from '@/test/game-page'

const EXTRA_TURN_HINT = 'Close a square and you move again.'
const ONE_LINE_EACH_HINT = 'Turns always alternate, even after closing a square.'

// Anna starts; Bohdan's 4th line closes the top-left square
const BOHDAN_OWNS_ONE: [DotPosition, DotPosition][] = [
  [
    [0, 0],
    [0, 1],
  ], // Anna
  [
    [0, 0],
    [1, 0],
  ], // Bohdan
  [
    [0, 1],
    [1, 1],
  ], // Anna
  [
    [1, 0],
    [1, 1],
  ], // Bohdan claims square 0,0
]

// every side of a 2 × 2 board, each line starting from a drawn one; the last line closes the
// last two squares
const FULL_2X2: [DotPosition, DotPosition][] = [
  [
    [0, 0],
    [0, 1],
  ],
  [
    [0, 1],
    [0, 2],
  ],
  [
    [0, 2],
    [1, 2],
  ],
  [
    [1, 2],
    [2, 2],
  ],
  [
    [2, 2],
    [2, 1],
  ],
  [
    [2, 1],
    [2, 0],
  ],
  [
    [2, 0],
    [1, 0],
  ],
  [
    [1, 0],
    [0, 0],
  ],
  [
    [0, 1],
    [1, 1],
  ],
  [
    [1, 1],
    [1, 2],
  ], // Bohdan claims 0,1
  [
    [1, 1],
    [2, 1],
  ], // Anna claims 1,1
  [
    [1, 0],
    [1, 1],
  ], // Bohdan claims 0,0 and 1,0
]

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('the turn rule switch on Settings (TU-1..TU-5)', () => {
  it('sits first, above the game mode switch, in both modes (TU-1, TU-2)', async () => {
    const page = await openGamePage()

    expect(page.setupSwitches()).toEqual(['Turn rule', 'Game mode', 'Difficulty'])

    await page.chooseMode('twoPlayers')
    expect(page.setupSwitches()).toEqual(['Turn rule', 'Game mode'])
  })

  it('opens with Extra turn and its hint on a first launch (TU-3..TU-5)', async () => {
    const page = await openGamePage()

    expect(page.selectedTurnRule()).toBe('extraTurn')
    expect(page.turnRuleHint()).toBe(EXTRA_TURN_HINT)
  })

  it('describes only the selected option (TU-3, TU-4)', async () => {
    const page = await openGamePage()

    await page.chooseTurnRule('oneLineEach')

    expect(page.selectedTurnRule()).toBe('oneLineEach')
    expect(page.turnRuleHint()).toBe(ONE_LINE_EACH_HINT)
  })

  it('reads in Ukrainian (TU-8)', async () => {
    const page = await openGamePage({ storage: { LOCALE: 'uk' } })

    expect(page.translatedTurnRule()).toEqual({
      label: 'Правило ходу',
      options: ['Додатковий хід', 'По одній лінії'],
      hint: 'Закрили квадрат — ходите ще раз.',
    })
    await page.chooseTurnRuleAt(1)
    expect(page.translatedTurnRule().hint).toBe(
      'Ходи завжди чергуються, навіть після закритого квадрата.',
    )
  })

  it.each(LANGUAGES.filter(({ code }) => code !== 'en'))(
    'translates the switch into $code (TU-8)',
    async ({ code }) => {
      const page = await openGamePage({ storage: { LOCALE: code } })
      const extraTurn = page.translatedTurnRule()
      await page.chooseTurnRuleAt(1)
      const oneLineEach = page.translatedTurnRule()

      expect(extraTurn.label).not.toBe('Turn rule')
      expect(extraTurn.options).toHaveLength(2)
      expect(extraTurn.options).not.toContain('Extra turn')
      expect(extraTurn.options).not.toContain('One line each')
      expect(extraTurn.hint).toBeTruthy()
      expect(extraTurn.hint).not.toBe(EXTRA_TURN_HINT)
      expect(oneLineEach.hint).toBeTruthy()
      expect(oneLineEach.hint).not.toBe(ONE_LINE_EACH_HINT)
      expect(oneLineEach.hint).not.toBe(extraTurn.hint)
    },
  )
})

describe('the remembered turn rule (TU-6, TU-7)', () => {
  it('keeps the rule played last across launches (TU-6)', async () => {
    let page = await startGame({ turnRule: 'oneLineEach' })

    page = await page.relaunchOnSettings()

    expect(page.selectedTurnRule()).toBe('oneLineEach')
    expect(page.turnRuleHint()).toBe(ONE_LINE_EACH_HINT)
  })

  it('keeps an unplayed change through Home within a session (TU-6)', async () => {
    const page = await openGamePage()
    await page.chooseTurnRule('oneLineEach')

    await page.clickHome()
    await page.clickStart()

    expect(page.selectedTurnRule()).toBe('oneLineEach')
  })

  it.each([['sometimes'], [7], [null]])(
    'reads a saved rule of %j as Extra turn (TU-7)',
    async (turnRule) => {
      const page = await openGamePage({
        storage: { LAST_SETTINGS: { gameMode: 'twoPlayers', turnRule } },
      })

      expect(page.selectedMode()).toBe('twoPlayers')
      expect(page.selectedTurnRule()).toBe('extraTurn')
    },
  )
})

describe('playing One line each (TR-3)', () => {
  it('passes the turn after a claiming line with no draw-again hint (TU-9, TU-12)', async () => {
    const page = await startGame({ turnRule: 'oneLineEach', first: 1 })

    await page.drawLines(BOHDAN_OWNS_ONE)

    expect(page.scores()).toEqual({ [ANNA.name]: 0, [BOHDAN.name]: 1 })
    expect(page.turn()).toBe(ANNA.name)
    expect(page.hint()).not.toContain('draw again')
    expect(page.announcedHint()).toBe('')
  })

  it('keeps no room for draw-again hints it can never show (TU-12)', async () => {
    const page = await startGame({ turnRule: 'oneLineEach', first: 1 })

    expect(page.reservedHints().join(' ')).not.toContain('draw again')
  })

  it('ends the game on the last square (TU-10)', async () => {
    const page = await startGame({ turnRule: 'oneLineEach', first: 1 })

    await page.drawLines(FULL_2X2)

    expect(page.isResultShown).toBe(true)
    expect(page.resultHeadline()).toBe('Bohdan wins')
  })

  it('keeps the draw-again rule under Extra turn (TU-11)', async () => {
    const page = await startGame({ turnRule: 'extraTurn', first: 1 })

    await page.drawLines(BOHDAN_OWNS_ONE)

    expect(page.turn()).toBe(BOHDAN.name)
    expect(page.hint()).toBe('Bohdan claimed a square — draw again.')
  })

  it('keeps the rule on Rematch (TU-15)', async () => {
    const page = await startGame({ turnRule: 'oneLineEach', first: 1 })
    await page.drawLines(FULL_2X2)

    await page.rematch(1)
    await page.drawLines(BOHDAN_OWNS_ONE)

    expect(page.turn()).toBe(ANNA.name)
  })

  it('keeps the rule after a reload mid-game (TU-16)', async () => {
    const page = await startGame({ turnRule: 'oneLineEach', first: 1 })
    await page.drawLines(BOHDAN_OWNS_ONE.slice(0, 3))

    const reloaded = await page.reload()
    await reloaded.drawLines(BOHDAN_OWNS_ONE.slice(3))

    expect(reloaded.turn()).toBe(ANNA.name)
  })

  it('plays a game saved without a turn rule as Extra turn (TU-17)', async () => {
    const page = await startGame({ turnRule: 'oneLineEach', first: 1 })
    await page.drawLines(BOHDAN_OWNS_ONE.slice(0, 3))
    const { turnRule: _, ...saved } = JSON.parse(localStorage.getItem(CURRENT_GAME)!)
    localStorage.setItem(CURRENT_GAME, JSON.stringify(saved))

    const reloaded = await page.reload()
    await reloaded.drawLines(BOHDAN_OWNS_ONE.slice(3))

    expect(reloaded.turn()).toBe(BOHDAN.name)
  })
})

describe('the computer under One line each (TR-3, VC-11)', () => {
  // Square 0,0 misses only its right side, 0,1-1,1, and the computer is on turn
  const oneSquareOnOffer = {
    player1: savedPlayer(ANNA),
    player2: { name: COMPUTER_NAME, color: '#32a06e' },
    size: 2,
    lines: [
      { from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, ownerName: 'Anna' },
      { from: { row: 0, col: 0 }, to: { row: 1, col: 0 }, ownerName: COMPUTER_NAME },
      { from: { row: 1, col: 0 }, to: { row: 1, col: 1 }, ownerName: 'Anna' },
    ],
    dirtySquares: [],
    currentPlayerName: COMPUTER_NAME,
    status: 'playing',
    finishReason: null,
    gameMode: 'computer',
    difficulty: 'normal',
    turnRule: 'oneLineEach',
  }

  it('keeps no room in the hint box for "moves again" (TU-12)', async () => {
    const page = await openGamePage({ storage: { [CURRENT_GAME]: oneSquareOnOffer } })

    expect(page.reservedHints().join(' ')).not.toMatch(/moves again|draw again/)
  })

  it('draws one claiming line, then hands me the turn with no "moves again" (TU-12, TU-13)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const page = await openGamePage({ storage: { [CURRENT_GAME]: oneSquareOnOffer } })

    await page.waitForComputer()

    expect(page.scores()).toEqual({ Anna: 0, [COMPUTER]: 1 })
    expect(page.lineCount).toBe(4)
    expect(page.turn()).toBe(YOUR_TURN)
    expect(page.isBoardLocked).toBe(false)
    expect(page.thinking()).toBe(COMPUTER_CLAIMED)
    expect(page.hint()).not.toContain('moves again')
  })

  it('starts a Versus computer game with the chosen rule (TU-2, TU-13)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    let page = await startComputerGame({ turnRule: 'oneLineEach' })

    page = await page.relaunchOnSettings()

    expect(page.selectedMode()).toBe('computer')
    expect(page.selectedTurnRule()).toBe('oneLineEach')
  })
})
