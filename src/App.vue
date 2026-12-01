<template>
  <!-- the screen's height and never scrolls: the header stays on top and each screen scrolls
       inside its own <main> (AppScreen.vue, MB-11) -->
  <div data-app-shell class="flex h-app flex-col overflow-hidden p-safe-2">
    <!-- every screen: game name on the left; Home (Settings only, WL-12), History (Welcome and
         Settings, HS-8), theme, rules and language on the right (VR-18, VR-21, VR-23). Settings'
         five buttons leave no room for the name on the narrowest phones (HS-23) -->
    <AppHeader :compact="route.name === 'settings'">
      <BaseIconButton
        v-if="route.name === 'settings'"
        data-home-button
        :aria-label="t('welcome.home')"
        @click="backToWelcome"
      >
        <HomeIcon :size="20" />
      </BaseIconButton>
      <!-- before a game only: Welcome and Settings (HS-8) -->
      <BaseIconButton
        v-if="route.name === 'welcome' || route.name === 'settings'"
        data-history-button
        :aria-label="t('history.title')"
        @click="router.push({ name: 'history' })"
      >
        <HistoryIcon :size="20" />
      </BaseIconButton>
      <ThemeToggle />
      <BaseIconButton
        ref="rulesButton"
        data-rules-button
        :aria-label="t('rules.open')"
        aria-haspopup="dialog"
        :aria-expanded="rulesPanel.isOpenedBy(rulesButton?.element)"
        @click="rulesPanel.open($event.currentTarget)"
      >
        <InfoIcon :size="20" />
      </BaseIconButton>
      <LanguageMenu />
    </AppHeader>
    <RouterView />
    <RulesPanel :return-focus-to="rulesButton?.element ?? null" />
  </div>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { backToWelcome } from '@/router'
import AppHeader from '@/shared/components/AppHeader.vue'
import BaseIconButton from '@/shared/components/BaseIconButton.vue'
import LanguageMenu from '@/shared/components/LanguageMenu.vue'
import RulesPanel from '@/shared/components/RulesPanel.vue'
import ThemeToggle from '@/shared/components/ThemeToggle.vue'
import { useRulesPanel } from '@/shared/composables/useRulesPanel'
import HistoryIcon from '@/shared/icons/HistoryIcon.vue'
import HomeIcon from '@/shared/icons/HomeIcon.vue'
import InfoIcon from '@/shared/icons/InfoIcon.vue'

const { t } = useI18n()
const rulesPanel = useRulesPanel()
const route = useRoute()
const router = useRouter()
const rulesButton = useTemplateRef('rulesButton')
</script>
