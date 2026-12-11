import { describe, expect, it } from 'vitest'
import {
  chooseComputerLine,
  COMPUTER_NAME,
  Dot,
  DotsAndBoxesGame,
  Line,
  type TurnRule,
} from '@/models'

const ann = { name: 'Ann', color: '#ff0000' }
const computer = { name: COMPUTER_NAME, color: '#32a06e' }
const dot = (row: number, col: number) => new Dot({ row, col })

function computerGame(size: number) {
  return new DotsAndBoxesGame({
    player1: ann,
    player2: computer,
    size,
    currentPlayerName: COMPUTER_NAME,
  }).setGameMode('computer', 'easy')
}

// a random source that always returns the same value
const fixed = (value: number) => () => value

describe('computer strategy: Easy', () => {
  it('only ever returns a legal move (CM-20, CM-22, ADR-0003)', () => {
    const game = computerGame(3)
    game.drawLine(dot(1, 1), dot(1, 2))
    game.drawLine(dot(1, 2), dot(2, 2))
    const legal = game.legalMoves().map((line) => line.key)

    for (const value of [0, 0.25, 0.5, 0.75, 0.999]) {
      const line = chooseComputerLine(game, 'easy', fixed(value))
      expect(legal).toContain(line?.key)
    }
  })

  it('picks uniformly by the random source, so every legal move can be chosen (CM-22, ET-38)', () => {
    const game = computerGame(2)
    game.drawLine(dot(0, 0), dot(0, 1))
    game.drawLine(dot(0, 0), dot(1, 0))
    // legal moves: 0,1-0,2  0,1-1,1  1,0-1,1  1,0-2,0
    const picked = [0, 0.3, 0.6, 0.9].map(
      (value) => chooseComputerLine(game, 'easy', fixed(value))?.key,
    )

    expect(new Set(picked)).toEqual(new Set(['0,1-0,2', '0,1-1,1', '1,0-1,1', '1,0-2,0']))
  })

  it('does not change the game', () => {
    const game = computerGame(2)
    game.drawLine(dot(0, 0), dot(0, 1))
    const before = JSON.stringify(game)

    chooseComputerLine(game, 'easy', fixed(0.5))

    expect(JSON.stringify(game)).toBe(before)
  })

  it('returns no line when there is no legal move (END-7)', () => {
    const game = computerGame(2)
    game.stop()

    expect(chooseComputerLine(game, 'easy', fixed(0))).toBeNull()
  })
})

// A Normal game whose board already has these lines, e.g. '0,0-0,1' (placed without the turn rules,
// and none of them closes a square).
function normalGame(size: number, lineKeys: string[], turnRule: TurnRule = 'extraTurn') {
  const lines = lineKeys.map((key) => {
    const [from, to] = key.split('-').map((end) => {
      const [row, col] = end.split(',').map(Number)
      return dot(row!, col!)
    })
    return new Line({ from, to, ownerName: ann.name })
  })
  return new DotsAndBoxesGame({
    player1: ann,
    player2: computer,
    size,
    lines,
    currentPlayerName: COMPUTER_NAME,
    turnRule,
  }).setGameMode('computer', 'normal')
}

const RANDOM_VALUES = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.999]

// every line Normal picks over a spread of random values
function normalPicks(game: DotsAndBoxesGame) {
  return new Set(
    RANDOM_VALUES.map((value) => chooseComputerLine(game, 'normal', fixed(value))?.key),
  )
}

describe('computer strategy: Normal', () => {
  it('claims two squares with one line when it can, over a single claim (CM-23, ET-35)', () => {
    // 3×3: squares 0,0 and 0,1 miss only their shared side 0,1-1,1; square 2,2 misses only 2,3-3,3
    // prettier-ignore
    const game = normalGame(3, [
      '0,0-0,1', '0,0-1,0', '1,0-1,1',
      '0,1-0,2', '0,2-1,2', '1,1-1,2',
      '2,2-2,3', '2,2-3,2', '3,2-3,3',
    ])

    expect(normalPicks(game)).toEqual(new Set(['0,1-1,1']))
  })

  it('claims a single square when that is the only claim, over a safe line (CM-23, ET-35)', () => {
    // 2×2: square 0,0 misses only 0,1-1,1
    const game = normalGame(2, ['0,0-0,1', '0,0-1,0', '1,0-1,1'])

    expect(normalPicks(game)).toEqual(new Set(['0,1-1,1']))
  })

  it('draws only safe lines while one exists, picked at random among them (CM-24, ET-36)', () => {
    // 3×3: the center square 1,1 has two sides, so 1,1-2,1 and 2,1-2,2 would give it a third
    const game = normalGame(3, ['1,1-1,2', '1,2-2,2'])

    expect(normalPicks(game)).toEqual(
      new Set(['0,1-1,1', '1,0-1,1', '0,2-1,2', '1,2-1,3', '2,2-3,2', '2,2-2,3']),
    )
  })

  it('with no safe line left, opens the shortest chain, since I may claim its squares in a row (ET-37)', () => {
    // 3×3 with no safe line and nothing to claim, in three regions:
    // - the top row is a corridor of three squares (its top and bottom drawn), so I'd claim 3;
    // - the left column's lower two squares form a chain of two, so I'd claim 2;
    // - the lower right 2×2 block has its outline drawn, a loop of four, so I'd claim 4.
    // prettier-ignore
    const game = normalGame(3, [
      '0,0-0,1', '0,1-0,2', '0,2-0,3',
      '1,0-1,1', '1,1-1,2', '1,2-1,3',
      '1,3-2,3', '2,3-3,3',
      '3,0-3,1', '3,1-3,2', '3,2-3,3',
      '1,1-2,1', '2,1-3,1',
    ])

    expect(normalPicks(game)).toEqual(new Set(['1,0-2,0', '2,0-2,1', '2,0-3,0']))
  })

  it('opens the shortest chain on a late 10×10 board without stalling (ET-37)', () => {
    // 10×10 with no safe line and nothing to claim: rows 0..8 are corridors of ten squares (top and
    // bottom drawn), and the bottom row is five chains of two, walled at columns 0, 2, 4, 6, 8, 10
    const lines: string[] = []
    for (let row = 0; row <= 9; row++) {
      for (let col = 0; col < 10; col++) lines.push(`${row},${col}-${row},${col + 1}`)
    }
    for (const col of [0, 2, 4, 6, 8, 10]) lines.push(`9,${col}-10,${col}`)
    const game = normalGame(10, lines)
    // the lines that open a chain of two: the bottom row's inner walls and its bottom edge
    const shortChain = new Set([
      ...[1, 3, 5, 7, 9].map((col) => `9,${col}-10,${col}`),
      ...Array.from({ length: 10 }, (_, col) => `10,${col}-10,${col + 1}`),
    ])

    const started = performance.now()
    const picks = normalPicks(game)
    const elapsed = (performance.now() - started) / RANDOM_VALUES.length

    expect([...picks].every((key) => key !== undefined && shortChain.has(key))).toBe(true)
    expect(elapsed).toBeLessThan(200)
  })

  it('does not change the game', () => {
    const game = normalGame(2, ['0,0-0,1', '0,0-1,0', '1,0-1,1'])
    const before = JSON.stringify(game)

    chooseComputerLine(game, 'normal', fixed(0.5))

    expect(JSON.stringify(game)).toBe(before)
  })
})

describe('computer strategy: Normal under One line each', () => {
  // 3×3 with no safe line and nothing to claim (the board of the ET-37 test above): every square
  // has two sides. The lines along the outer edge of the top row and of the left column give only
  // one square a third side; the shortest chain (two squares, the left column) opens elsewhere too.
  // prettier-ignore
  const noSafeLine = [
    '0,0-0,1', '0,1-0,2', '0,2-0,3',
    '1,0-1,1', '1,1-1,2', '1,2-1,3',
    '1,3-2,3', '2,3-3,3',
    '3,0-3,1', '3,1-3,2', '3,2-3,3',
    '1,1-2,1', '2,1-3,1',
  ]

  it('with no safe line left, gives the fewest squares a third side (TU-14, VC-17)', () => {
    const game = normalGame(3, noSafeLine, 'oneLineEach')

    expect(normalPicks(game)).toEqual(new Set(['0,0-1,0', '0,3-1,3', '1,0-2,0', '2,0-3,0']))
  })

  it('under Extra turn on the same board, still opens the shortest chain (TU-14, ET-37)', () => {
    const game = normalGame(3, noSafeLine, 'extraTurn')

    expect(normalPicks(game)).toEqual(new Set(['1,0-2,0', '2,0-2,1', '2,0-3,0']))
  })

  it('still claims the most squares first (TU-14, CM-23)', () => {
    // prettier-ignore
    const game = normalGame(3, [
      '0,0-0,1', '0,0-1,0', '1,0-1,1',
      '0,1-0,2', '0,2-1,2', '1,1-1,2',
      '2,2-2,3', '2,2-3,2', '3,2-3,3',
    ], 'oneLineEach')

    expect(normalPicks(game)).toEqual(new Set(['0,1-1,1']))
  })

  it('still draws only safe lines while one exists (TU-14, CM-24)', () => {
    const game = normalGame(3, ['1,1-1,2', '1,2-2,2'], 'oneLineEach')

    expect(normalPicks(game)).toEqual(
      new Set(['0,1-1,1', '1,0-1,1', '0,2-1,2', '1,2-1,3', '2,2-3,2', '2,2-2,3']),
    )
  })
})

describe('computer strategy: Easy under either turn rule', () => {
  it('picks the same line by the random source under both rules (CM-22, TU-14)', () => {
    const picks = (turnRule: TurnRule) => {
      const game = computerGame(2).setTurnRule(turnRule)
      game.drawLine(dot(0, 0), dot(0, 1))
      return [0, 0.3, 0.6, 0.9].map((value) => chooseComputerLine(game, 'easy', fixed(value))?.key)
    }

    expect(picks('oneLineEach')).toEqual(picks('extraTurn'))
  })
})
