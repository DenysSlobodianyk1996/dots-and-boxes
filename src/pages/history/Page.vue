<template>
  <!-- History (HS-8..HS-20): the saved results, newest first, and the chosen one's final board and
       result. Phones: the detail above the list; from sm (where the game screen puts its side
       panel beside the board) the list on the left and the detail to its right, taking the rest
       of the width, so the list stays put whatever the board's size (HS-18). On a wide screen it all
       sits in a centred column just wide enough for the list, the largest board and the result
       panel side by side, so the list isn't pushed against the far left edge -->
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
      <div v-else class="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
        <!-- the chosen result: the locked board, then (lg: beside it) the read-only result panel
             (HS-16, HS-17), centred in the room the largest board would take. scroll-mt keeps a
             little room above it when it's scrolled to -->
        <div
          v-if="selected"
          ref="detail"
          data-history-detail
          class="flex min-w-0 scroll-mt-2 flex-col gap-4 sm:flex-1 lg:flex-row lg:items-start lg:justify-center lg:gap-6"
        >
          <GameBoard :dots-and-boxes-game="selected.game" :beside="BESIDE_BOARD" locked />
          <GameResult
            :key="selected.id"
            :dots-and-boxes-game="selected.game"
            read-only
            class="sm:max-w-md sm:min-w-53 lg:w-53 lg:shrink-0"
          />
        </div>

        <!-- capped at 448 px and scrolling inside itself, so the board and the list fit together
             (HS-14); each row a button that says whether it's the chosen one (HS-20). First from
             sm, though it follows the detail in the page (HS-18) -->
        <ul
          data-history-list
          class="flex max-h-112 w-full flex-col gap-2 overflow-y-auto overscroll-contain rounded-xl p-0.5 sm:order-first sm:w-80 sm:shrink-0"
        >
          <li v-for="entry in results" :key="entry.id">
            <button
              data-history-choose
              type="button"
              class="w-full cursor-pointer rounded-xl border px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
              :class="
                entry.id === selectedId
                  ? 'border-accent bg-accent-soft'
                  : 'border-border bg-surface hover:bg-surface-strong'
              "
              :aria-pressed="entry.id === selectedId"
              @click="choose(entry.id)"
            >
              <HistoryRow :entry />
            </button>
          </li>
        </ul>
      </div>
    </div>
  </AppScreen>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import GameBoard, { type BesideBoard } from '@/pages/dots-and-boxes/game/GameBoard.vue'
import GameResult from '@/pages/dots-and-boxes/game/GameResult.vue'
import { leaveScreen as back } from '@/router'
import { GameHistory, MAX_RESULTS } from '@/services'
import AppScreen from '@/shared/components/AppScreen.vue'
import BaseButton from '@/shared/components/BaseButton.vue'
import ArrowBackIcon from '@/shared/icons/ArrowBackIcon.vue'
import { BOARD_MAX_CELL, BOARD_PADDING, MAX_SIZE } from '@/static'
import HistoryRow from './HistoryRow.vue'

// beside the board, gaps included: from sm the list (w-80) and gap-6; from lg the result panel
// (w-53) and its gap-6 as well
const LIST_WITH_GAP = 320 + 24
const RESULT_WITH_GAP = 212 + 24
const BESIDE_BOARD: BesideBoard[] = [
  { query: '(min-width: 40rem)', width: LIST_WITH_GAP },
  { query: '(min-width: 64rem)', width: LIST_WITH_GAP + RESULT_WITH_GAP },
]
// the list, the largest board at full size (1 px border on each side) and the result panel side
// by side: History's widest layout, and so the width of its centred column (1094 px)
const HISTORY_MAX_WIDTH =
  LIST_WITH_GAP + MAX_SIZE * BOARD_MAX_CELL + BOARD_PADDING * 2 + 2 + RESULT_WITH_GAP

const { t } = useI18n()

// read once: nothing ends while History is open
const results = GameHistory.results()

// the newest result is chosen on open (HS-15)
const selectedId = ref(results[0]?.id)
const selected = computed(() => results.find((entry) => entry.id === selectedId.value))

const detail = useTemplateRef<HTMLElement>('detail')

// choosing a row shows its result and brings the board into view, smoothly unless the device
// asks for reduced motion; focus stays on the row (HS-19)
function choose(id: string) {
  selectedId.value = id
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  detail.value?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}
</script>
