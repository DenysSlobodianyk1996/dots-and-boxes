import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CURRENT_GAME } from '@/static'
import { COMPUTER_NAME } from '@/models/computer-player.model'
import {
  ANNA,
  savedPlayer,
  SWATCHES,
  BOHDAN,
  COMPUTER,
  COMPUTER_DELAY_MS,
  openGamePage,
  startComputerGame,
  startGame,
  COMPUTER_DREW,
  COMPUTER_MOVES_AGAIN,
  COMPUTER_MOVES_AGAIN_TWO,
  THINKING,
  YOUR_TURN,
} from '@/test/game-page'
import { flushPromises } from '@vue/test-utils'

// ANNA plays in coral
const CORAL = SWATCHES.coral.rgb

beforeEach(() => {
  // only the computer's pause is faked: flushPromises still needs a real setImmediate
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('setup in Versus computer mode', () => {
  it('opens in Versus computer mode and asks only for my name, color and the size (CM-1, CM-2, CM-4)', async () => {
    const page = await openGamePage()

    expect(page.selectedMode()).toBe('computer')
    expect(page.setupFieldsets()).toEqual(['You', 'Opponent'])
    expect(page.input('player1.name').exists()).toBe(true)
    expect(page.swatchNames(1)).toHaveLength(8)
    expect(page.input('player2.name').exists()).toBe(false)
    expect(page.input('size').exists()).toBe(true)
  })

  it('shows the computer as the opponent, with a color far from mine (CM-9, CM-12)', async () => {
    const page = await openGamePage()

    await page.pickSwatch(1, ANNA.color)

    const opponent = page.setupOpponent()
    expect(opponent?.name).toBe(COMPUTER)
    expect(opponent?.color).toBeTruthy()
    expect(opponent?.color).not.toBe(CORAL)
  })

  it('keeps what I typed when I switch the game mode back and forth (CM-10)', async () => {
    const page = await openGamePage()
    await page.input('player1.name').setValue('Anna')
    await page.input('size').setValue('5')

    await page.chooseMode('twoPlayers')
    expect(page.setupFieldsets()).toEqual(['Player 1', 'Player 2'])
    await page.input('player2.name').setValue('Bohdan')
    await page.chooseMode('computer')
    await page.chooseMode('twoPlayers')

    expect(page.input('player1.name').element.value).toBe('Anna')
    expect(page.input('player2.name').element.value).toBe('Bohdan')
    expect(page.input('size').element.value).toBe('5')
  })

  it('describes only the selected difficulty below the switch (VC-26)', async () => {
    const page = await openGamePage()

    await page.chooseDifficulty('easy')
    expect(page.difficultyHint()).toBe('The computer picks a random line.')

    await page.chooseDifficulty('normal')
    expect(page.difficultyHint()).toBe(
      'The computer takes squares whenever it can and tries not to give you any.',
    )
  })

  it('shows no difficulty hint in Two players mode (VC-26)', async () => {
    const page = await openGamePage()

    await page.chooseMode('twoPlayers')

    expect(page.difficultyHint()).toBeNull()
    expect(page.text()).not.toContain('The computer')
  })

  it('shows the difficulty hint in the chosen language (VC-26)', async () => {
    const page = await openGamePage()
    await page.chooseDifficulty('easy')

    await page.switchLanguage('uk')

    expect(page.text()).toContain('Комп’ютер обирає випадкову лінію.')
    await page.switchLanguage('en')
    expect(page.difficultyHint()).toBe('The computer picks a random line.')
  })

  it('does not compare my name with a hidden second player (CM-4)', async () => {
    const page = await openGamePage()
    await page.chooseMode('twoPlayers')
    await page.input('player2.name').setValue('Anna')
    await page.chooseMode('computer')

    await page.input('player1.name').setValue('Anna')
    await page.input('size').setValue('2')
    await page.wrapper.find('form').trigger('submit')
    await vi.waitFor(() => expect(page.isSetupShown).toBe(false))
  })
})

describe("my name can't be the computer's (CM-8)", () => {
  async function submitName(name: string, locale: 'en' | 'uk' = 'en') {
    const page = await openGamePage({ storage: { LOCALE: locale } })
    await page.input('player1.name').setValue(name)
    await page.input('size').setValue('2')
    await page.wrapper.find('form').trigger('submit')
    await flushPromises()
    return page
  }

  it.each(['Computer', 'computer', 'КОМП’ЮТЕР', "комп'ютер"])(
    'rejects "%s" with its own message',
    async (name) => {
      const page = await submitName(name)

      expect(page.isSetupShown).toBe(true)
      expect(page.wrapper.text()).toContain('This name belongs to the computer')
    },
  )

  it('shows the message in Ukrainian', async () => {
    const page = await submitName('Computer', 'uk')

    expect(page.isSetupShown).toBe(true)
    expect(page.wrapper.text()).toContain('Це ім’я належить комп’ютеру')
  })

  it('allows the name in Two players mode', async () => {
    const page = await startGame({ player1: { name: 'Computer', color: 'coral' } })

    expect(page.isSetupShown).toBe(false)
  })
})

describe('the rules read the same in both modes (CM-35, RL-5)', () => {
  const rulesText = async (page: Awaited<ReturnType<typeof openGamePage>>) => {
    await page.openRules()
    const text = page.rulesText()
    await page.closeRules('button')
    return text
  }

  it('says "take turns" and "the turn passes", never "two players" (VC-23, ET-40)', async () => {
    const page = await openGamePage()
    const computerRules = await rulesText(page)
    await page.chooseMode('twoPlayers')

    expect(await rulesText(page)).toBe(computerRules)
    expect(computerRules).toContain('Players take turns')
    expect(computerRules).toContain('the turn passes')
    expect(computerRules.toLowerCase()).not.toContain('two players')
  })

  it('reads neutrally in Ukrainian too', async () => {
    const page = await openGamePage({ storage: { LOCALE: 'uk' } })
    const rules = await rulesText(page)

    expect(rules).toContain('Гравці ходять по черзі')
    expect(rules).toContain('Інакше хід переходить.')
    expect(rules.toLowerCase()).not.toContain('двоє')
    expect(rules.toLowerCase()).not.toContain('два гравці')
  })
})

describe('difficulty', () => {
  it('offers Easy and Normal only in Versus computer mode, Normal by default (CM-5, CM-6, CM-7)', async () => {
    const page = await openGamePage()
    expect(page.selectedDifficulty()).toBe('normal')

    await page.chooseMode('twoPlayers')
    expect(page.hasDifficultySwitch).toBe(false)

    await page.chooseMode('computer')
    await page.chooseDifficulty('easy')
    expect(page.selectedDifficulty()).toBe('easy')
  })

  it('starts the game at the chosen difficulty (CM-5, CM-30)', async () => {
    await startComputerGame({ difficulty: 'normal', first: 1 })

    expect(JSON.parse(localStorage.getItem(CURRENT_GAME)!).difficulty).toBe('normal')
  })

  it('Rematch keeps the game mode, difficulty, players and size (CM-28)', async () => {
    const page = await startComputerGame({ difficulty: 'easy', size: 3, first: 1 })
    await page.stopGame()

    await page.rematch(1)

    const saved = JSON.parse(localStorage.getItem(CURRENT_GAME)!)
    expect(saved).toMatchObject({ gameMode: 'computer', difficulty: 'easy', size: 3 })
    expect(page.scores()).toEqual({ Anna: 0, [COMPUTER]: 0 })
    expect(page.dotCount).toBe(16)
  })
})

describe('remembered choices', () => {
  it('a first visit opens in Versus computer on Normal (CM-2, CM-7)', async () => {
    const page = await openGamePage()

    expect(page.selectedMode()).toBe('computer')
    expect(page.selectedDifficulty()).toBe('normal')
  })

  it('Settings preselects the last game mode and difficulty (CM-29)', async () => {
    const page = await startComputerGame({ difficulty: 'easy', first: 1 })
    await page.stopGame()

    await page.openSettings()

    expect(page.selectedMode()).toBe('computer')
    expect(page.selectedDifficulty()).toBe('easy')
  })

  it('the next visit opens in the last game mode, keeping the last difficulty (CM-3, CM-7)', async () => {
    const first = await startComputerGame({ difficulty: 'easy', first: 1 })
    await first.stopGame()
    await first.openSettings()
    await first.chooseMode('twoPlayers')
    await first.submitSetup({
      mode: 'twoPlayers',
      player1: ANNA,
      player2: BOHDAN,
      size: 2,
      first: 1,
    })
    await first.stopGame()
    await first.openSettings()

    const next = await first.reload()
    expect(next.selectedMode()).toBe('twoPlayers')

    await next.chooseMode('computer')
    expect(next.selectedDifficulty()).toBe('easy')
  })

  it('a mode switched in setup without starting a game is not remembered (CM-3)', async () => {
    const page = await openGamePage()
    await page.chooseMode('twoPlayers')

    const next = await page.reload()

    expect(next.selectedMode()).toBe('computer')
  })
})

describe('playing against the computer', () => {
  it('waits about a second on its turn with the board locked, then draws one line (CM-15, CM-16, CM-20)', async () => {
    const page = await startComputerGame({ first: 1 })
    expect(page.turn()).toBe(YOUR_TURN)
    expect(page.isBoardLocked).toBe(false)

    await page.drawAnyLine()

    expect(page.turn()).toBe(COMPUTER)
    expect(page.isBoardLocked).toBe(true)
    await page.waitForComputer(COMPUTER_DELAY_MS - 1)
    expect(page.lineCount).toBe(1)

    await page.waitForComputer(1)

    expect(page.lineCount).toBe(2)
    expect(page.turn()).toBe(YOUR_TURN)
    expect(page.isBoardLocked).toBe(false)
  })

  it('ignores my clicks during its turn (CM-16)', async () => {
    const page = await startComputerGame({ first: 2 })

    await page.clickDot([0, 0])
    await page.clickDot([0, 1])

    expect(page.lineCount).toBe(0)
    expect(page.dotsIn('selected')).toEqual([])
  })

  it('moves on its own when it is picked to go first (CM-11)', async () => {
    const page = await startComputerGame({ first: 2 })
    expect(page.turn()).toBe(COMPUTER)

    await page.waitForComputer()

    expect(page.lineCount).toBe(1)
    expect(page.turn()).toBe(YOUR_TURN)
  })

  it('shows its name in my language and follows the language toggle (CM-12)', async () => {
    const page = await startComputerGame({ first: 2 })
    expect(page.scores()).toEqual({ Anna: 0, [COMPUTER]: 0 })

    await page.switchLanguage('uk')

    expect(page.wrapper.text()).toContain('Комп’ютер')
    expect(page.wrapper.text()).not.toContain(COMPUTER)
  })

  it('draws its lines in a color different from mine (CM-9, CM-21)', async () => {
    const page = await startComputerGame({ first: 2 })

    await page.waitForComputer()

    const [line] = page.wrapper.findAll<HTMLElement>('.rounded-\\[2px\\]')
    expect(line?.element.style.backgroundColor).toBeTruthy()
    expect(line?.element.style.backgroundColor).not.toBe(CORAL)
  })

  it('plays to the end: the game finishes when the last square is owned (CM-21, CM-26)', async () => {
    const page = await startComputerGame({ first: 1, size: 2 })

    // a claim earns another turn (TR-1), so either side may draw several lines in a row
    for (let line = 0; line < 12 && !page.isResultShown; line++) {
      if (page.isBoardLocked) await page.waitForComputer()
      else await page.drawAnyLine()
    }

    expect(page.isResultShown).toBe(true)
    expect(page.lineCount).toBe(12)
    const scores = Object.values(page.scores())
    expect(scores.reduce((a, b) => a + b, 0)).toBe(4)
  })

  it('draws a line whose valid end comes second, e.g. up from a drawn line (CM-20)', async () => {
    // Anna drew [1,0]-[1,1]; the computer's first legal move is [0,0]-[1,0], which starts at [1,0]
    const saved = {
      player1: savedPlayer(ANNA),
      player2: { name: COMPUTER_NAME, color: '#32a06e' },
      size: 2,
      lines: [{ from: { row: 1, col: 0 }, to: { row: 1, col: 1 }, ownerName: 'Anna' }],
      dirtySquares: [],
      currentPlayerName: COMPUTER_NAME,
      status: 'playing',
      finishReason: null,
      gameMode: 'computer',
      difficulty: 'easy',
    }
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const page = await openGamePage({ storage: { [CURRENT_GAME]: saved } })

    await page.waitForComputer()

    expect(page.lineCount).toBe(2)
    expect(page.turn()).toBe(YOUR_TURN)
  })
})

describe('stopping and starting again', () => {
  it('Stop during its turn cancels its pending move (CM-17)', async () => {
    const page = await startComputerGame({ first: 2 })

    await page.stopGame()
    await page.waitForComputer()

    expect(page.isResultShown).toBe(true)
    expect(page.lineCount).toBe(0)
  })

  it('waits while the Stop dialog is open and moves after Cancel (VC-13)', async () => {
    const page = await startComputerGame({ first: 2 })

    await page.click('Stop')
    await page.waitForComputer(COMPUTER_DELAY_MS * 3)
    expect(page.lineCount).toBe(0)
    expect(page.turn()).toBe(COMPUTER)

    await page.click('Cancel')
    expect(page.lineCount).toBe(0)
    await page.waitForComputer()
    expect(page.lineCount).toBe(1)
    expect(page.turn()).toBe(YOUR_TURN)
  })

  it('a Rematch the computer opens makes it move on its own, once (CM-28)', async () => {
    const page = await startComputerGame({ first: 2 })
    await page.stopGame()

    await page.rematch(2)
    await page.waitForComputer()

    expect(page.lineCount).toBe(1)
    expect(page.turn()).toBe(YOUR_TURN)
    expect(page.scores()).toEqual({ Anna: 0, [COMPUTER]: 0 })
  })

  it('Settings goes to setup and the computer does not move afterwards (CM-29)', async () => {
    const page = await startComputerGame({ first: 2 })
    await page.stopGame()

    await page.openSettings()
    await page.waitForComputer()

    expect(page.isSetupShown).toBe(true)
    expect(page.selectedMode()).toBe('computer')
  })
})

describe('saving and reloading', () => {
  it('saves the game mode and difficulty with the game (CM-30)', async () => {
    await startComputerGame({ difficulty: 'easy', first: 1 })

    const saved = JSON.parse(localStorage.getItem(CURRENT_GAME)!)
    expect(saved.gameMode).toBe('computer')
    expect(saved.difficulty).toBe('easy')
  })

  it('a reload during its turn resumes the game and the computer moves (CM-31)', async () => {
    const page = await startComputerGame({ first: 1 })
    await page.drawAnyLine()

    const reloaded = await page.reload()
    expect(reloaded.lineCount).toBe(1)
    expect(reloaded.turn()).toBe(COMPUTER)
    expect(reloaded.isBoardLocked).toBe(true)

    await reloaded.waitForComputer()

    expect(reloaded.lineCount).toBe(2)
    expect(reloaded.turn()).toBe(YOUR_TURN)
  })

  it('loads a game saved before game modes as Two players (CM-33)', async () => {
    const legacy = {
      player1: savedPlayer(ANNA),
      player2: savedPlayer(BOHDAN),
      size: 2,
      lines: [],
      dirtySquares: [],
      currentPlayerName: 'Anna',
      status: 'playing',
      finishReason: null,
    }
    const page = await openGamePage({ storage: { [CURRENT_GAME]: legacy } })

    await page.drawAnyLine()
    await page.waitForComputer()

    expect(page.turn()).toBe('Bohdan')
    expect(page.lineCount).toBe(1)
    expect(page.isBoardLocked).toBe(false)
  })
})

describe("the computer's turn on screen", () => {
  it('shows a pulsing "Thinking…" in a polite live region and hides the hint, keeping its place (CM-14, CM-37, UP-5)', async () => {
    const page = await startComputerGame({ first: 2 })

    expect(page.turn()).toBe(COMPUTER)
    expect(page.thinking()).toBe(THINKING)
    expect(page.isThinkingPulsing()).toBe(true)
    expect(page.hintState()).toBe('hidden')

    await page.waitForComputer()

    expect(page.thinking()).toBe(COMPUTER_DREW)
    expect(page.isThinkingPulsing()).toBe(false)
    expect(page.hintState()).toBe('shown')
  })

  it('announces its line politely until its next turn (CM-37)', async () => {
    const page = await startComputerGame({ first: 2 })
    await page.waitForComputer()
    expect(page.thinking()).toBe(COMPUTER_DREW)

    await page.drawAnyLine()

    expect(page.thinking()).toBe(THINKING)
  })

  it('says "Your turn" on my turn (CM-19)', async () => {
    const page = await startComputerGame({ first: 1 })

    expect(page.turn()).toBe(YOUR_TURN)
    expect(page.thinking()).toBe('')
  })

  it('marks the computer with a robot icon in the turn, scores and Stop dialog (CM-13)', async () => {
    const page = await startComputerGame({ first: 2 })

    expect(page.robotsIn('Turn')).toEqual([COMPUTER])
    expect(page.robotsIn('Score')).toEqual([COMPUTER])
    await page.click('Stop')
    expect(page.robotsIn('dialog')).toEqual([COMPUTER])
  })

  it('marks the computer in the result scores, and beside the heading when it wins (CM-13)', async () => {
    // a stopped game the computer leads by one square
    const computer = { name: COMPUTER_NAME, color: '#32a06e' }
    const side = (from: [number, number], to: [number, number]) => ({
      from: { row: from[0], col: from[1] },
      to: { row: to[0], col: to[1] },
      ownerName: COMPUTER_NAME,
    })
    const finished = {
      player1: savedPlayer(ANNA),
      player2: computer,
      size: 2,
      lines: [
        side([0, 0], [0, 1]),
        side([0, 1], [1, 1]),
        side([1, 1], [1, 0]),
        side([1, 0], [0, 0]),
      ],
      dirtySquares: [{ row: 0, col: 0, ownerName: COMPUTER_NAME }],
      currentPlayerName: 'Anna',
      status: 'finished',
      finishReason: 'stopped',
      gameMode: 'computer',
      difficulty: 'easy',
    }
    const page = await openGamePage({ storage: { [CURRENT_GAME]: finished } })
    expect(page.isResultShown).toBe(true)
    expect(page.scores()).toEqual({ [COMPUTER]: 1, Anna: 0 })

    // beside the heading, whatever its wording (#17)
    const [heading, ...rest] = page.robotsIn('Result')
    expect(heading).toMatch(/Computer/)
    expect(rest).toEqual([])
    expect(page.robotsIn('Score')).toEqual([COMPUTER])
  })

  it('shows the robot in the setup Opponent field (CM-13)', async () => {
    const page = await openGamePage()

    expect(page.setupOpponent()?.hasRobot).toBe(true)
  })

  it('shows no robot and no "Your turn" in a Two players game', async () => {
    const page = await openGamePage()
    await page.submitSetup({
      mode: 'twoPlayers',
      player1: ANNA,
      player2: BOHDAN,
      size: 2,
      first: 1,
    })

    expect(page.turn()).toBe('Anna')
    expect(page.robotsIn('Score')).toEqual([])
  })

  it("highlights the computer's last line until I draw (CM-18)", async () => {
    const page = await startComputerGame({ first: 2 })
    await page.waitForComputer()

    expect(page.lineCount).toBe(1)
    expect(page.highlightedLineCount).toBe(1)

    await page.drawAnyLine()

    expect(page.highlightedLineCount).toBe(0)
    await page.waitForComputer()
    expect(page.highlightedLineCount).toBe(1)
  })

  it("keeps the computer's line highlighted after a reload on my turn (CM-32)", async () => {
    const page = await startComputerGame({ first: 2 })
    await page.waitForComputer()

    const reloaded = await page.reload()

    expect(reloaded.turn()).toBe(YOUR_TURN)
    expect(reloaded.highlightedLineCount).toBe(1)
  })

  it('drops the highlight once the game is over (CM-18)', async () => {
    const page = await startComputerGame({ first: 2 })
    await page.waitForComputer()

    await page.stopGame()

    expect(page.highlightedLineCount).toBe(0)
  })

  it('shows the new texts in Ukrainian (CM-36)', async () => {
    const page = await startComputerGame({ first: 2 })
    await page.switchLanguage('uk')

    expect(page.wrapper.text()).toContain('Думає…')
    await page.waitForComputer()
    expect(page.wrapper.text()).toContain('Ваш хід')
    expect(page.wrapper.text()).toContain('Комп’ютер провів лінію')
  })
})

describe('the result speaks to me (CM-27)', () => {
  // a stopped 2x2 Versus computer game where I own `mine` squares and the computer owns `its`
  function finishedGame(mine: number, its: number) {
    const owners = [...Array(mine).fill(ANNA.name), ...Array(its).fill(COMPUTER_NAME)]
    return {
      player1: savedPlayer(ANNA),
      player2: { name: COMPUTER_NAME, color: '#00ff00' },
      size: 2,
      lines: [],
      dirtySquares: owners.map((ownerName, i) => ({
        row: Math.floor(i / 2),
        col: i % 2,
        ownerName,
      })),
      currentPlayerName: ANNA.name,
      status: 'finished',
      finishReason: 'stopped',
      gameMode: 'computer',
      difficulty: 'easy',
    }
  }

  it('says "You won!" when I win, with both scores', async () => {
    const page = await openGamePage({ storage: { [CURRENT_GAME]: finishedGame(2, 1) } })

    expect(page.resultHeadline()).toBe('You won!')
    expect(page.scores()).toEqual({ Anna: 2, [COMPUTER]: 1 })
  })

  it('says "Computer won" when the computer wins, with both scores', async () => {
    const page = await openGamePage({ storage: { [CURRENT_GAME]: finishedGame(1, 2) } })

    expect(page.resultHeadline()).toBe('Computer won')
    expect(page.scores()).toEqual({ [COMPUTER]: 2, Anna: 1 })
  })

  it('shows a trophy when I win and the robot when the computer wins, winner first (UP-12)', async () => {
    const won = await openGamePage({ storage: { [CURRENT_GAME]: finishedGame(2, 1) } })
    expect(won.resultCard()).toMatchObject({ icon: 'trophy', score: '2 : 1' })

    const lost = await openGamePage({ storage: { [CURRENT_GAME]: finishedGame(1, 2) } })
    expect(lost.resultCard()).toMatchObject({ icon: 'robot', score: '2 : 1' })
  })

  it('says "Draw" on equal scores', async () => {
    const page = await openGamePage({ storage: { [CURRENT_GAME]: finishedGame(1, 1) } })

    expect(page.resultHeadline()).toBe('Draw')
    expect(page.scores()).toEqual({ Anna: 1, [COMPUTER]: 1 })
  })

  it('says it in Ukrainian too', async () => {
    const won = await openGamePage({
      storage: { LOCALE: 'uk', [CURRENT_GAME]: finishedGame(2, 1) },
    })
    expect(won.wrapper.get('h3').text()).toBe('Ви перемогли!')

    const lost = await openGamePage({
      storage: { LOCALE: 'uk', [CURRENT_GAME]: finishedGame(0, 2) },
    })
    expect(lost.wrapper.get('h3').text()).toBe('Комп’ютер переміг')
  })
})

// Square 0,0 misses only its right side, 0,1-1,1: whoever is on turn can claim it.
function oneSquareOnOffer(currentPlayerName: string) {
  return {
    player1: savedPlayer(ANNA),
    player2: { name: COMPUTER_NAME, color: '#32a06e' },
    size: 2,
    lines: [
      { from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, ownerName: 'Anna' },
      { from: { row: 0, col: 0 }, to: { row: 1, col: 0 }, ownerName: COMPUTER_NAME },
      { from: { row: 1, col: 0 }, to: { row: 1, col: 1 }, ownerName: 'Anna' },
    ],
    dirtySquares: [],
    currentPlayerName,
    status: 'playing',
    finishReason: null,
    gameMode: 'computer',
    difficulty: 'normal',
  }
}

describe('the extra turn in Versus computer mode (TR-1, VC-11)', () => {
  it('asks me to draw again after I claim a square (ET-14, ET-20)', async () => {
    const page = await openGamePage({ storage: { [CURRENT_GAME]: oneSquareOnOffer('Anna') } })

    await page.drawLine([0, 1], [1, 1])

    expect(page.scores()).toEqual({ Anna: 1, [COMPUTER]: 0 })
    expect(page.turn()).toBe(YOUR_TURN)
    expect(page.hint()).toBe('You claimed a square — draw again.')
    expect(page.isBoardLocked).toBe(false)
  })

  it('draws again after one pause when its line claims, with the board locked throughout (ET-27, ET-28, ET-30)', async () => {
    // Normal claims the square on offer
    const page = await openGamePage({
      storage: { [CURRENT_GAME]: oneSquareOnOffer(COMPUTER_NAME) },
    })

    await page.waitForComputer()

    expect(page.scores()).toEqual({ Anna: 0, [COMPUTER]: 1 })
    expect(page.lineCount).toBe(4)
    expect(page.turn()).toBe(COMPUTER)
    expect(page.isBoardLocked).toBe(true)

    await page.waitForComputer(COMPUTER_DELAY_MS - 1)
    expect(page.lineCount).toBe(4)

    await page.waitForComputer(1) // nothing else is on offer: its next line claims nothing
    expect(page.lineCount).toBe(5)
    expect(page.turn()).toBe(YOUR_TURN)
    expect(page.isBoardLocked).toBe(false)
  })

  it('Stop during its run cancels its pending line (ET-33)', async () => {
    const page = await openGamePage({
      storage: { [CURRENT_GAME]: oneSquareOnOffer(COMPUTER_NAME) },
    })
    await page.waitForComputer()

    await page.stopGame()
    await page.waitForComputer()

    expect(page.isResultShown).toBe(true)
    expect(page.lineCount).toBe(4)
  })

  it('waits while the rules panel is open during its run (ET-33, VR-31)', async () => {
    const page = await openGamePage({
      storage: { [CURRENT_GAME]: oneSquareOnOffer(COMPUTER_NAME) },
    })
    await page.waitForComputer()

    await page.openRules()
    await page.waitForComputer(COMPUTER_DELAY_MS * 3)
    expect(page.lineCount).toBe(4)

    await page.closeRules('button')
    await page.waitForComputer()
    expect(page.lineCount).toBe(5)
  })

  it('a reload during its run resumes it after the pause (ET-34)', async () => {
    const page = await openGamePage({
      storage: { [CURRENT_GAME]: oneSquareOnOffer(COMPUTER_NAME) },
    })
    await page.waitForComputer()

    const reloaded = await page.reload()
    expect(reloaded.lineCount).toBe(4)
    expect(reloaded.turn()).toBe(COMPUTER)
    expect(reloaded.isBoardLocked).toBe(true)

    await reloaded.waitForComputer()
    expect(reloaded.lineCount).toBe(5)
    expect(reloaded.turn()).toBe(YOUR_TURN)
  })

  it('says in the hint box that it claimed a square and moves again (ET-29)', async () => {
    const page = await openGamePage({
      storage: { [CURRENT_GAME]: oneSquareOnOffer(COMPUTER_NAME) },
    })
    expect(page.thinking()).toBe(THINKING)
    expect(page.hintState()).toBe('hidden')

    await page.waitForComputer()

    expect(page.hintState()).toBe('shown')
    expect(page.hint()).toBe(COMPUTER_MOVES_AGAIN)
    expect(page.announcedHint()).toBe(COMPUTER_MOVES_AGAIN)
    expect(page.thinking()).toBe(THINKING)
    expect(page.isThinkingPulsing()).toBe(true)
    expect(page.isBoardLocked).toBe(true)
  })

  it('keeps room in the hint box for its "moves again" messages (ET-29, END-8)', async () => {
    const page = await openGamePage({
      storage: { [CURRENT_GAME]: oneSquareOnOffer(COMPUTER_NAME) },
    })

    expect(page.reservedHints()).toEqual(
      expect.arrayContaining([COMPUTER_MOVES_AGAIN, COMPUTER_MOVES_AGAIN_TWO]),
    )
  })
})

// The top two squares miss only their shared side, 0,1-1,1: one line claims both. Anna drew last.
function twoSquaresOnOffer() {
  const side = (from: [number, number], to: [number, number], ownerName: string) => ({
    from: { row: from[0], col: from[1] },
    to: { row: to[0], col: to[1] },
    ownerName,
  })
  return {
    player1: savedPlayer(ANNA),
    player2: { name: COMPUTER_NAME, color: '#32a06e' },
    size: 2,
    lines: [
      side([0, 0], [0, 1], COMPUTER_NAME),
      side([0, 1], [0, 2], 'Anna'),
      side([0, 0], [1, 0], COMPUTER_NAME),
      side([0, 2], [1, 2], 'Anna'),
      side([1, 0], [1, 1], COMPUTER_NAME),
      side([1, 1], [1, 2], 'Anna'),
    ],
    dirtySquares: [],
    currentPlayerName: COMPUTER_NAME,
    status: 'playing',
    finishReason: null,
    gameMode: 'computer',
    difficulty: 'normal',
  }
}

describe("following the computer's run (ET-29, ET-31, ET-32)", () => {
  it('says it claimed two squares and moves again after a double claim (ET-29)', async () => {
    const page = await openGamePage({ storage: { [CURRENT_GAME]: twoSquaresOnOffer() } })

    await page.waitForComputer()

    expect(page.scores()).toEqual({ Anna: 0, [COMPUTER]: 2 })
    expect(page.hint()).toBe(COMPUTER_MOVES_AGAIN_TWO)
    expect(page.hintState()).toBe('shown')
    expect(page.thinking()).toBe(THINKING)
  })

  it('after its run says what its last line did and gives me the turn (ET-32)', async () => {
    const page = await openGamePage({ storage: { [CURRENT_GAME]: twoSquaresOnOffer() } })

    await page.waitForComputer()
    await page.waitForComputer()

    expect(page.lineCount).toBe(8)
    expect(page.turn()).toBe(YOUR_TURN)
    expect(page.thinking()).toBe(COMPUTER_DREW)
  })

  it('highlights every line of its run until I draw (ET-31)', async () => {
    const page = await openGamePage({ storage: { [CURRENT_GAME]: twoSquaresOnOffer() } })
    expect(page.highlightedLineCount).toBe(0)

    await page.waitForComputer()
    await page.waitForComputer()

    expect(page.highlightedLineCount).toBe(2)

    await page.drawAnyLine()

    expect(page.highlightedLineCount).toBe(0)
  })

  it('keeps its whole run highlighted after a reload on my turn (ET-31, VC-21)', async () => {
    const page = await openGamePage({ storage: { [CURRENT_GAME]: twoSquaresOnOffer() } })
    await page.waitForComputer()
    await page.waitForComputer()

    const reloaded = await page.reload()

    expect(reloaded.turn()).toBe(YOUR_TURN)
    expect(reloaded.highlightedLineCount).toBe(2)
  })
})
