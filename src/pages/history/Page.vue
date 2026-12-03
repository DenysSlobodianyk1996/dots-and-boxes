<template>
  <!-- History (HS-8..HS-13, HS-24..HS-34): the saved results, newest first, as an accordion. Each
       result is a header (its row and a chevron); the expanded one shows its final board and
       result right below it. One column at every width (HS-32), in a centred column just wide
       enough for the largest board and the result panel side by side, so the list isn't pushed
       against the far left edge; the screen's main area is the only scroll area -->
  <AppScreen>
    <div
      data-history-screen
      class="mx-auto flex w-full flex-col gap-4"
      :style="{ maxWidth: `${HISTORY_MAX_WIDTH}px` }"
    >
      <!-- the title, with how many results are kept under it (HS-3), and the Settings button: on
           the right below md, right after the title from md (768 px) (HS-9). It stays at the top
           of the screen's scroll area as the list scrolls, opaque and above the boards (HS-34);
           <main>'s top padding would leave a gap above it where the list shows through, so it
           sticks at -top-2 and fills that padding with -mt-2 and its own pt-2 -->
      <div
        ref="top"
        class="sticky -top-2 z-10 -mt-2 flex items-center justify-between gap-4 bg-paper py-2 md:justify-start"
      >
        <div class="min-w-0">
          <!-- takes focus when History opens, as Welcome's and Settings' headings do (WL-11) -->
          <h1
            data-screen-heading
            tabindex="-1"
            class="rounded-lg text-2xl font-extrabold text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            {{ t('history.title') }}
          </h1>
          <p data-history-subtitle class="text-sm text-muted">
            {{ t('history.subtitle', { count: MAX_RESULTS }) }}
          </p>
        </div>
        <!-- always to Settings, wherever History was opened from (RP-16); browser and Android back
             still step back there (RP-17) -->
        <BaseButton
          data-history-settings
          color="secondary"
          type="button"
          class="min-h-11 shrink-0 sm:min-h-0"
          @click="openSettings"
        >
          {{ t('result.settings') }}
        </BaseButton>
      </div>

      <p v-if="results.length === 0" data-history-empty class="text-center text-muted">
        {{ t('history.empty') }}
      </p>
      <!-- uncapped, scrolling with the page (HS-32) -->
      <ul v-else ref="list" data-history-list class="flex w-full flex-col gap-2">
        <li v-for="(entry, index) in results" :key="entry.id" class="relative flex flex-col">
          <!-- the header: a button that says whether its result is expanded and, while that content
               is rendered, which content it controls (HS-33). The expanded one is the top of a
               card (HS-31): it keeps its accent-soft fill, its sides and top give way to the card's
               outline and its bottom border is the divider above the content. Its box is the same
               either way, so nothing moves as a result expands or finishes collapsing -->
          <button
            :id="headerId(index)"
            :ref="(el) => setHeader(entry.id, el)"
            data-history-header
            type="button"
            class="flex w-full cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            :class="
              entry.id === expandedId
                ? 'rounded-b-none border-transparent border-b-border bg-accent-soft'
                : 'border-border bg-surface hover:bg-surface-strong'
            "
            :aria-expanded="entry.id === expandedId"
            :aria-controls="entry.id === expandedId ? contentId(index) : undefined"
            @click="toggle(entry.id)"
          >
            <HistoryRow :entry class="min-w-0 flex-1" />
            <!-- down when collapsed, up when expanded, turned with transform as the content's height
                 changes, so it turns down as soon as its result starts collapsing (HS-27, HS-31,
                 AR-21) -->
            <ExpandMoreIcon
              data-history-chevron
              class="shrink-0 text-ink-soft motion-safe:transition-transform motion-safe:duration-200"
              :style="
                entry.id === expandedId && !collapsing ? { transform: 'rotate(180deg)' } : undefined
              "
            />
          </button>
          <!-- the expanded result only, so twenty boards are never mounted: the locked board, then
               (lg: beside it) the read-only result panel (HS-16, HS-17, HS-24), a region named by
               its header (HS-33). Its height is what animates (HS-27), so the space above the board
               is padding inside it, not a gap that would jump when it unmounts -->
          <div
            v-if="entry.id === expandedId"
            :id="contentId(index)"
            :ref="(el) => setContent(entry.id, el)"
            role="region"
            :aria-labelledby="headerId(index)"
            class="rounded-b-xl bg-surface"
            @transitionend="onTransitionEnd"
          >
            <!-- the card's padding (CARD_INSET), inside the height that animates -->
            <div
              class="flex min-w-0 flex-col gap-4 p-3 lg:flex-row lg:items-start lg:justify-center lg:gap-6"
            >
              <!-- the board centred in the row at every width (it puts itself at the start from
                   sm, as on the game screen); below lg the result card under it spans the row -->
              <div class="flex min-w-0 justify-center">
                <GameBoard :dots-and-boxes-game="entry.game" :beside="BESIDE_BOARD" locked />
              </div>
              <GameResult :dots-and-boxes-game="entry.game" read-only class="lg:w-53 lg:shrink-0" />
            </div>
          </div>
          <!-- the card's one accent outline, round the expanded header and its content, no shadow
               (HS-31). Drawn over them rather than as a border, it takes no room: it wraps whatever
               height the content has as it animates and is gone once the result has collapsed -->
          <div
            v-if="entry.id === expandedId"
            data-history-card
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 rounded-xl border border-accent"
          />
        </li>
      </ul>
    </div>
  </AppScreen>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import GameBoard, { type BesideBoard } from '@/pages/dots-and-boxes/game/GameBoard.vue'
import GameResult from '@/pages/dots-and-boxes/game/GameResult.vue'
import { GameHistory, MAX_RESULTS } from '@/services'
import AppScreen from '@/shared/components/AppScreen.vue'
import BaseButton from '@/shared/components/BaseButton.vue'
import ExpandMoreIcon from '@/shared/icons/ExpandMoreIcon.vue'
import { BOARD_MAX_CELL, BOARD_PADDING, MAX_SIZE } from '@/static'
import HistoryRow from './HistoryRow.vue'

// the expanded result's card round the board at every width: its p-3 padding and its 1 px outline
// on each side (HS-31)
const CARD_INSET = 2 * (12 + 1)
// beside the board, gap included: the card, and from lg the result panel (w-53) and its gap-6;
// nothing else, since the list sits above and below it (HS-32)
const RESULT_WITH_GAP = 212 + 24
const BESIDE_BOARD: BesideBoard[] = [
  { width: CARD_INSET },
  { query: '(min-width: 64rem)', width: CARD_INSET + RESULT_WITH_GAP },
]
// the largest board at full size (1 px border on each side) and the result panel side by side in
// the card: History's widest content, and so the width of its centred column (776 px)
const HISTORY_MAX_WIDTH =
  MAX_SIZE * BOARD_MAX_CELL + BOARD_PADDING * 2 + 2 + RESULT_WITH_GAP + CARD_INSET

const { t } = useI18n()
const router = useRouter()

// a new entry, unless History was opened from Settings: then a step back to it, so Settings'
// way back to Welcome (Home, Back) still steps back and leaves no way forward to Settings (SP-6)
function openSettings() {
  const settings = router.resolve({ name: 'settings' }).fullPath
  if (window.history.state?.back === settings) router.back()
  else void router.push({ name: 'settings' })
}

// read once: nothing ends while History is open
const results = GameHistory.results()

// the DOM ids tying each header to its content (HS-33); by position, as saved ids may hold any text
const headerId = (index: number) => `history-header-${index}`
const contentId = (index: number) => `history-content-${index}`

// the expanded result: the newest every time History opens, nothing saved (HS-25); and, during a
// switch, the one waiting to expand, which a later tap replaces (HS-27). The expanded result's
// content stays mounted while it collapses, so it stays the expanded one until the collapse ends
const expandedId = ref(results[0]?.id)
const waitingId = ref<string>()
// whether the expanded result's content is collapsing, which turns its chevron down already
const collapsing = ref(false)

const headers = new Map<string, HTMLElement>()
function setHeader(id: string, el: unknown) {
  if (el instanceof HTMLElement) headers.set(id, el)
  else headers.delete(id)
}
const contents = new Map<string, HTMLElement>()
function setContent(id: string, el: unknown) {
  if (el instanceof HTMLElement) contents.set(id, el)
  else contents.delete(id)
}

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// tapping the expanded header collapses it, leaving none expanded and nothing waiting (HS-28);
// tapping another collapses the expanded one, then expands the tapped one (HS-24, HS-26, HS-27).
// While a result collapses, any tap, its own header's too (its chevron already points down), only
// replaces what waits to expand: the last tap wins (HS-27)
function toggle(id: string) {
  if (collapsing.value) {
    waitingId.value = id
    return
  }
  if (id === expandedId.value) {
    waitingId.value = undefined
    collapse()
    return
  }
  waitingId.value = id
  if (expandedId.value === undefined) expandWaiting()
  else collapse()
}

// ---- the height animation (HS-27, HS-29) ----
// Each step animates the content's height for STEP_MS; no grid-template-rows, which Chrome 88
// can't animate (AR-21). A step ends on transitionend, or on a fallback timer a little longer than
// the transition, so a missed event never strands the list. With reduced motion nothing animates
// and each step ends at once. A new step drops the one running.
const STEP_MS = 200
const FALLBACK_MS = STEP_MS + 50
let stepEnd: (() => void) | undefined
let stepTimer: ReturnType<typeof setTimeout> | undefined
// counts the steps, so a step's late callbacks (after nextTick) know they were dropped
let stepCount = 0

function startStep(el: HTMLElement | undefined, from: number, to: number, end: () => void) {
  dropStep()
  const step = ++stepCount
  const finish = () => {
    if (step !== stepCount) return
    dropStep()
    end()
  }
  if (!el || reduceMotion()) {
    finish()
    return
  }
  el.style.overflow = 'hidden'
  // the browser keeps what's on screen in place as heights change (scroll anchoring); an element
  // inside the animating content would make the tapped header drift, so anchor outside it
  el.style.overflowAnchor = 'none'
  el.style.transition = 'none'
  el.style.height = `${from}px`
  // applies the start height before the transition, so it animates from there
  void el.offsetHeight
  el.style.transition = `height ${STEP_MS}ms ease`
  el.style.height = `${to}px`
  stepEnd = finish
  stepTimer = setTimeout(finish, FALLBACK_MS)
}

function dropStep() {
  stepEnd = undefined
  clearTimeout(stepTimer)
  stepTimer = undefined
}
onBeforeUnmount(dropStep)

function onTransitionEnd(event: TransitionEvent) {
  if (event.target === event.currentTarget && event.propertyName === 'height') stepEnd?.()
}

// the content sizes itself again once no step holds its height
function release(el: HTMLElement | undefined) {
  if (!el) return
  el.style.height = ''
  el.style.overflow = ''
  el.style.overflowAnchor = ''
  el.style.transition = ''
}

// the list keeps its height through a switch: were it to shrink as a result collapses, the
// browser would pull the scroll position up with it and push it back as the next one expands,
// and the tapped header would jump
const list = useTemplateRef('list')
function holdList() {
  if (list.value) list.value.style.minHeight = `${list.value.offsetHeight}px`
}
function releaseList() {
  if (list.value) list.value.style.minHeight = ''
}

// collapses the expanded content from its current height (mid-expand too) to 0, then expands
// whatever waits
function collapse() {
  const id = expandedId.value
  if (id === undefined) return
  const el = contents.get(id)
  collapsing.value = true
  holdList()
  startStep(el, el?.offsetHeight ?? 0, 0, () => {
    release(el)
    collapsing.value = false
    expandedId.value = undefined
    if (waitingId.value === undefined) releaseList()
    else expandWaiting()
  })
}

// expands the waiting result from 0 to its measured height; once it has expanded, its header is
// scrolled to the top of the screen, smoothly unless the device asks for reduced motion; focus
// stays on the header (HS-30)
async function expandWaiting() {
  const id = waitingId.value
  if (id === undefined) return
  expandedId.value = id
  waitingId.value = undefined
  const step = ++stepCount
  await nextTick()
  if (step !== stepCount) return
  const el = contents.get(id)
  grow(el, 0, () => {
    release(el)
    releaseList()
    scrollToHeader(id)
  })
}

// scrolls a header to just below the sticky top section (HS-30, HS-34): its scroll margin is the
// section's height, measured now as it wraps differently by width and language, plus a little room
const SCROLL_ROOM = 8
const top = useTemplateRef('top')
function scrollToHeader(id: string) {
  const header = headers.get(id)
  if (!header) return
  header.style.scrollMarginTop = `${(top.value?.offsetHeight ?? 0) + SCROLL_ROOM}px`
  header.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' })
}

// animates the content from its height to its full height; should the content resize during the
// step (the board sizing itself), it carries on to the new height rather than snap to it when it
// is released
function grow(el: HTMLElement | undefined, from: number, end: () => void) {
  const to = el?.scrollHeight ?? 0
  startStep(el, from, to, () => {
    if (el && !reduceMotion() && el.scrollHeight !== to) grow(el, el.offsetHeight, end)
    else end()
  })
}
</script>
