import type { Player } from './player.model'
import { Dot } from './dot.model'
import { Line } from './line.model'
import { Square } from './square.model'
import { isComputerPlayer } from './computer-player.model'

export type GameStatus = 'playing' | 'finished'
export type FinishReason = 'completed' | 'stopped'
export type GameMode = 'twoPlayers' | 'computer'
export type Difficulty = 'easy' | 'normal'
// Extra turn: a claim earns another line; One line each: the turn passes after every line (TR-1,
// TR-3, ADR-0005)
export type TurnRule = 'extraTurn' | 'oneLineEach'

// the difficulty a game in this mode plays at: Easy when a Versus computer game has none (CM-30),
// none in Two players
function difficultyFor(gameMode: GameMode, difficulty: Difficulty | null | undefined) {
  return gameMode === 'computer' ? (difficulty ?? 'easy') : null
}

const DIRECTIONS: [number, number][] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]

export class DotsAndBoxesGame {
  public player1: Player | null
  public player2: Player | null
  public size: number | null
  public lines: Line[]
  public dirtySquares: Square[] // owned squares only
  public currentPlayerName: string | null
  public status: GameStatus
  public finishReason: FinishReason | null
  public gameMode: GameMode
  public difficulty: Difficulty | null // only in Versus computer mode
  public turnRule: TurnRule

  constructor({
    player1,
    player2,
    size,
    lines,
    dirtySquares,
    currentPlayerName,
    status,
    finishReason,
    gameMode,
    difficulty,
    turnRule,
  }: Partial<DotsAndBoxesGame> = {}) {
    this.player1 = player1 ?? null
    this.player2 = player2 ?? null
    this.size = size ? Number(size) : null
    this.lines = (lines ?? []).map((line) => new Line(line))
    this.dirtySquares = (dirtySquares ?? []).map((square) => new Square(square))
    this.currentPlayerName = currentPlayerName ?? null
    this.status = status ?? 'playing'
    this.finishReason = finishReason ?? null
    // saves from before game modes existed load as Two players (CM-33)
    this.gameMode = gameMode ?? 'twoPlayers'
    this.difficulty = difficultyFor(this.gameMode, difficulty)
    // saves and History results from before the setting, or with an unknown rule, load as Extra
    // turn (TU-7, TU-17)
    this.turnRule = turnRule === 'oneLineEach' ? 'oneLineEach' : 'extraTurn'
  }

  setPlayer1(player1: Player) {
    this.player1 = player1
    return this
  }
  setPlayer2(player2: Player) {
    this.player2 = player2
    return this
  }
  setGameMode(gameMode: GameMode, difficulty: Difficulty | null = null) {
    this.gameMode = gameMode
    this.difficulty = difficultyFor(gameMode, difficulty)
    return this
  }
  setTurnRule(turnRule: TurnRule) {
    this.turnRule = turnRule
    return this
  }
  setSize(size: number) {
    // the setup number input can deliver a string
    this.size = Number(size)
    return this
  }

  get players(): Player[] {
    return [this.player1, this.player2].filter((player): player is Player => !!player)
  }

  get currentPlayer(): Player | null {
    return this.getPlayerByName(this.currentPlayerName)
  }

  getPlayerByName(name: string | null): Player | null {
    return this.players.find((p) => p.name === name) ?? null
  }

  getOpponent(name: string): Player | null {
    return this.players.find((p) => p.name !== name) ?? null
  }

  get isComputerGame(): boolean {
    return this.gameMode === 'computer'
  }

  /** Playing, and the current player is the computer player: the game screen moves for it. */
  get isComputerTurn(): boolean {
    return this.isComputerGame && !this.isFinished && isComputerPlayer(this.currentPlayerName)
  }

  get isGameStarted(): boolean {
    return !!this.player1 && !!this.player2 && !!this.size && this.size > 0
  }

  get isFinished(): boolean {
    return this.status === 'finished'
  }

  get totalSquares(): number {
    return (this.size ?? 0) ** 2
  }

  scoreOf(name: string): number {
    return this.dirtySquares.filter((square) => square.ownerName === name).length
  }

  get winner(): Player | null {
    const [first, second] = this.players
    if (!first || !second) return null
    const difference = this.scoreOf(first.name) - this.scoreOf(second.name)
    if (difference === 0) return null
    return difference > 0 ? first : second
  }

  hasLine(a: Dot, b: Dot): boolean {
    const key = Line.key(a, b)
    return this.lines.some((line) => line.key === key)
  }

  isInside(dot: Dot): boolean {
    const size = this.size ?? 0
    return dot.row >= 0 && dot.col >= 0 && dot.row <= size && dot.col <= size
  }

  neighbors(dot: Dot): Dot[] {
    return DIRECTIONS.map(
      ([rowStep, colStep]) => new Dot({ row: dot.row + rowStep, col: dot.col + colStep }),
    ).filter((neighbor) => this.isInside(neighbor))
  }

  validNeighbors(dot: Dot): Dot[] {
    return this.neighbors(dot).filter((neighbor) => !this.hasLine(dot, neighbor))
  }

  isValidStartDot(dot: Dot): boolean {
    if (this.isFinished || !this.isInside(dot)) return false
    if (this.lines.length > 0 && !this.lines.some((line) => line.touches(dot))) return false
    return this.validNeighbors(dot).length > 0
  }

  canDraw(from: Dot, to: Dot): boolean {
    return this.isValidStartDot(from) && this.validNeighbors(from).some((dot) => dot.equals(to))
  }

  /**
   * Every line the current player may draw now, each listed once (owner not set).
   * Built on the valid-start and free-neighbor checks so the rules live in one place (ADR-0003).
   */
  legalMoves(): Line[] {
    const size = this.size ?? 0
    const moves = new Map<string, Line>()
    for (let row = 0; row <= size; row++) {
      for (let col = 0; col <= size; col++) {
        const from = new Dot({ row, col })
        if (!this.isValidStartDot(from)) continue
        for (const to of this.validNeighbors(from)) {
          const line = new Line({ from, to })
          if (!moves.has(line.key)) moves.set(line.key, line)
        }
      }
    }
    return [...moves.values()]
  }

  getSquare(row: number, col: number): Square | null {
    return this.dirtySquares.find((square) => square.row === row && square.col === col) ?? null
  }

  /** How many of the four sides of the square at (row, col) are drawn: 0 to 4. */
  drawnSideCount(row: number, col: number): number {
    const dot = (r: number, c: number) => new Dot({ row: r, col: c })
    return [
      [dot(row, col), dot(row, col + 1)],
      [dot(row + 1, col), dot(row + 1, col + 1)],
      [dot(row, col), dot(row + 1, col)],
      [dot(row, col + 1), dot(row + 1, col + 1)],
    ].filter(([a, b]) => this.hasLine(a!, b!)).length
  }

  isSquareClosed(row: number, col: number): boolean {
    return this.drawnSideCount(row, col) === 4
  }

  /** The squares on either side of a line (one for a line on the board's edge). */
  squaresNextTo(line: Line): { row: number; col: number }[] {
    const { row, col } = line.from
    const size = this.size ?? 0
    const candidates = line.isHorizontal
      ? [
          { row: row - 1, col },
          { row, col },
        ]
      : [
          { row, col: col - 1 },
          { row, col },
        ]
    return candidates.filter((s) => s.row >= 0 && s.col >= 0 && s.row < size && s.col < size)
  }

  get newestLine(): Line | null {
    return this.lines[this.lines.length - 1] ?? null
  }

  /**
   * How many squares the newest line closed: 0 to 2. An owned square next to it was closed by it,
   * since its fourth side was drawn last.
   */
  get newestLineClaims(): number {
    const newest = this.newestLine
    if (!newest) return 0
    return this.squaresNextTo(newest).filter(({ row, col }) => this.getSquare(row, col)).length
  }

  /**
   * Draws a line for the current player and returns the squares it closed. Takes Dot1 and Dot2, or
   * a `Line` (e.g. from `legalMoves()`), which is drawn from whichever of its ends is a valid start.
   */
  drawLine(line: Line): Square[]
  drawLine(from: Dot, to: Dot): Square[]
  drawLine(fromOrLine: Dot | Line, maybeTo?: Dot): Square[] {
    let from: Dot
    let to: Dot
    if (fromOrLine instanceof Line) {
      // a Line stores its ends in board order, so its valid start may be either end
      const forward = this.canDraw(fromOrLine.from, fromOrLine.to)
      from = forward ? fromOrLine.from : fromOrLine.to
      to = forward ? fromOrLine.to : fromOrLine.from
    } else {
      from = fromOrLine
      to = maybeTo!
    }
    const ownerName = this.currentPlayerName
    if (!ownerName || !this.canDraw(from, to)) return []

    const line = new Line({ from, to, ownerName })
    this.lines.push(line)

    const closedSquares = this.squaresNextTo(line)
      .filter(({ row, col }) => !this.getSquare(row, col) && this.isSquareClosed(row, col))
      .map(({ row, col }) => new Square({ row, col, ownerName }))
    this.dirtySquares.push(...closedSquares)

    if (this.dirtySquares.length >= this.totalSquares) {
      this.finish('completed')
    } else if (closedSquares.length === 0 || this.turnRule === 'oneLineEach') {
      // under Extra turn a claim earns another turn and only a line that closes nothing passes it
      // (TR-1, ADR-0004); under One line each every line passes it (TR-3, ADR-0005)
      this.currentPlayerName = this.getOpponent(ownerName)?.name ?? null
    }
    return closedSquares
  }

  stop() {
    if (!this.isFinished) {
      this.finish('stopped')
    }
  }

  start() {
    const players = this.players
    this.lines = []
    this.dirtySquares = []
    this.status = 'playing'
    this.finishReason = null
    this.currentPlayerName = players[Math.floor(Math.random() * players.length)]?.name ?? null
    return this
  }

  reset(game?: Partial<DotsAndBoxesGame> | null) {
    Object.assign(this, new DotsAndBoxesGame(game ?? {}))
  }

  private finish(reason: FinishReason) {
    this.status = 'finished'
    this.finishReason = reason
  }
}

export interface GameSetupForm {
  gameMode: GameMode
  difficulty: Difficulty | null
  turnRule: TurnRule
  player1: Player
  player2: Player // in Versus computer mode, the computer player
  size: number
}
