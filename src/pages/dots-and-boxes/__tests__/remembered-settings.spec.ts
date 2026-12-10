import { describe, expect, it, vi } from 'vitest'
import {
  ANNA,
  BOHDAN,
  GamePage,
  openGamePage,
  startComputerGame,
  startGame,
} from '@/test/game-page'

// Settings opens with the last game started, across launches (WL-11; ET-1..ET-13). A relaunch is
// a second mount on the same storage.
describe('Remembered settings', () => {
  it('opens with the last Versus computer game after a relaunch (ET-1..ET-4, ET-6)', async () => {
    let page = await startComputerGame({
      difficulty: 'easy',
      player1: { name: 'David', color: 'leaf' },
      size: 6,
    })

    page = await page.relaunchOnSettings()

    expect(page.selectedMode()).toBe('computer')
    expect(page.selectedDifficulty()).toBe('easy')
    expect(page.nameValue('player1.name')).toBe('David')
    expect(page.selectedSwatch(1)).toBe('leaf')
    expect(page.sizeValue()).toBe('6')
  })

  it('keeps both players of a Two players game (ET-5)', async () => {
    let page = await startGame({ player1: ANNA, player2: BOHDAN, size: 3 })

    page = await page.relaunchOnSettings()

    expect(page.selectedMode()).toBe('twoPlayers')
    expect(page.nameValue('player1.name')).toBe('Anna')
    expect(page.selectedSwatch(1)).toBe('coral')
    expect(page.nameValue('player2.name')).toBe('Bohdan')
    expect(page.selectedSwatch(2)).toBe('sky')
    expect(page.sizeValue()).toBe('3')
  })

  it('keeps the second player typed before a Versus computer game (ET-7)', async () => {
    let page = await openGamePage()
    await page.chooseMode('twoPlayers')
    await page.typeName('player2.name', 'Bohdan')
    await page.pickSwatch(2, 'sky')
    await page.chooseMode('computer')
    await page.typeName('player1.name', 'Anna')
    await page.pickSwatch(1, 'coral')
    await page.submitSetupForm()

    page = await page.relaunchOnSettings()
    await page.chooseMode('twoPlayers')

    expect(page.nameValue('player2.name')).toBe('Bohdan')
    expect(page.selectedSwatch(2)).toBe('sky')
  })

  it('gives the second player another color when both were saved alike (ET-7, VR-35)', async () => {
    let page = await openGamePage()
    await page.chooseMode('twoPlayers')
    await page.pickSwatch(2, 'sky')
    await page.chooseMode('computer')
    await page.typeName('player1.name', 'Anna')
    await page.pickSwatch(1, 'sky')
    await page.submitSetupForm()

    page = await page.relaunchOnSettings()
    await page.chooseMode('twoPlayers')

    expect(page.selectedSwatch(1)).toBe('sky')
    expect(page.selectedSwatch(2)).not.toBeNull()
    expect(page.selectedSwatch(2)).not.toBe('sky')
  })

  it('forgets changes made without Play on a relaunch (ET-8)', async () => {
    let page = await startComputerGame({
      difficulty: 'easy',
      player1: { name: 'David', color: 'leaf' },
    })
    page = await page.relaunchOnSettings()
    await page.chooseDifficulty('normal')
    await page.typeName('player1.name', 'Olena')
    await page.pickSwatch(1, 'berry')

    page = await page.reload()

    expect(page.selectedDifficulty()).toBe('easy')
    expect(page.nameValue('player1.name')).toBe('David')
    expect(page.selectedSwatch(1)).toBe('leaf')
  })

  it('keeps unfinished changes through Home within a session (ET-9)', async () => {
    let page = await startComputerGame({ player1: { name: 'David', color: 'leaf' } })
    page = await page.relaunchOnSettings()
    await page.typeName('player1.name', 'Olena')
    await page.pickSwatch(1, 'berry')

    await page.clickHome()
    await page.clickStart()

    expect(page.nameValue('player1.name')).toBe('Olena')
    expect(page.selectedSwatch(1)).toBe('berry')
  })

  it('uses the game mode and difficulty older versions saved (ET-10)', async () => {
    const page = await openGamePage({ storage: { GAME_MODE: 'computer', DIFFICULTY: 'easy' } })

    expect(page.selectedMode()).toBe('computer')
    expect(page.selectedDifficulty()).toBe('easy')
    expect(page.nameValue('player1.name')).toBe('')
  })

  it('prefers the last settings to the older keys (ET-10)', async () => {
    const page = await openGamePage({
      storage: {
        GAME_MODE: 'computer',
        DIFFICULTY: 'easy',
        LAST_SETTINGS: lastSettings({ gameMode: 'twoPlayers', difficulty: 'normal' }),
      },
    })

    expect(page.selectedMode()).toBe('twoPlayers')
    await page.chooseMode('computer')
    expect(page.selectedDifficulty()).toBe('normal')
  })

  it('opens with the defaults on a first launch (ET-12)', async () => {
    const page = await openGamePage()

    await expectDefaults(page)
  })

  it.each([
    ['text that is not JSON', '{not json'],
    ['a list', '[1, 2]'],
    [
      'fields of the wrong kind',
      JSON.stringify({
        gameMode: 'solo',
        difficulty: 'hard',
        values: {
          player1: { name: 7, color: 'red' },
          player2: { name: null, color: '#12' },
          size: 11,
        },
      }),
    ],
  ])('opens with the defaults when the last settings are %s (ET-11)', async (_, saved) => {
    const page = await openGamePage({ storage: { LAST_SETTINGS: saved } })

    await expectDefaults(page)
  })

  it('falls back field by field, keeping what it can read (ET-11)', async () => {
    const page = await openGamePage({
      storage: {
        LAST_SETTINGS: {
          gameMode: 'twoPlayers',
          difficulty: 'hard',
          values: { player1: { name: 'Anna', color: '#6aa45a' }, player2: { name: 3 }, size: 1 },
        },
      },
    })

    expect(page.selectedMode()).toBe('twoPlayers')
    expect(page.nameValue('player1.name')).toBe('Anna')
    expect(page.selectedSwatch(1)).toBe('leaf')
    expect(page.nameValue('player2.name')).toBe('')
    expect(page.selectedSwatch(2)).not.toBeNull()
    expect(page.sizeValue()).toBe('4')
    await page.chooseMode('computer')
    expect(page.selectedDifficulty()).toBe('normal')
  })

  it('opens Settings when the device refuses to read the last settings (ET-11)', async () => {
    const getItem = Storage.prototype.getItem
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, key) {
      if (key === 'LAST_SETTINGS') throw new DOMException('denied', 'SecurityError')
      return getItem.call(this, key)
    })

    const page = await openGamePage()

    expect(page.isSetupShown).toBe(true)
  })

  it('starts the game when the device refuses to save the settings (ET-11)', async () => {
    const page = await openGamePage()
    const setItem = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key === 'LAST_SETTINGS') throw new DOMException('full', 'QuotaExceededError')
      setItem.call(this, key, value)
    })

    await page.submitSetup({
      mode: 'computer',
      player1: ANNA,
      player2: BOHDAN,
      size: 2,
      first: 1,
    })

    expect(page.isSetupShown).toBe(false)
  })

  it('rejects a remembered name that clashes with the other player on Play (ET-13)', async () => {
    const page = await openGamePage({
      storage: {
        LAST_SETTINGS: lastSettings({
          gameMode: 'twoPlayers',
          player1: { name: 'Anna', color: '#e8735a' },
          player2: { name: 'anna', color: '#4f93d1' },
        }),
      },
    })

    await page.submitSetupForm()

    expect(page.isSetupShown).toBe(true)
    expect(page.setupErrors()).not.toEqual([])
  })

  it("rejects a remembered name that is the computer's on Play (ET-13)", async () => {
    const page = await openGamePage({
      storage: {
        LAST_SETTINGS: lastSettings({ player1: { name: 'Computer', color: '#e8735a' } }),
      },
    })

    await page.submitSetupForm()

    expect(page.isSetupShown).toBe(true)
    expect(page.setupErrors()).not.toEqual([])
  })
})

// the last settings as Play saves them, with a valid form by default
function lastSettings({
  gameMode = 'computer',
  difficulty = 'normal',
  player1 = { name: 'Anna', color: '#e8735a' },
  player2 = { name: 'Bohdan', color: '#4f93d1' },
  size = 2,
}: {
  gameMode?: string
  difficulty?: string
  player1?: { name: string; color: string }
  player2?: { name: string; color: string }
  size?: number
}) {
  return { gameMode, difficulty, values: { player1, player2, size } }
}

// today's first-launch Settings: Versus computer, Normal, empty names, two different random
// swatches, size 4 (ET-12)
async function expectDefaults(page: GamePage) {
  expect(page.selectedMode()).toBe('computer')
  expect(page.selectedDifficulty()).toBe('normal')
  expect(page.nameValue('player1.name')).toBe('')
  expect(page.sizeValue()).toBe('4')
  const color1 = page.selectedSwatch(1)
  expect(color1).not.toBeNull()
  await page.chooseMode('twoPlayers')
  expect(page.nameValue('player2.name')).toBe('')
  expect(page.selectedSwatch(2)).not.toBeNull()
  expect(page.selectedSwatch(2)).not.toBe(color1)
}
