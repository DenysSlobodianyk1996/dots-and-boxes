<template>
  <AppScreen>
    <component
      :is="componentConfig.component"
      v-bind="componentConfig.props"
      v-on="componentConfig.listeners"
    >
    </component>
    <!-- Welcome and the setup screen end with Privacy and Contact, pinned below them; the game
         screen has no footer (FT-1, FT-2, MB-11) -->
    <template v-if="!dotsAndBoxesGame.isGameStarted" #footer><AppFooter /></template>
  </AppScreen>
</template>

<script setup lang="ts">
import { DotsAndBoxesGame, type GameSetupForm } from '@/models'
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { backToWelcome } from '@/router'
import GameSetup from './game-setup/GameSetup.vue'
import Game from './Game.vue'
import Welcome from './welcome/Welcome.vue'
import AppFooter from '@/shared/components/AppFooter.vue'
import AppScreen from '@/shared/components/AppScreen.vue'
import { StorageService } from '@/services/storage.service.ts'
import { CURRENT_GAME, WELCOME_SEEN } from '@/static/storage-keys.ts'

const dotsAndBoxesGame = reactive<DotsAndBoxesGame>(new DotsAndBoxesGame())

const savedGame: Partial<DotsAndBoxesGame> | null = StorageService.getItem(CURRENT_GAME, {
  applyParse: true,
})
dotsAndBoxesGame.reset(savedGame)

// games saved before gameplay existed have no current player yet (PS-3)
if (
  dotsAndBoxesGame.isGameStarted &&
  !dotsAndBoxesGame.isFinished &&
  !dotsAndBoxesGame.currentPlayerName
) {
  dotsAndBoxesGame.start()
}

const route = useRoute()
const router = useRouter()

// the game was left on this page, so /game is on its way to Settings, not Welcome (WL-16)
const hasLeftGame = ref(false)
// the game was left with the result's History button: History follows Settings (RP-14)
let historyAfterGame = false

// a started game always shows, whatever the address; otherwise the address picks (WL-1..WL-3)
const screen = computed(() => {
  if (dotsAndBoxesGame.isGameStarted) return 'game'
  if (route.name === 'settings' || (route.name === 'game' && hasLeftGame.value)) return 'settings'
  return 'welcome'
})

// keeps the address on the screen on show. Replacing, so browser Back doesn't bounce off a
// redirect. The privacy route is left alone: this page is on its way out
watch(
  [() => dotsAndBoxesGame.isGameStarted, () => route.name],
  ([isStarted, name], [wasStarted] = [false, undefined]) => {
    if (wasStarted && !isStarted) hasLeftGame.value = true
    if (isStarted && (name === 'welcome' || name === 'settings')) {
      void router.replace({ name: 'game' })
    } else if (!isStarted && name === 'game') {
      const replaced = router.replace({ name: hasLeftGame.value ? 'settings' : 'welcome' })
      // History on top of the Settings that replaced /game, so back from History leads to
      // Settings, the screen before the game (RP-14, END-10). In the same task, so Settings
      // never paints in between
      if (historyAfterGame) {
        historyAfterGame = false
        void replaced.then(() => router.push({ name: 'history' }))
      }
    }
  },
  { immediate: true },
)

// Start, Home and Back remove the button that had focus, so it moves to the new screen's heading
// (WL-11, WL-12, SP-6)
watch(
  screen,
  (now, before) => {
    if (now === 'game' || before === 'game') return
    document.querySelector<HTMLElement>('[data-screen-heading]')?.focus()
  },
  { flush: 'post' },
)

const componentConfig = computed(() => {
  if (screen.value === 'game') {
    return {
      component: Game,
      props: {
        dotsAndBoxesGame,
      },
      listeners: {
        history: () => {
          historyAfterGame = true
        },
      },
    }
  }
  if (screen.value === 'welcome') {
    return {
      component: Welcome,
      props: {},
      listeners: {
        // later launches at / skip Welcome (RP-1, WL-11); a device that can't save still opens
        // Settings, and shows Welcome again on the next launch
        play: () => {
          try {
            StorageService.setItem(WELCOME_SEEN, 'true')
          } catch {
            // nothing to do: only the skip is lost
          }
          return router.push({ name: 'settings' })
        },
      },
    }
  }
  return {
    component: GameSetup,
    props: {},
    listeners: {
      gameSetup,
      // Back goes to Welcome as the header's Home does (SP-5, SP-6)
      back: backToWelcome,
    },
  }
})

// in Versus computer mode player2 is already the computer player (CM-9, ADR-0001)
function gameSetup({ gameMode, difficulty, turnRule, player1, player2, size }: GameSetupForm) {
  dotsAndBoxesGame
    .setGameMode(gameMode, difficulty)
    .setTurnRule(turnRule)
    .setPlayer1(player1)
    .setPlayer2(player2)
    .setSize(size)
    .start()
}
</script>

<style lang="scss" scoped></style>
