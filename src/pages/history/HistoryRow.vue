<template>
  <!-- one result (HS-12, HS-13): when it ended, the size, the opponent, Draw and Stopped on top;
       both players in their colors around the score below, a trophy by the winner -->
  <span data-history-row class="flex flex-col gap-1.5 text-left">
    <!-- every part starts with its separator, and the line is shifted left by one separator
         inside a box that clips it, so whichever part starts a line, wrapped or not, has its
         separator cut off: no line starts or ends on a dot -->
    <span class="overflow-hidden">
      <span class="-ms-4 flex flex-wrap items-center gap-y-1 text-xs text-muted">
        <span class="flex">
          <span aria-hidden="true" class="w-4 shrink-0 text-center">·</span>
          <time data-history-date :datetime="entry.endedAt.toISOString()">{{ date }}</time>
        </span>
        <span class="flex">
          <span aria-hidden="true" class="w-4 shrink-0 text-center">·</span>
          <span data-history-size>{{ t('history.size', { size: game.size }) }}</span>
        </span>
        <span v-if="game.isComputerGame && game.difficulty" class="flex">
          <span aria-hidden="true" class="w-4 shrink-0 text-center">·</span>
          <span data-history-opponent>{{
            t('history.vsComputer', { difficulty: t(`setup.${game.difficulty}`) })
          }}</span>
        </span>
        <!-- a separator's width of room, so the tags never start in the clipped strip -->
        <span class="ms-auto flex gap-1 ps-4">
          <span
            v-if="!game.winner"
            data-history-draw
            class="rounded-full bg-accent-soft px-2 py-0.5 text-ink-soft"
            >{{ t('history.draw') }}</span
          >
          <span
            v-if="game.finishReason === 'stopped'"
            data-history-stopped
            class="rounded-full bg-surface-strong px-2 py-0.5 text-ink-soft"
            >{{ t('history.stopped') }}</span
          >
        </span>
      </span>
    </span>
    <span class="flex items-center gap-2 text-sm text-ink">
      <template v-for="(player, index) in game.players" :key="player.name">
        <span
          v-if="index > 0"
          data-history-score
          class="shrink-0 font-bold whitespace-nowrap text-ink-soft tabular-nums"
          >{{ score }}</span
        >
        <!-- the second player mirrors the first, so both names sit next to the score -->
        <span
          data-history-player
          class="flex min-w-0 flex-1 items-center gap-1.5"
          :class="{ 'flex-row-reverse text-right': index > 0 }"
        >
          <span
            data-history-color
            class="size-3 shrink-0 rounded-full"
            :style="{ backgroundColor: player.color }"
          />
          <PlayerName
            data-history-name
            :name="player.name"
            :icon-size="14"
            class="min-w-0 wrap-break-word"
            :class="{ 'font-bold': isWinner(player.name) }"
          />
          <TrophyIcon v-if="isWinner(player.name)" :size="16" class="shrink-0 text-accent" />
        </span>
      </template>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { GameHistoryEntry } from '@/services'
import PlayerName from '@/shared/components/PlayerName.vue'
import TrophyIcon from '@/shared/icons/TrophyIcon.vue'

const props = defineProps<{ entry: GameHistoryEntry }>()

const { t, locale } = useI18n()

const game = computed(() => props.entry.game)

// medium date and short time in the interface language (HS-12)
const date = computed(() =>
  new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeStyle: 'short' }).format(
    props.entry.endedAt,
  ),
)

// player 1's squares first, as the names around it are ordered
const score = computed(() =>
  game.value.players.map((player) => game.value.scoreOf(player.name)).join(' : '),
)

function isWinner(name: string) {
  return game.value.winner?.name === name
}
</script>
