<template>
  <!-- History (HS-8..HS-13): the saved results, newest first, and a way back. The layout leaves
       room for the chosen result's board: above the list on phones, to its left from sm (HS-18) -->
  <AppScreen>
    <div data-history-screen class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-2xl font-extrabold text-ink">
          {{ t('history.title') }}
        </h1>
        <BaseButton
          data-history-back
          color="secondary"
          type="button"
          class="min-h-11 sm:min-h-0"
          @click="back"
        >
          {{ t('history.back') }}
        </BaseButton>
      </div>

      <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-center sm:gap-6">
        <p v-if="results.length === 0" data-history-empty class="text-center text-muted">
          {{ t('history.empty') }}
        </p>
        <ul v-else data-history-list class="flex w-full flex-col gap-2 sm:max-w-md">
          <li
            v-for="entry in results"
            :key="entry.id"
            class="rounded-xl border border-border bg-surface px-3 py-2"
          >
            <HistoryRow :entry />
          </li>
        </ul>
      </div>
    </div>
  </AppScreen>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { leaveScreen as back } from '@/router'
import { GameHistory } from '@/services'
import AppScreen from '@/shared/components/AppScreen.vue'
import BaseButton from '@/shared/components/BaseButton.vue'
import HistoryRow from './HistoryRow.vue'

const { t } = useI18n()

// read once: nothing ends while History is open
const results = GameHistory.results()
</script>
