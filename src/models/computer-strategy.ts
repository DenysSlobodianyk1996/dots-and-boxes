import { type Difficulty, DotsAndBoxesGame } from './dots-and-boxes-game.model'
import type { Line } from './line.model'

/** Returns a number in [0, 1), like Math.random. Tests pass a fixed one. */
export type RandomSource = () => number

/** Picks a line out of the current legal moves; must not change the game. */
type Strategy = (game: DotsAndBoxesGame, moves: Line[], random: RandomSource) => Line

function pickRandom<T>(items: T[], random: RandomSource): T {
  const index = Math.min(items.length - 1, Math.floor(random() * items.length))
  return items[index]!
}

// Easy: any legal move, uniformly at random (CM-22)
const easy: Strategy = (_game, moves, random) => pickRandom(moves, random)

// how many sides are drawn now on each square beside a line
function sideCountsBeside(game: DotsAndBoxesGame, line: Line): number[] {
  return game.squaresNextTo(line).map(({ row, col }) => game.drawnSideCount(row, col))
}

// how many squares this line closes (each had three sides drawn)
const claims = (sides: number[]) => sides.filter((n) => n === 3).length
// how many squares this line gives a third side, so the other player could claim them next
const givesAway = (sides: number[]) => sides.filter((n) => n === 2).length

// the moves scoring highest
function best(moves: Line[], score: (move: Line) => number): Line[] {
  const scores = moves.map(score)
  const top = Math.max(...scores)
  return moves.filter((_, index) => scores[index] === top)
}

// an independent copy, so trying lines doesn't change the game
const copyOf = (game: DotsAndBoxesGame) => new DotsAndBoxesGame(JSON.parse(JSON.stringify(game)))

// how many squares the opponent claims in a row after `move`: closing a square earns another
// turn (ET-14), so they keep drawing the line that claims the most until none claims anything
function chainGivenAway(game: DotsAndBoxesGame, move: Line): number {
  const after = copyOf(game)
  after.drawLine(move)
  let claimed = 0
  for (;;) {
    const replies = after.legalMoves()
    if (replies.length === 0) return claimed
    const reply = best(replies, (line) => claims(sideCountsBeside(after, line)))[0]!
    const closed = claims(sideCountsBeside(after, reply))
    if (closed === 0) return claimed
    after.drawLine(reply)
    claimed += closed
  }
}

// Normal: claim the most squares (two before one, ET-35); else a random safe line (ET-36);
// else the line after which the opponent claims the fewest squares in a row (ET-37).
// Ties go to the random source.
const normal: Strategy = (game, moves, random) => {
  const sideCountsByMove = new Map(moves.map((move) => [move.key, sideCountsBeside(game, move)]))
  const sidesOf = (move: Line) => sideCountsByMove.get(move.key) ?? []

  const claiming = best(moves, (move) => claims(sidesOf(move)))
  if (claims(sidesOf(claiming[0]!)) > 0) return pickRandom(claiming, random)

  const safe = moves.filter((move) => givesAway(sidesOf(move)) === 0)
  if (safe.length > 0) return pickRandom(safe, random)

  return pickRandom(
    best(moves, (move) => -chainGivenAway(game, move)),
    random,
  )
}

const STRATEGIES: Record<Difficulty, Strategy> = { easy, normal }

/**
 * Which line the computer player draws now (CM-39): a pure function of the game, the difficulty
 * and a random source. Returns null when there's no legal move. The caller draws the line through
 * the normal `drawLine`, so the computer goes through the same rules as a person (CM-20).
 */
export function chooseComputerLine(
  game: DotsAndBoxesGame,
  difficulty: Difficulty,
  random: RandomSource = Math.random,
): Line | null {
  const moves = game.legalMoves()
  if (moves.length === 0) return null
  return STRATEGIES[difficulty](game, moves, random)
}
