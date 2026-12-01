import { DotsAndBoxesGame } from '@/models'
import { GAME_HISTORY } from '@/static/storage-keys'
import { StorageService } from './storage.service'

// how many results History keeps; the oldest goes when one more arrives (HS-3)
// how many results History keeps (HS-3); History says so under its title
export const MAX_RESULTS = 20

// a game that ended, kept for History: the whole final game and when it ended (HS-7)
export interface GameHistoryEntry {
  id: string
  endedAt: Date
  game: DotsAndBoxesGame
}

interface StoredEntry {
  id: string
  endedAt: string
  game: Partial<DotsAndBoxesGame>
}

function readStored(): StoredEntry[] {
  try {
    const stored: unknown = StorageService.getItem(GAME_HISTORY, { applyParse: true })
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

// the result, or null when the entry isn't a readable, finished game
function rehydrate(entry: StoredEntry): GameHistoryEntry | null {
  try {
    const endedAt = new Date(entry.endedAt)
    if (typeof entry.id !== 'string' || Number.isNaN(endedAt.getTime())) return null
    const game = new DotsAndBoxesGame(entry.game)
    if (!game.isGameStarted || !game.isFinished) return null
    return { id: entry.id, endedAt, game }
  } catch {
    return null
  }
}

// the stored entries that read back as results; the others are dropped on the next write, so
// they never count toward the cap (HS-3, HS-6)
function readable(stored: StoredEntry[]) {
  return stored.filter((entry) => rehydrate(entry) !== null)
}

// one id per result, unique among the kept ones (the list's key)
function newId(endedAt: Date, taken: StoredEntry[]) {
  const base = endedAt.getTime().toString(36)
  let id = base
  for (let n = 1; taken.some((entry) => entry?.id === id); n++) id = `${base}-${n}`
  return id
}

/**
 * The saved results (HS-1..HS-7): the only code that knows their storage key, the cap and the
 * order. Missing or unreadable storage reads as no results, and a failed write is dropped, so
 * history never gets in the way of playing (HS-6).
 */
export const GameHistory = {
  // the kept results, newest first; entries that can't be read are left out
  results(): GameHistoryEntry[] {
    return readStored()
      .map(rehydrate)
      .filter((entry): entry is GameHistoryEntry => entry !== null)
  },

  // keeps a game that just ended; one with no lines is left out (HS-2)
  record(game: DotsAndBoxesGame, endedAt = new Date()) {
    if (game.lines.length === 0) return
    const stored = readable(readStored())
    const entry: StoredEntry = {
      id: newId(endedAt, stored),
      endedAt: endedAt.toISOString(),
      game: JSON.parse(JSON.stringify(game)),
    }
    try {
      StorageService.setItem(GAME_HISTORY, [entry, ...stored].slice(0, MAX_RESULTS))
    } catch {
      // storage full or unavailable: the game goes on, the history just doesn't grow (HS-6)
    }
  },
}
