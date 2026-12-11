import type { Difficulty, GameMode, TurnRule } from '@/models'
import { StorageService } from '@/services'
import { DIFFICULTY, GAME_MODE, LAST_SETTINGS, MAX_SIZE, MIN_SIZE } from '@/static'
import { randomSwatch } from '@/utils'
import type { SetupDraft } from './useSetupDraft'

const GAME_MODES: GameMode[] = ['computer', 'twoPlayers']
const DIFFICULTIES: Difficulty[] = ['easy', 'normal']
const TURN_RULES: TurnRule[] = ['extraTurn', 'oneLineEach']
// saved games may hold any hex, so a remembered color needn't be a swatch
const HEX = /^#(?:[0-9a-f]{3}){1,2}$/i
// 4 by default (GS-2)
const DEFAULT_SIZE = 4

function read(key: string, options?: { applyParse: boolean }): unknown {
  try {
    return StorageService.getItem(key, options)
  } catch {
    return null
  }
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
}

function oneOf<T extends string>(allowed: T[], ...values: unknown[]): T | undefined {
  for (const value of values) {
    const match = allowed.find((item) => item === value)
    if (match) return match
  }
  return undefined
}

// the size field may hold its number as text
function sizeOf(value: unknown): number | undefined {
  const size = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  return Number.isInteger(size) && (size as number) >= MIN_SIZE && (size as number) <= MAX_SIZE
    ? (size as number)
    : undefined
}

function isColor(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value)
}

/**
 * What Settings opens with when there's no draft (WL-11; ET-1..ET-12): the last settings Play
 * saved, then the game mode and difficulty older versions saved (ET-10), then the defaults:
 * Versus computer, Extra turn (TU-5..TU-7), Normal, empty names, two different random swatches and size 4. Each field
 * falls back on its own when it can't be read (ET-11).
 */
export function readLastSettings(): SetupDraft {
  const saved = record(read(LAST_SETTINGS, { applyParse: true }))
  const values = record(saved.values)
  const player1 = record(values.player1)
  const player2 = record(values.player2)

  // a missing color, or player 2's when it equals player 1's (a Versus computer game may save
  // them alike), is a random swatch other than the other player's (VR-35)
  const saved2 = isColor(player2.color) ? player2.color : undefined
  const color1 = isColor(player1.color) ? player1.color : randomSwatch(saved2)
  const color2 =
    saved2 && saved2.toLowerCase() !== color1.toLowerCase()
      ? saved2
      : randomSwatch(color1.toLowerCase())
  return {
    gameMode: oneOf(GAME_MODES, saved.gameMode, read(GAME_MODE)) ?? 'computer',
    // no older key: versions before the setting played Extra turn
    turnRule: oneOf(TURN_RULES, saved.turnRule) ?? 'extraTurn',
    difficulty: oneOf(DIFFICULTIES, saved.difficulty, read(DIFFICULTY)) ?? 'normal',
    values: {
      player1: { name: typeof player1.name === 'string' ? player1.name : '', color: color1 },
      player2: { name: typeof player2.name === 'string' ? player2.name : '', color: color2 },
      size: sizeOf(values.size) ?? DEFAULT_SIZE,
    },
  }
}

/** Saved by Play from the whole form as it stands (ET-8); a failed write is dropped. */
export function saveLastSettings(settings: SetupDraft) {
  try {
    StorageService.setItem(LAST_SETTINGS, settings)
  } catch {
    // the game still starts; the next launch opens with what was saved before
  }
}
