<template>
  <!-- History (HS-8..HS-13, HS-24..HS-33): the saved results, newest first, as an accordion. Each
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
      <!-- the title, with how many results are kept under it (HS-3), and Back with its arrow: on
           the right below md, right after the title from md (768 px) (HS-9) -->
      <div class="flex items-center justify-between gap-4 md:justify-start">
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
        <BaseButton
          data-history-back
          color="secondary"
          type="button"
          class="min-h-11 shrink-0 gap-1.5 sm:min-h-0"
          @click="back"
        >
          <ArrowBackIcon :size="20" />
          {{ t('history.back') }}
        </BaseButton>
      </div>

      <p v-if="results.length === 0" data-history-empty class="text-center text-muted">
        {{ t('history.empty') }}
      </p>
      <!-- uncapped, scrolling with the page (HS-32) -->
      <ul v-else data-history-list class="flex w-full flex-col gap-2">
        <li v-for="(entry, index) in results" :key="entry.id" class="flex flex-col gap-3">
          <!-- the header: a button that says whether its result is expanded and which content it
               controls (HS-33); the expanded one keeps the accent style. scroll-mt keeps a little
               room above it when it's scrolled to (HS-30) -->
          <button
            :id="headerId(index)"
            :ref="(el) => setHeader(entry.id, el)"
            data-history-header
            type="button"
            class="flex w-full cursor-pointer scroll-mt-2 items-center gap-2 rounded-xl border px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            :class="
              entry.id === expandedId
                ? 'border-accent bg-accent-soft'
                : 'border-border bg-surface hover:bg-surface-strong'
            "
            :aria-expanded="entry.id === expandedId"
            :aria-controls="contentId(index)"
            @click="toggle(entry.id)"
          >
            <HistoryRow :entry class="min-w-0 flex-1" />
            <!-- down when collapsed, up when expanded, turned with transform (HS-31, AR-21) -->
            <ExpandMoreIcon
              data-history-chevron
              class="shrink-0 text-ink-soft motion-safe:transition-transform"
              :style="entry.id === expandedId ? { transform: 'rotate(180deg)' } : undefined"
            />
          </button>
          <!-- the expanded result only, so twenty boards are never mounted: the locked board, then
               (lg: beside it) the read-only result panel (HS-16, HS-17, HS-24), a region named by
               its header (HS-33) -->
          <div
            v-if="entry.id === expandedId"
            :id="contentId(index)"
            role="region"
            :aria-labelledby="headerId(index)"
            class="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:justify-center lg:gap-6"
          >
            <GameBoard :dots-and-boxes-game="entry.game" :beside="BESIDE_BOARD" locked />
            <GameResult
              :dots-and-boxes-game="entry.game"
              read-only
              class="sm:max-w-md sm:min-w-53 lg:w-53 lg:shrink-0"
            />
          </div>
        </li>
      </ul>
    </div>
  </AppScreen>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import GameBoard, { type BesideBoard } from '@/pages/dots-and-boxes/game/GameBoard.vue'
import GameResult from '@/pages/dots-and-boxes/game/GameResult.vue'
import { leaveScreen as back } from '@/router'
import { GameHistory, MAX_RESULTS } from '@/services'
import AppScreen from '@/shared/components/AppScreen.vue'
import BaseButton from '@/shared/components/BaseButton.vue'
import ArrowBackIcon from '@/shared/icons/ArrowBackIcon.vue'
import ExpandMoreIcon from '@/shared/icons/ExpandMoreIcon.vue'
import { BOARD_MAX_CELL, BOARD_PADDING, MAX_SIZE } from '@/static'
import HistoryRow from './HistoryRow.vue'

// beside the board, gap included: from lg the result panel (w-53) and its gap-6; nothing else,
// since the list sits above and below it (HS-32)
const RESULT_WITH_GAP = 212 + 24
const BESIDE_BOARD: BesideBoard[] = [{ query: '(min-width: 64rem)', width: RESULT_WITH_GAP }]
// the largest board at full size (1 px border on each side) and the result panel side by side:
// History's widest content, and so the width of its centred column (750 px)
const HISTORY_MAX_WIDTH = MAX_SIZE * BOARD_MAX_CELL + BOARD_PADDING * 2 + 2 + RESULT_WITH_GAP

const { t } = useI18n()

// read once: nothing ends while History is open
const results = GameHistory.results()

// the DOM ids tying each header to its content (HS-33); by position, as saved ids may hold any text
const headerId = (index: number) => `history-header-${index}`
const contentId = (index: number) => `history-content-${index}`

// the expanded result: the newest every time History opens, nothing saved (HS-25); and, during a
// switch, the one waiting to expand, which a later tap replaces (HS-27). The switch is instant
// for now, so nothing waits for long
const expandedId = ref(results[0]?.id)
const waitingId = ref<string>()

const headers = new Map<string, HTMLElement>()
function setHeader(id: string, el: unknown) {
  if (el instanceof HTMLElement) headers.set(id, el)
  else headers.delete(id)
}

// tapping the expanded header collapses it, leaving none expanded and nothing waiting (HS-28);
// tapping another expands it in place of the expanded one (HS-24, HS-26)
function toggle(id: string) {
  if (id === expandedId.value) {
    expandedId.value = undefined
    waitingId.value = undefined
    return
  }
  waitingId.value = id
  expandWaiting()
}

// once the waiting result has expanded, its header is scrolled to the top of the screen, smoothly
// unless the device asks for reduced motion; focus stays on the header (HS-30)
async function expandWaiting() {
  const id = waitingId.value
  if (id === undefined) return
  expandedId.value = id
  waitingId.value = undefined
  await nextTick()
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  headers.get(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}
</script>
