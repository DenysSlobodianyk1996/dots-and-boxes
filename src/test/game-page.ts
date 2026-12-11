import { LANGUAGES, type AppLocale } from '@/i18n/languages'
import { vi } from 'vitest'
import { flushPromises, type DOMWrapper, type VueWrapper } from '@vue/test-utils'
import { mountGamePage, type MountGamePageOptions } from './mount-game-page'

// Page-level driver for the game screen: tests read and click the page the way a player does,
// in English, and only this file knows how the DOM is put together.

export type DotState = 'idle' | 'start' | 'selected' | 'target'
export type DotPosition = [row: number, col: number]

// the 8 player color swatches (VR-32): each one's English name and how the page reports it
// (CSS rgb()); the hex values are in the spec
export const SWATCHES = {
  coral: { name: 'Coral', rgb: 'rgb(232, 115, 90)', hex: '#e8735a' },
  teal: { name: 'Teal', rgb: 'rgb(42, 157, 143)', hex: '#2a9d8f' },
  sunflower: { name: 'Sunflower', rgb: 'rgb(226, 169, 59)', hex: '#e2a93b' },
  sky: { name: 'Sky', rgb: 'rgb(79, 147, 209)', hex: '#4f93d1' },
  lavender: { name: 'Lavender', rgb: 'rgb(148, 121, 207)', hex: '#9479cf' },
  leaf: { name: 'Leaf', rgb: 'rgb(106, 164, 90)', hex: '#6aa45a' },
  berry: { name: 'Berry', rgb: 'rgb(208, 99, 140)', hex: '#d0638c' },
  tangerine: { name: 'Tangerine', rgb: 'rgb(238, 138, 60)', hex: '#ee8a3c' },
} as const
export type SwatchKey = keyof typeof SWATCHES

export interface TestPlayer {
  name: string
  color: SwatchKey
}

// a player as a saved game stores it: the color is a hex string
export function savedPlayer({ name, color }: TestPlayer) {
  return { name, color: SWATCHES[color].hex }
}

export type TestGameMode = 'twoPlayers' | 'computer'
export type TestDifficulty = 'easy' | 'normal'
export type TestTurnRule = 'extraTurn' | 'oneLineEach'

export interface StartGameOptions {
  // Two players by default, so earlier specs keep testing that mode; 'computer' plays player1
  // against the computer player (player2 is then ignored)
  mode?: TestGameMode
  // Versus computer only; when left out, setup's preselected difficulty is kept
  difficulty?: TestDifficulty
  // both modes; when left out, setup's preselected turn rule is kept
  turnRule?: TestTurnRule
  player1?: TestPlayer
  player2?: TestPlayer
  size?: number
  // which player gets the first turn; the game picks it with Math.random, which is stubbed.
  // In Versus computer mode the computer player is player 2.
  first?: 1 | 2
}

// the computer's pause before it draws (CM-15)
export const COMPUTER_DELAY_MS = 1000

// the computer player's name as the English page shows it (CM-12)
export const COMPUTER = 'Computer'

// the Turn area in Versus computer mode (CM-14, CM-19)
export const THINKING = 'Thinking…'
export const YOUR_TURN = 'Your turn'
// what the live region says after the computer's line (CM-37)
export const COMPUTER_DREW = 'Computer drew a line'
export const COMPUTER_CLAIMED = 'Computer drew a line and claimed a square'
// what it says between two lines of its run (ET-29)
export const COMPUTER_MOVES_AGAIN = 'Computer claimed a square and moves again'
export const COMPUTER_MOVES_AGAIN_TWO = 'Computer claimed two squares and moves again'

const MODE_LABELS: Record<TestGameMode, string> = {
  twoPlayers: 'Two players',
  computer: 'Versus computer',
}

// the robot icon that marks the computer player (CM-13)
const ROBOT = 'svg[data-icon="robot"]'
const DIFFICULTY_LABELS: Record<TestDifficulty, string> = {
  easy: 'Easy',
  normal: 'Normal',
}
const TURN_RULE_LABELS: Record<TestTurnRule, string> = {
  extraTurn: 'Extra turn',
  oneLineEach: 'One line each',
}

export const ANNA: TestPlayer = { name: 'Anna', color: 'coral' }
export const BOHDAN: TestPlayer = { name: 'Bohdan', color: 'sky' }

// Opens the page in English. Pass storage (e.g. { CURRENT_GAME: game }) to load a saved game.
// Past Welcome by default; pass onWelcome to see the launch as a player does.
export async function openGamePage({ storage = {}, onWelcome, path }: MountGamePageOptions = {}) {
  const wrapper = await mountGamePage({ storage: { LOCALE: 'en', ...storage }, onWelcome, path })
  return new GamePage(wrapper)
}

// Stubs the device's "reduce motion" setting before the page opens (WL-17).
export function stubReducedMotion() {
  const matchMedia = window.matchMedia.bind(window)
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) =>
    query.includes('prefers-reduced-motion: reduce')
      ? ({
          matches: true,
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        } as unknown as MediaQueryList)
      : matchMedia(query),
  )
}

// Fakes the clock the demo runs on (animation frames, performance.now and timers) before the
// page opens, so a spec can play the demo on with playDemo().
export function fakeDemoClock() {
  vi.useFakeTimers({
    toFake: [
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
      'setTimeout',
      'clearTimeout',
    ],
  })
}

// Records every step brought into view (SP-8..SP-10), by its text without the number, in order.
// jsdom has no layout, so a step counts as followed when the page asks the browser to scroll it
// into view; the real layout is checked by `npm run check:step-following`.
// `only: 'welcome'` leaves out the rules panel's copy of the steps.
export function watchFollowedSteps({ only }: { only?: 'welcome' } = {}) {
  const followed: string[] = []
  vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) {
    if (only === 'welcome' && !this.closest('[data-welcome]')) return
    followed.push(this.querySelector('span:last-child')?.textContent?.trim() ?? '')
  })
  return followed
}

// Records each time History brings an expanded result's header into view (HS-30): the scroll's
// behavior ('smooth' or 'auto'). jsdom has no layout, so a scroll counts when the page asks the
// browser for it; the real scroll is checked by eye.
export function watchHistoryScrolls() {
  const scrolls: (ScrollBehavior | undefined)[] = []
  vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (
    this: Element,
    options?: boolean | ScrollIntoViewOptions,
  ) {
    if (!this.matches('[data-history-header]')) return
    scrolls.push(typeof options === 'object' ? options.behavior : undefined)
  })
  return scrolls
}

// Opens the page, fills in the setup form and submits it.
export async function startGame({
  mode = 'twoPlayers',
  difficulty,
  turnRule,
  player1 = ANNA,
  player2 = BOHDAN,
  size = 2,
  first = 1,
}: StartGameOptions = {}) {
  const page = await openGamePage()
  await page.submitSetup({ mode, difficulty, turnRule, player1, player2, size, first })
  return page
}

// Starts a Versus computer game; the computer's pause runs on fake timers, so the test calls
// vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) first (flushPromises needs a real setImmediate)
export async function startComputerGame(options: Omit<StartGameOptions, 'mode' | 'player2'> = {}) {
  return startGame({ ...options, mode: 'computer' })
}

export type TestTheme = 'light' | 'dark'

// Stubs the device's light/dark setting (prefers-color-scheme) before the page opens; set() changes
// it live, like switching the phone to dark mode while the game is open (VR-11, VR-15).
// Other media queries (the board's layout) keep answering "no match".
export function stubSystemTheme(initial: TestTheme) {
  let dark = initial === 'dark'
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const isDarkQuery = (query: string) => query.includes('prefers-color-scheme: dark')
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        get matches() {
          return isDarkQuery(query) && dark
        },
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
          if (isDarkQuery(query)) listeners.add(listener)
        },
        removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
          listeners.delete(listener)
        },
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  )
  return {
    async set(theme: TestTheme) {
      dark = theme === 'dark'
      const event = { matches: dark, media: '(prefers-color-scheme: dark)' } as MediaQueryListEvent
      listeners.forEach((listener) => listener(event))
      await flushPromises()
    },
  }
}

// Stubs the screen the app is laid out on before the page opens (jsdom has no layout): the app
// shell's width, its left and right padding (the p-2 gutters plus the system bars and cutout
// Android leaves out in landscape, p-safe-2), and whether the panel sits beside the board (MB-3).
export function stubScreen({
  width,
  paddingLeft = 8,
  paddingRight = 8,
  sideBySide,
}: {
  width: number
  paddingLeft?: number
  paddingRight?: number
  sideBySide: boolean
}) {
  const isShell = (element: Element) => element.hasAttribute('data-app-shell')
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return isShell(this) ? width : 0
  })
  const computedStyle = window.getComputedStyle.bind(window)
  vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
    const style = computedStyle(element, pseudo)
    if (!isShell(element)) return style
    Object.defineProperty(style, 'paddingLeft', { value: `${paddingLeft}px` })
    Object.defineProperty(style, 'paddingRight', { value: `${paddingRight}px` })
    return style
  })
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: query.includes('min-width: 40rem') && sideBySide,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  )
}

// Value for Math.random that makes start() pick the given player out of two.
export function randomFor(first: 1 | 2) {
  return first === 1 ? 0 : 0.99
}

// an element's text as a screen reader reads it: parts hidden from assistive technology (such as
// a label's required marker `*`) are left out (GS-1, GS-2)
export function accessibleText(element: Element) {
  const copy = element.cloneNode(true) as Element
  copy.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove())
  return copy.textContent?.trim() ?? ''
}

export class GamePage {
  constructor(readonly wrapper: VueWrapper) {}

  // reload: close this page (which cancels anything pending) and open the app again
  // from whatever the game saved in localStorage
  async reload({ onWelcome }: Pick<MountGamePageOptions, 'onWelcome'> = {}) {
    this.wrapper.unmount()
    return openGamePage({ onWelcome })
  }

  // ---- Welcome (WL-1..WL-21) ----

  private get welcome() {
    return this.wrapper.find('[data-welcome]')
  }

  get isWelcomeShown() {
    return this.welcome.exists()
  }

  // Welcome's "Get it on Google Play" link, or null while it's hidden (SV-9)
  googlePlayLink() {
    const link = this.welcome.find('a[data-google-play]')
    if (!link.exists()) return null
    return { text: link.text(), href: link.attributes('href') }
  }

  // the highlighted step, the one the demo is showing (WL-10)
  welcomeCaption() {
    return this.welcome
      .get('[data-demo-steps] li button[aria-current="step"] > span:last-child')
      .text()
  }

  // chooses a step (1-6) in Welcome's list (WL-10)
  async chooseWelcomeStep(number: number) {
    await this.welcome.findAll('[data-demo-steps] button')[number - 1]!.trigger('click')
    await flushPromises()
  }

  // taps a step (1-6) in Welcome's list as a finger does: pointer down, then click (SP-10)
  async tapWelcomeStep(number: number) {
    const step = this.welcome.findAll('[data-demo-steps] button')[number - 1]!
    await step.trigger('pointerdown')
    await step.trigger('click')
    await flushPromises()
  }

  // scrolls Welcome's steps with the mouse wheel (SP-10)
  async wheelWelcomeSteps() {
    await this.welcome.get('[data-demo-steps]').trigger('wheel', { deltaY: 100 })
    await flushPromises()
  }

  // scrolls Welcome's screen with the mouse wheel over the goal, outside the steps (SP-10)
  async wheelWelcomeGoal() {
    await this.welcome.get('[data-welcome-goal]').trigger('wheel', { deltaY: 100 })
    await flushPromises()
  }

  // scrolls Welcome's screen with a finger on the goal, outside the steps (SP-10)
  async touchMoveWelcomeGoal() {
    await this.welcome.get('[data-welcome-goal]').trigger('touchmove')
    await flushPromises()
  }

  // presses on the scroll area around Welcome itself, as a drag of its scrollbar starts (SP-10)
  async pointerDownWelcomeScrollArea() {
    await this.wrapper.get('main').trigger('pointerdown')
    await flushPromises()
  }

  // lets the demo play on for a while, a frame at a time; needs fakeDemoClock()
  async playDemo(ms: number) {
    for (let played = 0; played < ms; played += 50) {
      vi.advanceTimersByTime(50)
      await flushPromises()
    }
  }

  // lets Welcome's demo play on until it shows the given step (1-6); needs fakeDemoClock()
  async playWelcomeDemoTo(number: number) {
    const step = this.welcomeSteps()[number - 1]
    for (let waited = 0; this.welcomeCaption() !== step; waited += 50) {
      if (waited > 30_000) throw new Error(`The demo never reached step ${number}`)
      await this.playDemo(50)
    }
  }

  // the goal under Welcome's title (WL-10)
  welcomeGoal() {
    return this.welcome.get('[data-welcome-goal]').text()
  }

  // the texts of the page's <h1> headings (SV-3)
  pageHeadings() {
    return this.wrapper.findAll('h1').map((h) => h.text())
  }

  // the heading above Welcome's list of steps (WL-10)
  welcomeStepsTitle() {
    return this.welcome.get('[data-demo-steps-title]').text()
  }

  // how many steps are highlighted at once (WL-10)
  highlightedStepCount() {
    return this.welcome.findAll('[data-demo-steps] button[aria-current="step"]').length
  }

  // every step, in order, as the list shows it, without its number (WL-10, WL-18)
  welcomeSteps() {
    return this.welcome
      .findAll('[data-demo-steps] li button > span:last-child')
      .map((step) => step.text())
  }

  // whether the demo's picture is hidden from screen readers (WL-18)
  isDemoHiddenFromAssistiveTech() {
    return this.welcome.get('svg[data-demo-board]').attributes('aria-hidden') === 'true'
  }

  // what the demo's picture shows: lines drawn and each player's score (WL-9, WL-17)
  demoBoard() {
    const board = this.welcome.get('svg[data-demo-board]')
    return {
      lines: board.findAll('[data-demo-line]').length,
      coral: Number(board.get('[data-demo-score="coral"]').text().replace('★', '').trim()),
      teal: Number(board.get('[data-demo-score="teal"]').text().replace('★', '').trim()),
      winner: board.find('[data-demo-score="coral"]').text().includes('★') ? 'coral' : null,
      squareLetters: board.findAll('[data-demo-square-letter]').map((letter) => letter.text()),
      // each drawn line's color, in the order they were drawn (ET-39)
      lineColors: board.findAll('[data-demo-line]').map((line) => line.attributes('stroke')),
    }
  }

  // the Welcome button that leads to Settings, as it is shown (SP-3)
  get startButtonLabel() {
    return this.welcome.get('button[data-welcome-start]').text().trim()
  }

  async clickStart() {
    await this.welcome.get('button[data-welcome-start]').trigger('click')
    await flushPromises()
  }

  private get homeButton() {
    return this.header.find('button[data-home-button]')
  }

  get hasHomeButton() {
    return this.homeButton.exists()
  }

  homeButtonLabel() {
    return this.homeButton.attributes('aria-label')
  }

  // Home may step back in the browser history, so wait for that navigation (SP-6)
  async clickHome() {
    await this.afterNavigation(() => this.homeButton.trigger('click'))
  }

  // the screen heading holding keyboard focus, by its text, or null
  focusedHeading() {
    const active = document.activeElement
    return active && /^H[1-6]$/.test(active.tagName) ? active.textContent?.trim() : null
  }

  text() {
    return this.wrapper.text()
  }

  // ---- header ----

  private get header() {
    return this.wrapper.get('header')
  }

  // the game name at the start of the header (VR-18, VR-22)
  headerTitle() {
    return this.header
      .get('[data-app-title]')
      .text()
      .replace(/\u00ad/g, '')
  }

  // the game name as a screen reader reads it, and the screen width (px) below which it is hidden
  // on screen, or null when it always shows (HS-23). jsdom has no layout, so this reads the
  // Tailwind classes.
  headerTitleShown() {
    const title = this.header.get('[data-app-title]').element
    const hiding = [title, ...title.querySelectorAll('*')]
      .flatMap((el) => [...el.classList])
      .map((c) => /^max-\[(\d+)px\]:sr-only$/.exec(c))
      .find((match) => match)
    return {
      text: accessibleText(title).replace(/­/g, ''),
      hiddenBelow: hiding ? Number(hiding[1]) + 1 : null,
    }
  }

  // the header's buttons by their accessible names, in order
  headerButtonLabels() {
    return this.header.findAll('button').map((button) => button.attributes('aria-label'))
  }

  // the logo in the header: decorative (hidden from screen readers) and placed before the game name (VR-18)
  headerLogo() {
    const logo = this.header.find('[data-app-logo]')
    if (!logo.exists()) return null
    const title = this.header.get('[data-app-title]').element
    return {
      decorative: logo.attributes('aria-hidden') === 'true',
      beforeTitle: Boolean(
        logo.element.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    }
  }

  private get themeButton() {
    return this.header.get('button[data-theme-toggle]')
  }

  // what the theme button says it switches to, e.g. 'Dark theme' (VR-16)
  themeButtonLabel() {
    return this.themeButton.attributes('aria-label')
  }

  async toggleTheme() {
    await this.themeButton.trigger('click')
    await flushPromises()
  }

  // the theme the page is drawn in: the root element's data-theme
  theme(): TestTheme | null {
    const theme = document.documentElement.dataset.theme
    return theme === 'light' || theme === 'dark' ? theme : null
  }

  // ---- layout ----

  // how the app is laid out (MB-11): the shell is the screen's height and never scrolls; the
  // header sits above the one scrolling <main>, which holds the screen, and the footer (if any)
  // below it. jsdom has no layout, so this reads the structure and the classes that make it so.
  layout() {
    const shell = this.wrapper.get('[data-app-shell]')
    const mains = shell.findAll('main')
    const main = mains[0]
    const footer = shell.find('footer[data-app-footer]')
    const inMain = (selector: string) => main?.find(selector).exists() ?? false
    const screen = ['form', '[data-privacy-screen]', 'button[aria-label^="Dot row"]'].find(inMain)
    return {
      shellFillsScreen: shell.classes().includes('h-app'),
      shellScrolls: !shell.classes().includes('overflow-hidden'),
      mains: mains.length,
      mainScrolls: Boolean(main?.classes().includes('overflow-y-auto')),
      headerAboveMain: Boolean(
        main && !main.find('header').exists() && follows(main.element, shell.get('header').element),
      ),
      screenInMain: screen !== undefined,
      footer: !footer.exists()
        ? null
        : {
            belowMain: Boolean(
              main && !main.find('footer').exists() && follows(footer.element, main.element),
            ),
          },
    }
  }

  // ---- footer ----

  // the setup screen's footer links, in order, or null when there is no footer (FT-1, FT-2)
  footerLinks() {
    const footer = this.wrapper.find('footer[data-app-footer]')
    if (!footer.exists()) return null
    return footer.findAll('a').map((link) => ({
      text: link.text(),
      href: link.attributes('href'),
      tall: link.classes().includes('min-h-11'),
    }))
  }

  // ---- privacy screen ----

  // the footer's Privacy link: opens the in-app privacy screen (FT-4, PV-2)
  async openPrivacy() {
    await this.wrapper.get('footer[data-app-footer] [data-footer-privacy]').trigger('click')
    await flushPromises()
  }

  // what the privacy screen shows, or null when it isn't open (PV-1, PV-2)
  privacyScreen() {
    const screen = this.wrapper.find('[data-privacy-screen]')
    if (!screen.exists()) return null
    const content = screen.get('[data-privacy-content]')
    return {
      lang: content.attributes('lang'),
      title: content.get('h1').text(),
      updated: content.get('[data-privacy-updated]').text(),
      version: content.get('[data-privacy-version]').text(),
      author: content.get('[data-privacy-author]').text(),
      links: content.findAll('a').map((link) => link.attributes('href')),
      back: screen.get('[data-privacy-back]').text(),
    }
  }

  // Back: jsdom delivers the history traversal (popstate) some tasks later, so wait for the
  // router to finish that navigation, then for the screen it leads to to render
  async closePrivacy() {
    await this.afterNavigation(() => this.wrapper.get('[data-privacy-back]').trigger('click'))
  }

  // ---- History (HS-8..HS-13) ----

  private get historyButton() {
    return this.header.find('button[data-history-button]')
  }

  // the header's history button's accessible name, or null when the screen has none (HS-8)
  historyButtonLabel() {
    return this.historyButton.exists() ? this.historyButton.attributes('aria-label')! : null
  }

  async openHistory() {
    await this.historyButton.trigger('click')
    await flushPromises()
  }

  // what History shows, or null when it isn't open: its title, the line under it saying how many
  // results are kept, the Settings button, the empty-state line (null
  // when there are results) and each result's row, top to bottom (HS-10..HS-13)
  historyScreen() {
    const screen = this.wrapper.find('[data-history-screen]')
    if (!screen.exists()) return null
    const empty = screen.find('[data-history-empty]')
    return {
      title: screen.get('h1').text(),
      subtitle: screen.get('[data-history-subtitle]').text(),
      settings: screen.get('[data-history-settings]').text(),
      empty: empty.exists() ? empty.text() : null,
      rows: screen.findAll('[data-history-row]').map(({ element: row }) => {
        const tag = (name: string) => readText(row.querySelector(`[data-history-${name}]`))
        const players = [...row.querySelectorAll('[data-history-player]')].map((player) => ({
          name: accessibleText(player.querySelector('[data-history-name]')!),
          color: swatchKeyOfRgb(
            player.querySelector<HTMLElement>('[data-history-color]')?.style.backgroundColor,
          ),
          trophy: !!player.querySelector('svg[data-icon="trophy"]'),
          robot: !!player.querySelector(ROBOT),
        }))
        return {
          date: tag('date'),
          player1: players[0],
          score: tag('score'),
          player2: players[1],
          draw: tag('draw'),
          size: tag('size'),
          opponent: tag('opponent'),
          stopped: tag('stopped'),
        }
      }),
    }
  }

  private get historyHeaders() {
    return this.wrapper.findAll('[data-history-screen] button[data-history-header]')
  }

  // the index of the result History shows expanded (its header's aria-expanded), or null when
  // none is (HS-25, HS-26, HS-28)
  expandedHistoryResult() {
    const index = this.historyHeaders.findIndex(
      (header) => header.attributes('aria-expanded') === 'true',
    )
    return index === -1 ? null : index
  }

  // what each History header's aria-controls points at, top result first: 'content' for rendered
  // content, 'missing' for an id nothing on the page has, null when it has none (HS-33)
  historyHeaderControls() {
    return this.historyHeaders.map((header) => {
      const id = header.attributes('aria-controls')
      if (!id) return null
      return document.getElementById(id) ? 'content' : 'missing'
    })
  }

  // taps a result's header, top result 0, focusing it first as a click or a key does: expands the
  // result, or collapses it when it is the expanded one (HS-24, HS-28)
  async toggleHistoryResult(index: number) {
    const header = this.historyHeaders[index]
    if (!header) throw new Error(`No history result ${index}`)
    ;(header.element as HTMLElement).focus()
    await header.trigger('click')
    await flushPromises()
  }

  // lets History's running collapse or expand step end (HS-27). Needs faked setTimeout: jsdom
  // fires no transitionend, so the step's fallback timer ends it
  async finishHistoryStep() {
    vi.runOnlyPendingTimers()
    await flushPromises()
  }

  // the index of the focused History header, or null when focus is elsewhere (HS-30)
  focusedHistoryResult() {
    const index = this.historyHeaders.findIndex(
      (header) => header.element === document.activeElement,
    )
    return index === -1 ? null : index
  }

  // the expanded result's content, or null when none shows: the region's accessible name (from
  // the header that names it) and whether that header's aria-controls points at it (HS-33), the
  // result card's headline, card and reason, the result panel's buttons, and its board's line
  // count and whether it's locked (HS-16, HS-17). A second rendered content fails the read (HS-26).
  // The board's lines and squares read through line() and square().
  expandedHistoryContent() {
    const regions = this.wrapper.findAll('[data-history-screen] [role="region"]')
    if (regions.length === 0) return null
    if (regions.length > 1) throw new Error(`${regions.length} History results show their content`)
    const region = regions[0]!.element
    const labelledBy = region.getAttribute('aria-labelledby')
    const header = labelledBy ? document.getElementById(labelledBy) : null
    const expanded = this.historyHeaders[this.expandedHistoryResult() ?? -1]?.element
    return {
      name: header ? accessibleText(header).replace(/\s+/g, ' ') : null,
      namedByExpandedHeader: !!header && header === expanded,
      controlledByExpandedHeader:
        !!region.id && expanded?.getAttribute('aria-controls') === region.id,
      headline: this.resultHeadline(),
      card: this.resultCard(),
      reason: readText(region.querySelector('[data-result-reason]')),
      buttons: this.resultButtons().map((button) => button.label),
      lineCount: this.lineCount,
      locked: this.isBoardLocked,
    }
  }

  // presses History's Settings button, which opens Settings, and waits for it (HS-9, RP-16)
  async openSettingsFromHistory() {
    await this.afterNavigation(() => this.wrapper.get('[data-history-settings]').trigger('click'))
  }

  // runs an action that navigates, then waits for the navigation and the screen it leads to
  async afterNavigation(action: () => unknown) {
    const router = this.wrapper.vm.$router
    const navigated = new Promise<void>((resolve, reject) => {
      const stop = router.afterEach((_to, _from, failure) => {
        stop()
        if (failure) reject(failure)
        else resolve()
      })
    })
    await action()
    await navigated
    await flushPromises()
  }

  // how many entries the browser history holds, and whether browser Back stays in the app
  get historyLength() {
    return window.history.length
  }

  get canGoBack() {
    return !!(window.history.state as { back?: unknown } | null)?.back
  }

  // the address browser Back leads to, or null when it leaves the app
  get previousPath() {
    const back = (window.history.state as { back?: unknown } | null)?.back
    return typeof back === 'string' ? back : null
  }

  // the address the app shows, e.g. '/settings' (WL-1)
  get path() {
    return this.wrapper.vm.$router.currentRoute.value.path
  }

  // ---- document ----

  private get languageButton() {
    return this.header.get('button[data-language-button]')
  }

  private get languageRows() {
    return [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
  }

  // the header's language button (LG-1, LG-4): the current key, its name for assistive
  // technology, and how it announces its menu
  languageButtonState() {
    const button = this.languageButton
    return {
      text: button.text(),
      label: button.attributes('aria-label'),
      hasPopup: button.attributes('aria-haspopup'),
      expanded: button.attributes('aria-expanded'),
    }
  }

  async clickLanguageButton() {
    await this.languageButton.trigger('click')
    await flushPromises()
  }

  // the open menu's rows in order, or null when it's closed (LG-1, LG-2)
  languageMenu() {
    if (!document.querySelector('[role="menu"]')) return null
    return this.languageRows.map((row) => ({
      key: row.querySelector('[data-language-key]')?.textContent?.trim(),
      name: row.querySelector('[data-language-name]')?.textContent?.trim(),
      nameLang: row.querySelector('[data-language-name]')?.getAttribute('lang'),
      checked: row.getAttribute('aria-checked') === 'true',
      ticked: row.querySelector('[data-icon="check"]') !== null,
    }))
  }

  // the menu's accessible name
  languageMenuLabel() {
    return document.querySelector('[role="menu"]')?.getAttribute('aria-label') ?? null
  }

  // taps a row of the open menu, by its key (EN, УК, …)
  async chooseLanguageRow(key: string) {
    const row = this.languageRows.find(
      (candidate) => candidate.querySelector('[data-language-key]')?.textContent?.trim() === key,
    )
    if (!row) throw new Error(`No language row ${key}`)
    row.click()
    await flushPromises()
  }

  focusLanguageButton() {
    ;(this.languageButton.element as HTMLElement).focus()
  }

  // what holds the focus: a language row's key, 'button' for the language button, else null
  languageFocus() {
    const active = document.activeElement
    if (active === this.languageButton.element) return 'button'
    const row = active?.closest('[role="menuitemradio"]')
    return row?.querySelector('[data-language-key]')?.textContent?.trim() ?? null
  }

  // clicks the open menu's padding, which can't take focus, so focus falls to the page (LG-4)
  async clickLanguageMenuPadding() {
    const menu = document.querySelector<HTMLElement>('[role="menu"]')
    if (!menu) throw new Error('The language menu is closed')
    menu.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    ;(document.activeElement as HTMLElement | null)?.blur()
    menu.click()
    await flushPromises()
  }

  async tapOutsideLanguageMenu() {
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
  }

  // ends in the given language, through the menu, only if it's not on already
  async switchLanguage(locale: AppLocale) {
    if (document.documentElement.lang === locale) return
    await this.clickLanguageButton()
    await this.chooseLanguageRow(LANGUAGES.find(({ code }) => code === locale)?.key ?? 'EN')
  }

  // the install manifest the page links to; it names the installed app (VR-50, VR-51)
  manifestHref() {
    return document.head.querySelector('link[rel="manifest"]')?.getAttribute('href') ?? null
  }

  // the page's <meta name="description"> (SV-1)
  metaDescription() {
    return document.head.querySelector('meta[name="description"]')?.getAttribute('content') ?? null
  }

  // ---- rules panel (VR-23..VR-31) ----

  private get rulesButton() {
    return this.header.get<HTMLButtonElement>('button[data-rules-button]')
  }

  private get rulesPanel() {
    return this.wrapper.find<HTMLElement>('[role="dialog"][data-rules-panel]')
  }

  // what the header's info button tells assistive technology (VR-29)
  rulesButtonState() {
    return {
      label: this.rulesButton.attributes('aria-label'),
      expanded: this.rulesButton.attributes('aria-expanded'),
    }
  }

  // where the page has an info button labelled like the header's: 'header' or 'page' for each (NG-9)
  rulesInfoButtons() {
    const label = this.rulesButton.attributes('aria-label')
    return this.wrapper
      .findAll('button')
      .filter((button) => button.attributes('aria-label') === label)
      .map((button) => (this.header.element.contains(button.element) ? 'header' : 'page'))
  }

  // Opens the panel with the header's info button.
  // The button doesn't get focus first: Safari and touch screens don't focus a clicked button (UP-2).
  async openRules() {
    ;(document.activeElement as HTMLElement | null)?.blur()
    await this.rulesButton.trigger('click')
    await flushPromises()
  }

  async closeRules(how: 'button' | 'backdrop' | 'escape') {
    if (how === 'button') await this.rulesPanel.get('button[data-rules-close]').trigger('click')
    if (how === 'backdrop') await this.wrapper.get('[data-rules-backdrop]').trigger('click')
    if (how === 'escape') {
      const target = (document.activeElement ?? document.body) as HTMLElement
      target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    }
    await flushPromises()
  }

  isRulesOpen() {
    return this.rulesPanel.exists()
  }

  // the panel's accessible name: the text of the element it is labelled by
  rulesPanelName() {
    const panel = this.rulesPanel.element
    if (panel.getAttribute('aria-modal') !== 'true') throw new Error('The rules panel is not modal')
    const id = panel.getAttribute('aria-labelledby')
    return id ? document.getElementById(id)?.textContent?.trim() : undefined
  }

  // The open panel's header row and what scrolls (SP-1, SP-2): the heading that labels the panel
  // when it sits in the row, whether ✕ shares the row, whether the row stays put outside the
  // scroll area, and whether the goal and steps scroll below it.
  rulesHeader() {
    const panel = this.rulesPanel.element
    const row = panel.querySelector<HTMLElement>('[data-rules-header]')
    const scrollArea = panel.querySelector<HTMLElement>('[data-rules-scroll]')
    const id = panel.getAttribute('aria-labelledby')
    const heading = id ? document.getElementById(id) : null
    const close = panel.querySelector('button[data-rules-close]')
    return {
      title: row && heading && row.contains(heading) ? heading.textContent?.trim() : undefined,
      hasClose: !!row && !!close && row.contains(close),
      staysPut: !!row && !!scrollArea && !scrollArea.contains(row) && !row.contains(scrollArea),
      contentScrolls:
        !!scrollArea &&
        !!scrollArea.querySelector('[data-rules-goal]') &&
        !!scrollArea.querySelector('ol[data-demo-steps]'),
    }
  }

  // how many headings the open panel shows (the steps add none of their own in the panel)
  rulesHeadingCount() {
    return this.rulesPanel.findAll('h1, h2, h3, h4').length
  }

  // the steps, joined, as the open panel shows them
  rulesText() {
    return this.rulesPanel.get('ol[data-demo-steps]').text()
  }

  // each step as the open panel shows it, without its number (RL-1)
  rulesPoints() {
    return this.rulesPanel
      .findAll('ol[data-demo-steps] > li > button > span:last-child')
      .map((point) => point.text())
  }

  // chooses a step (1-6) in the open panel's list (WL-10)
  async chooseRulesStep(number: number) {
    await this.rulesPanel.findAll('ol[data-demo-steps] button')[number - 1]!.trigger('click')
    await flushPromises()
  }

  // the panel's highlighted step (WL-10)
  rulesCurrentStep() {
    return this.rulesPanel
      .get('ol[data-demo-steps] button[aria-current="step"] > span:last-child')
      .text()
  }

  // the goal under the open panel's heading (RL-1)
  rulesGoal() {
    return this.rulesPanel.get('[data-rules-goal]').text()
  }

  // whether the open panel plays the demo (RL-1)
  get hasRulesDemo() {
    return this.rulesPanel.find('svg[data-demo-board]').exists()
  }

  // how many of the open panel's steps are highlighted (RL-1)
  rulesHighlightedStepCount() {
    return this.rulesPanel.findAll('ol[data-demo-steps] button[aria-current="step"]').length
  }

  // whether any rules text is shown on the page itself, outside the panel (VR-28)
  hasInlineRules() {
    return this.wrapper.findAll('ol').some((ol) => !ol.element.closest('[data-rules-panel]'))
  }

  // where keyboard focus is
  focus(): 'rules panel' | 'info button' | 'elsewhere' {
    const active = document.activeElement
    if (active && this.rulesPanel.exists() && this.rulesPanel.element.contains(active)) {
      return 'rules panel'
    }
    if (active === this.rulesButton.element) return 'info button'
    return 'elsewhere'
  }

  // Presses Tab (or Shift+Tab) the way a browser does: the page may handle the key; if it doesn't,
  // focus moves to the next (previous) focusable element of the document.
  async pressTab({ shift = false } = {}) {
    const active = (document.activeElement ?? document.body) as HTMLElement
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: shift,
      bubbles: true,
      cancelable: true,
    })
    if (active.dispatchEvent(event)) {
      const focusable = [
        ...document.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select, textarea, a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ]
      const index = focusable.indexOf(active)
      const next = focusable[(index + (shift ? -1 : 1) + focusable.length) % focusable.length]
      next?.focus()
    }
    await flushPromises()
  }

  // presses a key (e.g. 'ArrowRight') on whatever has keyboard focus
  async pressKey(key: string) {
    const active = (document.activeElement ?? document.body) as HTMLElement
    active.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    await flushPromises()
  }

  // ---- setup screen ----

  get isSetupShown() {
    return this.wrapper.find('form').exists()
  }

  // whether setup still opens with the goal sentence and How to play link (removed by WL-13)
  get hasSetupGoal() {
    return this.wrapper.find('[data-setup-goal]').exists()
  }

  async submitSetup({
    mode,
    difficulty,
    turnRule,
    player1,
    player2,
    size,
    first,
  }: Required<Omit<StartGameOptions, 'difficulty' | 'turnRule'>> &
    Pick<StartGameOptions, 'difficulty' | 'turnRule'>) {
    await this.chooseMode(mode)
    if (turnRule) await this.chooseTurnRule(turnRule)
    if (mode === 'computer' && difficulty) await this.chooseDifficulty(difficulty)
    await this.input('player1.name').setValue(player1.name)
    if (mode === 'twoPlayers') {
      // the other player's default may be the swatch player 1 wants, so it moves first (VR-36)
      if (this.selectedSwatch(2) === player1.color) await this.pickSwatch(2, player2.color)
      await this.pickSwatch(1, player1.color)
      await this.input('player2.name').setValue(player2.name)
      await this.pickSwatch(2, player2.color)
    } else {
      await this.pickSwatch(1, player1.color)
    }
    await this.input('size').setValue(String(size))
    await this.withFirstPlayer(first, () => this.submitSetupForm())
  }

  // the Settings button that starts the game, as it is shown (SP-4)
  get setupPlayLabel() {
    return this.wrapper.get('form button[type="submit"]').text().trim()
  }

  // the setup form's buttons in the order they show, by their text (SP-5)
  setupButtons() {
    return this.wrapper
      .findAll('form [data-setup-actions] button')
      .map((button) => button.text().trim())
  }

  // Settings' Back, which returns to Welcome like Home (SP-5, SP-6)
  async clickSetupBack() {
    await this.afterNavigation(() =>
      this.wrapper.get('form button[data-setup-back]').trigger('click'),
    )
  }

  // submits the setup form as it is filled in
  async submitSetupForm() {
    await this.wrapper.get('form').trigger('submit')
    await flushPromises()
  }

  input(id: 'player1.name' | 'player2.name' | 'size') {
    return this.wrapper.find<HTMLInputElement>(`[id="${id}"]`)
  }

  // what a name field holds
  nameValue(id: 'player1.name' | 'player2.name') {
    return this.input(id).element.value
  }

  // what the size field holds
  sizeValue() {
    return this.input('size').element.value
  }

  // from a game in progress: Stop, the result's Settings, then close the app and open it again,
  // which lands on Settings (no saved game)
  async relaunchOnSettings() {
    await this.stopGame()
    await this.openSettings()
    return this.reload()
  }

  // types into a name field without leaving it
  async typeName(id: 'player1.name' | 'player2.name', name: string) {
    await this.input(id).setValue(name)
    await flushPromises()
  }

  // the error shown under a name field, or '' with none
  nameError(id: 'player1.name' | 'player2.name') {
    const field = this.input(id).element.parentElement
    return field?.querySelector('[data-field-error]')?.textContent?.trim() ?? ''
  }

  // a setup field's label as it is shown, with its required marker, e.g. 'Name *'
  fieldLabel(id: 'player1.name' | 'player2.name' | 'size') {
    return this.label(id).text().trim()
  }

  // a setup field's label as a screen reader reads it: parts hidden from assistive technology
  // (such as the required marker) are left out
  fieldAccessibleLabel(id: 'player1.name' | 'player2.name' | 'size') {
    return accessibleText(this.label(id).element)
  }

  // whether a setup field is announced as required
  isRequired(id: 'player1.name' | 'player2.name' | 'size') {
    const input = this.input(id)
    return (
      input.attributes('aria-required') === 'true' || input.attributes('required') !== undefined
    )
  }

  private label(id: 'player1.name' | 'player2.name' | 'size') {
    return this.wrapper.get(`label[for="${id}"]`)
  }

  // the options of a labelled switch (radiogroup), e.g. 'Game mode'
  private switchOptions(label: string) {
    const group = this.wrapper.find(`[role="radiogroup"][aria-label="${label}"]`)
    return group.exists() ? group.findAll('[role="radio"]') : []
  }

  private async chooseOption(label: string, optionLabel: string) {
    const option = this.switchOptions(label).find((el) => el.text() === optionLabel)
    if (!option) throw new Error(`No "${optionLabel}" in "${label}"`)
    await option.trigger('click')
    await flushPromises()
  }

  private selectedOption<T extends string>(label: string, labels: Record<T, string>): T | null {
    const checked = this.switchOptions(label).find((el) => el.attributes('aria-checked') === 'true')
    const entry = Object.entries(labels).find(([, text]) => text === checked?.text())
    return (entry?.[0] as T) ?? null
  }

  async chooseMode(mode: TestGameMode) {
    await this.chooseOption('Game mode', MODE_LABELS[mode])
  }

  // which option (0-based) the game mode switch's sliding highlight is on (VC-25)
  modeHighlightPosition() {
    const thumb = this.wrapper.get(
      '[role="radiogroup"][aria-label="Game mode"] [data-switch-thumb]',
    )
    return Number(thumb.attributes('data-position'))
  }

  // the checked game mode
  selectedMode(): TestGameMode | null {
    return this.selectedOption('Game mode', MODE_LABELS)
  }

  get hasDifficultySwitch() {
    return this.switchOptions('Difficulty').length > 0
  }

  async chooseDifficulty(difficulty: TestDifficulty) {
    await this.chooseOption('Difficulty', DIFFICULTY_LABELS[difficulty])
  }

  // the checked difficulty, or null when the switch isn't shown
  selectedDifficulty(): TestDifficulty | null {
    return this.selectedOption('Difficulty', DIFFICULTY_LABELS)
  }

  // the hint that describes the difficulty switch for assistive technology (aria-describedby), as
  // shown below the switch, or null when there is none (VC-26)
  difficultyHint() {
    return this.switchHint('Difficulty')
  }

  get hasTurnRuleSwitch() {
    return this.switchOptions('Turn rule').length > 0
  }

  async chooseTurnRule(turnRule: TestTurnRule) {
    await this.chooseOption('Turn rule', TURN_RULE_LABELS[turnRule])
  }

  // In any language (TU-8): the turn rule switch is the second switch on Settings, right below
  // the game mode switch; its label, its options in order and the hint below it
  translatedTurnRule() {
    const group = this.segmentedSwitches()[1]!
    const id = group.attributes('aria-describedby')
    return {
      label: group.attributes('aria-label'),
      options: group.findAll('[role="radio"]').map((el) => el.text()),
      hint: id ? document.getElementById(id)?.textContent?.trim() : undefined,
    }
  }

  // picks a turn rule by its place in the switch, in any language (TU-8)
  async chooseTurnRuleAt(index: number) {
    await this.segmentedSwitches()[1]!.findAll('[role="radio"]')[index]!.trigger('click')
    await flushPromises()
  }

  // the checked turn rule, or null when the switch isn't shown
  selectedTurnRule(): TestTurnRule | null {
    return this.selectedOption('Turn rule', TURN_RULE_LABELS)
  }

  // the hint that describes the turn rule switch (aria-describedby), as shown below it (TU-3, TU-4)
  turnRuleHint() {
    return this.switchHint('Turn rule')
  }

  // the switches on Settings by their label, top to bottom (TU-1)
  setupSwitches() {
    return this.segmentedSwitches().map((el) => el.attributes('aria-label'))
  }

  private segmentedSwitches() {
    return (
      this.wrapper
        .findAll('form [role="radiogroup"][aria-label]')
        // a switch has a sliding highlight; the color swatches don't (VC-25)
        .filter((el) => el.find('[data-switch-thumb]').exists())
    )
  }

  // the hint below a switch, which describes it for assistive technology, or null when none
  private switchHint(label: string) {
    const group = this.wrapper.find(`[role="radiogroup"][aria-label="${label}"]`)
    const id = group.exists() ? group.attributes('aria-describedby') : undefined
    if (!id) return null
    const hint = document.getElementById(id)
    if (!hint) return null
    const followsSwitch = Boolean(
      group.element.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING,
    )
    if (!followsSwitch) throw new Error(`The ${label} hint must sit below the switch`)
    return hint.textContent!.trim()
  }

  // the hint that describes the size input for assistive technology (aria-describedby), as shown
  // below the input, or null when there is none (GS-2)
  sizeHint() {
    const hint = this.sizeHintElement()
    return hint ? hint.textContent!.trim() : null
  }

  // the messages shown under the size input, top to bottom: its hint, then any validation
  // error (GS-2)
  sizeMessages() {
    const hint = this.sizeHintElement()
    if (!hint) return []
    const errors = this.wrapper
      .findAll('form [data-field-error]')
      .map((el) => el.element)
      .filter((el) => el.parentElement === hint.parentElement)
    return [hint, ...errors]
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map((el) => el.textContent!.trim())
  }

  // what assistive technology reads as the size input's description: the text of every element
  // its aria-describedby points at, in order (GS-2)
  sizeDescription() {
    return this.sizeDescribedBy().map((el) => el.textContent!.trim())
  }

  // whether the size input is announced as invalid (GS-2)
  isSizeInvalid() {
    return this.input('size').attributes('aria-invalid') === 'true'
  }

  private sizeDescribedBy() {
    const input = this.input('size')
    const ids = input.exists() ? (input.attributes('aria-describedby') ?? '') : ''
    return ids
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)
  }

  private sizeHintElement() {
    const input = this.input('size')
    const hint = this.sizeDescribedBy()[0] ?? null
    if (!hint) return null
    const followsInput = Boolean(
      input.element.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING,
    )
    if (!followsInput) throw new Error('The size hint must sit below the input')
    return hint
  }

  // the fieldsets of the setup form by legend, e.g. ['You', 'Opponent'] or ['Player 1', 'Player 2']
  setupFieldsets() {
    return this.wrapper.findAll('fieldset legend').map((legend) => legend.text())
  }

  // a person's fieldset on setup ("Player 1", or "You" in Versus computer mode), found by its
  // name field so it works in any language
  private playerFieldset(player: 1 | 2) {
    return this.wrapper
      .findAll('fieldset')
      .find((el) => el.find(`[id="player${player}.name"]`).exists())
  }

  // a person's color swatches on setup: the fieldset's radiogroup (VR-32, VR-34)
  private swatchGroup(player: 1 | 2) {
    const group = this.playerFieldset(player)?.find('[role="radiogroup"]')
    return group?.exists() ? group : null
  }

  private swatchOptions(player: 1 | 2) {
    return this.swatchGroup(player)?.findAll('[role="radio"]') ?? []
  }

  // the swatch group's accessible name, e.g. 'Color' (VR-34)
  swatchGroupLabel(player: 1 | 2) {
    return this.swatchGroup(player)?.attributes('aria-label') ?? null
  }

  // the swatch names a person can pick from, as a screen reader reads them in the page's
  // language, e.g. ['Coral', …]
  swatchNames(player: 1 | 2) {
    return this.swatchOptions(player).map((el) => el.attributes('aria-label'))
  }

  async pickSwatch(player: 1 | 2, color: SwatchKey) {
    const swatch = this.swatchOptions(player).find(
      (el) => el.attributes('aria-label') === SWATCHES[color].name,
    )
    if (!swatch) throw new Error(`No ${color} swatch for player ${player}`)
    await swatch.trigger('click')
    await flushPromises()
  }

  // the swatches a person's Tab key stops on (roving tabindex: only the checked one, VR-34)
  swatchTabStops(player: 1 | 2): SwatchKey[] {
    return this.swatchOptions(player)
      .filter((el) => el.attributes('tabindex') !== '-1')
      .map((el) => swatchKeyOf(el.attributes('aria-label')))
      .filter((key): key is SwatchKey => key !== null)
  }

  // puts keyboard focus on a person's swatch, as Tab into the group would
  focusSwatch(player: 1 | 2, color: SwatchKey) {
    const swatch = this.swatchOptions(player).find(
      (el) => el.attributes('aria-label') === SWATCHES[color].name,
    )
    if (!swatch) throw new Error(`No ${color} swatch for player ${player}`)
    ;(swatch.element as HTMLElement).focus()
  }

  // the swatch of a person that has keyboard focus, or null
  focusedSwatch(player: 1 | 2): SwatchKey | null {
    const focused = this.swatchOptions(player).find((el) => el.element === document.activeElement)
    return focused ? swatchKeyOf(focused.attributes('aria-label')) : null
  }

  // the checked swatch of a person, or null
  selectedSwatch(player: 1 | 2): SwatchKey | null {
    const checked = this.swatchOptions(player).find(
      (el) => el.attributes('aria-checked') === 'true',
    )
    return swatchKeyOf(checked?.attributes('aria-label'))
  }

  // the validation messages the setup form shows
  setupErrors() {
    return this.wrapper.findAll('form [data-field-error]').map((el) => el.text())
  }

  // the setup's read-only Opponent field in Versus computer mode
  setupOpponent() {
    const fieldset = this.wrapper
      .findAll('fieldset')
      .find((el) => el.find('legend').text() === 'Opponent')
    if (!fieldset) return null
    const swatch = fieldset.find<HTMLElement>('[data-color]')
    return {
      name: fieldset.find('[data-name]').text(),
      color: swatch.element.style.backgroundColor,
      hasRobot: fieldset.find(ROBOT).exists(),
    }
  }

  // ---- board ----

  // the board's outer width in px, border included, and the width of one square (MB-3)
  boardSize() {
    const firstDot = this.dot([0, 0]).element.style
    const nextDot = this.dot([0, 1]).element.style
    const board = this.dot([0, 0]).element.parentElement as HTMLElement
    return {
      width: parseFloat(board.style.width),
      cell: parseFloat(nextDot.left) - parseFloat(firstDot.left),
    }
  }

  dot([row, col]: DotPosition) {
    const dot = this.wrapper.find<HTMLButtonElement>(
      `button[aria-label="Dot row ${row + 1}, column ${col + 1}"]`,
    )
    if (!dot.exists()) throw new Error(`No dot at ${row},${col}`)
    return dot
  }

  get dotCount() {
    return this.wrapper.findAll('button[aria-label^="Dot row"]').length
  }

  dotState(position: DotPosition): DotState {
    const dot = this.dot(position)
    if (dot.element.disabled) return 'idle'
    if (dot.attributes('aria-pressed') === 'true') return 'selected'
    // a target ring is dashed, a start ring is solid
    return dot.find('.border-dashed').exists() ? 'target' : 'start'
  }

  // every dot in the given state, as [row, col], sorted by row then column
  dotsIn(state: DotState): DotPosition[] {
    return this.wrapper
      .findAll<HTMLButtonElement>('button[aria-label^="Dot row"]')
      .map((button) => {
        const [, row, col] = button.attributes('aria-label')!.match(/row (\d+), column (\d+)/)!
        return [Number(row) - 1, Number(col) - 1] as DotPosition
      })
      .filter((position) => this.dotState(position) === state)
  }

  // A disabled dot can't be clicked by a player; clicking it here still fires nothing.
  async clickDot(position: DotPosition) {
    await this.dot(position).trigger('click')
  }

  async drawLine(from: DotPosition, to: DotPosition) {
    await this.clickDot(from)
    await this.clickDot(to)
  }

  // draws the lines in order, one per turn
  async drawLines(lines: [DotPosition, DotPosition][]) {
    for (const [from, to] of lines) await this.drawLine(from, to)
  }

  // The board places lines and squares at dot centers, so they are found by position.
  private center(position: DotPosition) {
    const style = this.dot(position).element.style
    return {
      x: parseFloat(style.left) + parseFloat(style.width) / 2,
      y: parseFloat(style.top) + parseFloat(style.height) / 2,
    }
  }

  private findAllAt(elements: DOMWrapper<HTMLElement>[], x: number, y: number) {
    return elements.filter(
      ({ element }) => parseFloat(element.style.left) === x && parseFloat(element.style.top) === y,
    )
  }

  private get lineElements() {
    return this.wrapper.findAll<HTMLElement>('.rounded-\\[2px\\]')
  }

  get lineCount() {
    return this.lineElements.length
  }

  // the colors of every drawn line, as CSS rgb() strings
  lineColors() {
    return this.lineElements.map(({ element }) => element.style.backgroundColor)
  }

  // the drawn line between two neighboring dots, or null; color is the CSS rgb() string
  line(a: DotPosition, b: DotPosition) {
    // a line starts at its top or left dot, offset by half its 4 px width
    const [from, to] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a]
    const isHorizontal = from[0] === to[0]
    const { x, y } = this.center(from)
    const line = this.findAllAt(this.lineElements, x - 2, y - 2).find(({ element }) => {
      const { width, height } = element.style
      return isHorizontal === parseFloat(width) > parseFloat(height)
    })
    return line ? { color: line.element.style.backgroundColor } : null
  }

  // the drawn lines highlighted as the computer's last turn: a 4 px box-shadow halo (CM-18, ET-31)
  get highlightedLineCount() {
    return this.lineElements.filter(({ element }) => !!element.style.boxShadow).length
  }

  private get squareElements() {
    return this.wrapper.findAll<HTMLElement>('.font-bold.absolute')
  }

  // the owned square whose top-left dot is [row, col], or null
  square([row, col]: DotPosition) {
    const { x, y } = this.center([row, col])
    const [square] = this.findAllAt(this.squareElements, x, y)
    if (!square) return null
    return { initial: square.text(), color: square.element.style.color }
  }

  get squareCount() {
    return this.squareElements.length
  }

  // locked: no dot can be picked, so nothing is highlighted and clicks do nothing (CM-16)
  get isBoardLocked() {
    return this.dotsIn('idle').length === this.dotCount
  }

  // Draws some legal line for the person: the first valid start, then its first free neighbor.
  async drawAnyLine() {
    const [start] = this.dotsIn('start')
    if (!start) throw new Error('No valid start dot')
    await this.clickDot(start)
    const [target] = this.dotsIn('target')
    if (!target) throw new Error('No target dot')
    await this.clickDot(target)
  }

  // lets the computer's pause run out (fake timers), so it draws its line
  async waitForComputer(ms = COMPUTER_DELAY_MS) {
    await vi.advanceTimersByTimeAsync(ms)
    await flushPromises()
  }

  // ---- status panel ----

  private panelSection(label: string) {
    const heading = this.wrapper
      .findAll('div.text-sm.font-medium')
      .find((el) => el.text() === label)
    if (!heading) throw new Error(`No "${label}" section`)
    return heading.element.parentElement!
  }

  // name of the player whose turn it is, or "Your turn" on the person's turn in Versus computer mode
  turn() {
    return this.panelSection('Turn').children[1]!.textContent!.trim()
  }

  // the polite live region under the turn: "Thinking…" while the computer's move is pending, then
  // what it drew (CM-37), else ''
  thinking() {
    const region = this.panelSection('Turn').querySelector('[aria-live="polite"]')
    if (!region) throw new Error('No live region in the Turn area')
    return region.textContent!.trim()
  }

  isThinkingPulsing() {
    return !!this.panelSection('Turn').querySelector('[aria-live="polite"].animate-pulse')
  }

  // 'hidden' keeps the hint's room in the layout (CSS `invisible`), 'absent' removes it (UP-5)
  hintState(): 'shown' | 'hidden' | 'absent' {
    const hint = this.wrapper.find('p[data-hint]')
    if (!hint.exists()) return 'absent'
    return hint.classes('invisible') ? 'hidden' : 'shown'
  }

  // The text shown beside each robot icon in a part of the screen (a panel section by its label, or
  // the Stop dialog), e.g. ['Computer']; also checks every icon is decorative inline SVG.
  robotsIn(where: 'Turn' | 'Score' | 'Result' | 'dialog') {
    const scope = where === 'dialog' ? this.dialog.element : this.panelSection(where)
    return [...scope.querySelectorAll(ROBOT)].map((icon) => {
      if (icon.tagName.toLowerCase() !== 'svg' || icon.getAttribute('aria-hidden') !== 'true') {
        throw new Error('The robot icon must be an aria-hidden inline <svg>')
      }
      return icon.parentElement!.textContent!.trim()
    })
  }

  // { name: owned squares } as the Score section lists them, top to bottom
  scores() {
    return readScores(this.panelSection('Score'))
  }

  hint() {
    return this.wrapper.find('p[data-hint]').text()
  }

  // what the hint box's polite live regions say now, so what a screen reader announces as the
  // hint changes: '' when nothing in it is announced (ET-23)
  announcedHint() {
    return this.wrapper
      .findAll('[data-hint-box] [aria-live="polite"]')
      .map((region) => region.text().trim())
      .filter((text) => text !== '')
      .join(' ')
  }

  // the texts the hint box keeps room for, so it is as tall as the longest of them (END-8, UP-5)
  reservedHints() {
    return this.wrapper
      .findAll('[data-hint-box] > [aria-hidden="true"]')
      .map((copy) => copy.text().trim())
  }

  button(label: string) {
    const button = this.wrapper.findAll('button').find((el) => el.text() === label)
    if (!button) throw new Error(`No "${label}" button`)
    return button
  }

  // the icon a button shows before its label (UP-9): which one (its data-icon), and whether it is
  // decorative inline SVG painted in the button's text color, placed before the label text.
  // null when the button has no icon.
  buttonIcon(label: string) {
    const button = this.button(label).element
    const icon = button.querySelector('svg')
    if (!icon) return null
    const firstContent = [...button.childNodes].find(
      (node) =>
        node.nodeType === Node.ELEMENT_NODE ||
        (node.nodeType === Node.TEXT_NODE && node.textContent!.trim() !== ''),
    )
    return {
      name: icon.getAttribute('data-icon'),
      decorative: icon.getAttribute('aria-hidden') === 'true',
      followsTextColor: icon.getAttribute('fill') === 'currentColor',
      beforeLabel: firstContent === icon,
      accessibleName: accessibleText(button),
    }
  }

  hasButton(label: string) {
    return this.wrapper.findAll('button').some((el) => el.text() === label)
  }

  async click(label: string) {
    await this.button(label).trigger('click')
    await flushPromises()
  }

  // the side panel's parts, top to bottom in DOM order: action buttons by label, sections by their
  // heading ('Turn', 'Score', 'Result'), and 'hint' (UP-4)
  sidePanelOrder() {
    const panel = this.wrapper.get('[data-side-panel]').element
    return [...panel.children].flatMap((part) => {
      if (part.matches('[data-panel-actions]')) return buttonLabelsIn(part)
      if (part.matches('[data-hint]') || part.querySelector('[data-hint]')) return ['hint']
      return [...part.querySelectorAll('div.text-sm.font-medium')].map((h) => h.textContent!.trim())
    })
  }

  // the labels of the buttons in the side panel's top slot, where Stop and later the result
  // buttons sit (UP-6)
  sidePanelActions() {
    const first = this.wrapper.get('[data-side-panel]').element.firstElementChild
    return first?.matches('[data-panel-actions]') ? buttonLabelsIn(first) : []
  }

  // ---- Stop dialog ----

  get dialog() {
    return this.wrapper.find('[role="dialog"]:not([data-rules-panel])')
  }

  // Stop, then confirm
  async stopGame() {
    await this.click('Stop')
    await this.click('Stop game')
  }

  // ---- result panel ----

  get isResultShown() {
    return this.wrapper.text().includes('Result')
  }

  // "Anna wins" or "Draw"
  resultHeadline() {
    return this.panelSection('Result').querySelector('h3')!.textContent!.trim()
  }

  // the result card (UP-10..UP-13): its icon ('trophy', 'robot' when the computer won, null on a
  // draw), the score as shown ("5 : 3", winner first), and whether its entrance animation runs only
  // when the device allows motion ('motion-safe'), always ('always'), or not at all ('none')
  resultCard() {
    const card = this.wrapper.find('[data-result-card]')
    if (!card.exists()) throw new Error('No result card')
    const el = card.element
    const icon = el.querySelector('svg[data-icon="trophy"]')
      ? 'trophy'
      : el.querySelector(ROBOT)
        ? 'robot'
        : null
    const score = el.querySelector('[data-result-score]')!.textContent!.replace(/\s+/g, ' ').trim()
    const animations = [...el.classList].filter((c) => /(^|:)animate-/.test(c))
    const entrance =
      animations.length === 0
        ? 'none'
        : animations.every((c) => c.startsWith('motion-safe:'))
          ? 'motion-safe'
          : 'always'
    return { icon, score, entrance }
  }

  // the result panel's buttons in order, each with its label and whether the whole label is shown:
  // nothing around it cuts it off or keeps it on one line, so on a narrow phone it wraps instead
  // (END-5, MB-6). jsdom has no layout, so this reads the Tailwind classes.
  resultButtons() {
    const panel = this.wrapper.get('[data-result-panel]').element
    return [...panel.querySelectorAll('button')].map((button) => ({
      label: button.textContent!.trim(),
      shownInFull: !ancestry(button).some(clips),
    }))
  }

  // Rematch and Settings; first = who moves first after a rematch
  async rematch(first: 1 | 2 = 1) {
    await this.withFirstPlayer(first, () => this.click('Rematch'))
  }

  // the result panel's Settings button: back to setup (END-5, NG-10)
  async openSettings() {
    await this.click('Settings')
  }

  // the result panel's History button: History in place of the game (RP-11, RP-14)
  async openHistoryFromResult() {
    await this.afterNavigation(() =>
      this.wrapper.get('[data-result-panel] button[data-result-history]').trigger('click'),
    )
  }

  // ---- names (GB-5) ----

  // Where the name appears on screen (turn, scores, Stop dialog, result), each place says whether the
  // whole name is shown: nothing around it clips it with "…" or keeps it on one line, and a long
  // single word may break onto the next line. jsdom has no layout, so this reads the Tailwind classes.
  nameDisplays(name: string) {
    const holders = [...(this.wrapper.element as HTMLElement).querySelectorAll('span, h3')].filter(
      (el) =>
        el.textContent!.includes(name) &&
        // the hint box's invisible copies only reserve room (END-8)
        !el.closest('[data-hint-box] > [aria-hidden="true"]') &&
        ![...el.children].some((child) => child.textContent!.includes(name)),
    )
    return holders.map((el) => ({
      text: el.textContent!.trim(),
      shownInFull: !ancestry(el).some(clips) && ancestry(el).some(breaksLongWords),
    }))
  }

  // ---- helpers ----

  private async withFirstPlayer(first: 1 | 2, action: () => Promise<void>) {
    const random = vi.spyOn(Math, 'random').mockReturnValue(randomFor(first))
    try {
      await action()
    } finally {
      random.mockRestore()
    }
  }
}

// a swatch's key from its English name, or null
function swatchKeyOf(name: string | undefined): SwatchKey | null {
  const entry = Object.entries(SWATCHES).find(([, swatch]) => swatch.name === name)
  return (entry?.[0] as SwatchKey) ?? null
}

// a swatch's key from the color the page paints it in (CSS rgb()), or null
function swatchKeyOfRgb(rgb: string | undefined): SwatchKey | null {
  const entry = Object.entries(SWATCHES).find(([, swatch]) => swatch.rgb === rgb)
  return (entry?.[0] as SwatchKey) ?? null
}

// an element's text with every kind of space as one plain space (dates use narrow no-break
// spaces), or null when there is no element
function readText(el: Element | null) {
  return el ? el.textContent!.replace(/\s+/g, ' ').trim() : null
}

function buttonLabelsIn(el: Element) {
  return [...el.querySelectorAll('button')].map((button) => button.textContent!.trim())
}

// whether `el` comes after `other` in document order
function follows(el: Element, other: Element) {
  return !!(other.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
}

function ancestry(el: Element): Element[] {
  return el.parentElement ? [el, ...ancestry(el.parentElement)] : [el]
}

const CLIPPING = /^(truncate|text-ellipsis|text-clip|whitespace-nowrap|text-nowrap|line-clamp-\d+)$/
function clips(el: Element) {
  return [...el.classList].some((c) => CLIPPING.test(c))
}

const BREAKING = /^(wrap-break-word|wrap-anywhere|break-words|break-all)$/
function breaksLongWords(el: Element) {
  return [...el.classList].some((c) => BREAKING.test(c))
}

function readScores(section: Element): Record<string, number> {
  const rows = [...section.querySelectorAll('.tabular-nums')].map((score) => score.parentElement!)
  return Object.fromEntries(
    rows.map((row) => {
      const [, name, score] = row.querySelectorAll('span')
      return [name!.textContent!.trim(), Number(score!.textContent)]
    }),
  )
}
