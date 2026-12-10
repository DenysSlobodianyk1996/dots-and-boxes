<template>
  <div class="max-w-full self-center overflow-x-auto sm:self-start">
    <div
      class="relative shrink-0 overflow-hidden rounded-lg border border-border bg-surface"
      :style="{ width: `${boardSize + BORDER * 2}px`, height: `${boardSize + BORDER * 2}px` }"
    >
      <div
        v-for="square in dotsAndBoxesGame.dirtySquares"
        :key="`square-${square.row}-${square.col}`"
        class="absolute flex items-center justify-center text-base font-bold"
        :style="squareStyle(square)"
      >
        {{ displayName(square.ownerName).charAt(0).toUpperCase() }}
      </div>

      <div
        v-for="line in dotsAndBoxesGame.lines"
        :key="line.key"
        class="absolute rounded-[2px]"
        :style="lineStyle(line)"
      ></div>

      <button
        v-for="{ dot, state } in dots"
        :key="dot.key"
        type="button"
        class="absolute flex items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent enabled:cursor-pointer"
        :style="dotStyle(dot)"
        :disabled="state === 'idle'"
        :aria-label="t('game.dotLabel', { row: dot.row + 1, col: dot.col + 1 })"
        :aria-pressed="state === 'selected'"
        @click="onDotClick(dot)"
      >
        <span
          class="flex items-center justify-center rounded-full"
          :class="RING_CLASS[state]"
          :style="ringStyle(state)"
        >
          <span class="rounded-full" :class="DOT_CLASS[state]" :style="dotFillStyle(state)"></span>
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Dot, isComputerPlayer, type DotsAndBoxesGame, type Line, type Square } from '@/models'
import { computed, onBeforeUnmount, onMounted, ref, type CSSProperties } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDisplayName } from '@/shared/composables/useDisplayName'
import { BOARD_MAX_CELL, BOARD_PADDING } from '@/static'
import { tint } from '@/utils'

type DotState = 'idle' | 'start' | 'selected' | 'target'
// what sits beside the board, gaps included, while a media query matches (at every size without
// one); the last match wins
export interface BesideBoard {
  query?: string
  width: number
}

const MAX_CELL = BOARD_MAX_CELL
const MIN_CELL = 24
const PADDING = BOARD_PADDING
const BORDER = 1
const LINE_WIDTH = 4
const HALO_WIDTH = 4
const MAX_TAP_AREA = 44
// the app's p-2 gutters, for when there is no app shell to measure
const APP_GUTTERS = 16
// from Tailwind's sm breakpoint the side panel (GameStatus or GameResult, both w-53) and gap-6 sit beside the board
const SIDE_PANEL_WITH_GAP = 212 + 24
const SIDE_BY_SIDE_QUERY = '(min-width: 40rem)'
const GAME_SCREEN_BESIDE: BesideBoard[] = [
  { query: SIDE_BY_SIDE_QUERY, width: SIDE_PANEL_WITH_GAP },
]
const FALLBACK_COLOR = 'var(--color-ink)' // follows the theme, so it stays readable in dark (VR-17)

const RING_CLASS: Record<DotState, string> = {
  idle: '',
  start: 'size-5 border-2 border-accent bg-accent-tint',
  selected: 'size-[26px] border-2',
  target: 'size-[22px] border-2 border-dashed',
}

const DOT_CLASS: Record<DotState, string> = {
  idle: 'size-2 bg-dot',
  start: 'size-2 bg-ink',
  selected: 'size-3 border-2 border-surface',
  target: 'size-2 bg-ink',
}

const props = defineProps<{
  dotsAndBoxesGame: DotsAndBoxesGame
  // the computer's turn: every dot idle and clicks ignored (CM-16)
  locked?: boolean
  // the width taken beside the board, by breakpoint; the game screen's side panel by default
  beside?: BesideBoard[]
}>()

const selectedDot = defineModel<Dot | null>('selectedDot', { default: null })

const { t } = useI18n()
const displayName = useDisplayName()

const besideMedia = (props.beside ?? GAME_SCREEN_BESIDE).map(({ query, width }) => ({
  media: query === undefined ? undefined : window.matchMedia(query),
  width,
}))
// the width beside the board at the current screen size
function besideWidth() {
  return besideMedia.reduce(
    (width, beside) => (!beside.media || beside.media.matches ? beside.width : width),
    0,
  )
}
// The width the app shell gives its content: its padding is p-safe-2, so on Android in landscape
// it leaves out the navigation bar and the camera cutout as well as the gutters (MB-3).
// clientWidth excludes a desktop scrollbar, unlike window.innerWidth.
function contentWidth() {
  const shell = document.querySelector<HTMLElement>('[data-app-shell]')
  if (!shell) return document.documentElement.clientWidth - APP_GUTTERS
  const { paddingLeft, paddingRight } = getComputedStyle(shell)
  return shell.clientWidth - (parseFloat(paddingLeft) || 0) - (parseFloat(paddingRight) || 0)
}

const availableWidth = ref(contentWidth())
const widthBeside = ref(besideWidth())

function updateViewport() {
  availableWidth.value = contentWidth()
  widthBeside.value = besideWidth()
}

// the shell's padding can change without a window resize (Android reports the insets after
// launch), so the shell itself is watched too: ResizeObserver sees its content box change
let shellObserver: ResizeObserver | undefined

onMounted(() => {
  updateViewport()
  window.addEventListener('resize', updateViewport)
  const shell = document.querySelector('[data-app-shell]')
  if (shell && typeof ResizeObserver !== 'undefined') {
    shellObserver = new ResizeObserver(updateViewport)
    shellObserver.observe(shell)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', updateViewport)
  shellObserver?.disconnect()
})

// squares keep 48 px while the board fits and shrink on narrow screens (MB-3)
const cell = computed(() => {
  const size = props.dotsAndBoxesGame.size || 1
  const available = availableWidth.value - widthBeside.value - PADDING * 2 - BORDER * 2
  return Math.min(MAX_CELL, Math.max(MIN_CELL, Math.floor(available / size)))
})

// each dot is tappable across a whole square, capped at 44 px (MB-4)
const tapArea = computed(() => Math.min(cell.value, MAX_TAP_AREA))

const boardSize = computed(() => (props.dotsAndBoxesGame.size ?? 0) * cell.value + PADDING * 2)

const currentColor = computed(() => props.dotsAndBoxesGame.currentPlayer?.color ?? FALLBACK_COLOR)

const dots = computed(() => {
  const game = props.dotsAndBoxesGame
  const size = game.size ?? 0
  const selected = selectedDot.value
  const targets = selected ? game.validNeighbors(selected) : []
  const result: { dot: Dot; state: DotState }[] = []

  for (let row = 0; row <= size; row++) {
    for (let col = 0; col <= size; col++) {
      const dot = new Dot({ row, col })
      let state: DotState = 'idle'
      if (props.locked) state = 'idle'
      else if (dot.equals(selected)) state = 'selected'
      else if (targets.some((target) => target.equals(dot))) state = 'target'
      else if (game.isValidStartDot(dot)) state = 'start'
      result.push({ dot, state })
    }
  }
  return result
})

function toPoint({ row, col }: { row: number; col: number }) {
  return { x: PADDING + col * cell.value, y: PADDING + row * cell.value }
}

function colorOf(playerName: string | null): string {
  return props.dotsAndBoxesGame.getPlayerByName(playerName)?.color ?? FALLBACK_COLOR
}

function squareStyle(square: Square): CSSProperties {
  const { x, y } = toPoint(square)
  const color = colorOf(square.ownerName)
  return {
    left: `${x}px`,
    top: `${y}px`,
    width: `${cell.value}px`,
    height: `${cell.value}px`,
    color,
    backgroundColor: tint(color, 0.3),
  }
}

// Every line of the computer's last turn (its whole run) stays highlighted until the person draws:
// the lines the computer player drew after the newest line of anyone else, while the game is still
// playing. Derived from the saved lines, so it survives a reload (CM-32, ET-31).
const lastComputerTurn = computed(() => {
  const game = props.dotsAndBoxesGame
  const keys = new Set<string>()
  if (game.isFinished) return keys
  for (let i = game.lines.length - 1; i >= 0; i--) {
    const line = game.lines[i]!
    if (!isComputerPlayer(line.ownerName)) break
    keys.add(line.key)
  }
  return keys
})

function lineStyle(line: Line): CSSProperties {
  const { x, y } = toPoint(line.from)
  const length = cell.value + LINE_WIDTH
  const color = colorOf(line.ownerName)
  return {
    left: `${x - LINE_WIDTH / 2}px`,
    top: `${y - LINE_WIDTH / 2}px`,
    width: `${line.isHorizontal ? length : LINE_WIDTH}px`,
    height: `${line.isHorizontal ? LINE_WIDTH : length}px`,
    backgroundColor: color,
    // a 4 px halo in the computer's color at 40% (CM-18)
    boxShadow: lastComputerTurn.value.has(line.key)
      ? `0 0 0 ${HALO_WIDTH}px ${tint(color, 0.4)}`
      : undefined,
  }
}

function dotStyle(dot: Dot): CSSProperties {
  const { x, y } = toPoint(dot)
  return {
    left: `${x - tapArea.value / 2}px`,
    top: `${y - tapArea.value / 2}px`,
    width: `${tapArea.value}px`,
    height: `${tapArea.value}px`,
  }
}

function ringStyle(state: DotState): CSSProperties {
  if (state !== 'selected' && state !== 'target') return {}
  return {
    borderColor: currentColor.value,
    backgroundColor: tint(currentColor.value, 0.12),
  }
}

function dotFillStyle(state: DotState): CSSProperties {
  return state === 'selected' ? { backgroundColor: currentColor.value } : {}
}

function onDotClick(dot: Dot) {
  const game = props.dotsAndBoxesGame
  const selected = selectedDot.value
  if (game.isFinished || props.locked) return

  if (dot.equals(selected)) {
    selectedDot.value = null
    return
  }
  if (selected && game.canDraw(selected, dot)) {
    game.drawLine(selected, dot)
    selectedDot.value = null
    return
  }
  if (game.isValidStartDot(dot)) {
    selectedDot.value = dot
  }
}
</script>
