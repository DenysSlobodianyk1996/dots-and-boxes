<template>
  <div class="flex flex-col gap-4">
    <!-- board + panel centered horizontally, top-aligned (MB-9) -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-center sm:gap-6">
      <GameBoard
        v-model:selected-dot="selectedDot"
        :dots-and-boxes-game="dotsAndBoxesGame"
        :locked="isBoardLocked"
      />
      <GameResult
        v-if="dotsAndBoxesGame.isFinished"
        :dots-and-boxes-game="dotsAndBoxesGame"
        @new-game-settings="newGameSettings"
        @rematch="rematch"
        @history="openHistory"
      />
      <GameStatus
        v-else
        :dots-and-boxes-game="dotsAndBoxesGame"
        :hint="hint"
        :draw-again="!!claimedBy"
        :reserved-hints="reservedHints"
        v-model:confirming="isStopDialogOpen"
        :thinking="isBoardLocked"
        @stop="stop"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Dot, DotsAndBoxesGame } from '@/models'
import { GameHistory, StorageService } from '@/services'
import { CURRENT_GAME } from '@/static'
import { computed, onUnmounted, ref, watch, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import GameBoard from './game/GameBoard.vue'
import GameResult from './game/GameResult.vue'
import GameStatus from './game/GameStatus.vue'
import { HINT_KEYS } from './game/hint-keys'
import { useRulesPanel } from '@/shared/composables/useRulesPanel'
import { useStopDialog } from '@/shared/composables/useStopDialog'
import { useComputerTurn } from './useComputerTurn'
import { useDisplayName } from '@/shared/composables/useDisplayName'

const props = defineProps<{
  dotsAndBoxesGame: DotsAndBoxesGame
}>()

const emit = defineEmits<{
  // the result's History button: the game is ended, History is for the page to open (RP-12)
  history: []
}>()

const selectedDot = ref<Dot | null>(null)

const { t } = useI18n()

const displayName = useDisplayName()

// the draw-again hint for a person who just claimed (TR-1, END-8): "You …" in Versus computer mode
function drawAgainHint(name: string) {
  return props.dotsAndBoxesGame.isComputerGame
    ? t(HINT_KEYS.drawAgainYou)
    : t(HINT_KEYS.drawAgain, { name: displayName(name) })
}

// the person on turn drew the newest line and it claimed: they draw again, and the hint says so
// until their next line (ET-20, ET-21)
const claimedBy = computed(() => {
  const game = props.dotsAndBoxesGame
  const owner = game.newestLine?.ownerName
  if (game.isFinished || game.isComputerTurn || !owner) return null
  return owner === game.currentPlayerName && game.newestLineClaims > 0 ? owner : null
})

const hint = computed(() => {
  if (claimedBy.value) {
    return drawAgainHint(claimedBy.value)
  }
  if (selectedDot.value) {
    return t(HINT_KEYS.selected)
  }
  if (props.dotsAndBoxesGame.lines.length === 0) {
    return t(HINT_KEYS.firstLine)
  }
  return t(HINT_KEYS.start)
})

// the Stop dialog is open: the computer waits for the answer (VC-13); it waits while the rules
// panel is open too (VR-31). The Stop dialog's state is shared so the Android back button can
// close it (AR-3); it never outlives the game screen.
const rulesPanel = useRulesPanel()
const stopDialog = useStopDialog()
// a top-level ref, so the template unwraps it for v-model
const isStopDialogOpen = stopDialog.isOpen
onUnmounted(stopDialog.close)

// the computer player's turns: ~1 s pause, then its line (CM-11, CM-15, CM-31)
const computerTurn = useComputerTurn(
  () => props.dotsAndBoxesGame,
  () => stopDialog.isOpen.value || rulesPanel.isOpen.value,
)

// on the computer's turn nothing can be picked and clicks are ignored (CM-16)
const isBoardLocked = computed(
  () => computerTurn.isThinking.value || props.dotsAndBoxesGame.isComputerTurn,
)

// every hint this game can show, so the hint area keeps the tallest one's height (UP-5, END-8).
// The draw-again hints and "moves again" show only under Extra turn (TU-12)
const reservedHints = computed(() => {
  const game = props.dotsAndBoxesGame
  const basic = [t(HINT_KEYS.firstLine), t(HINT_KEYS.start), t(HINT_KEYS.selected)]
  if (game.turnRule !== 'extraTurn') return basic
  const persons = game.isComputerGame ? game.players.slice(0, 1) : game.players
  return [
    ...basic,
    ...persons.map((player) => drawAgainHint(player.name)),
    // the computer's "moves again" shows in the hint box too (ET-29)
    ...(game.isComputerGame
      ? [t('status.computerMovesAgainOne'), t('status.computerMovesAgainTwo')]
      : []),
  ]
})

watchEffect(() => {
  StorageService.setItem(CURRENT_GAME, props.dotsAndBoxesGame)
})

// a game that ends here, completed or stopped, is kept for History (HS-1, HS-4). Not immediate:
// a game restored already finished was kept when it ended (HS-5)
watch(
  () => props.dotsAndBoxesGame.isFinished,
  (isFinished, wasFinished) => {
    if (isFinished && !wasFinished) GameHistory.record(props.dotsAndBoxesGame)
  },
)

function stop() {
  stopDialog.close()
  computerTurn.cancel()
  selectedDot.value = null
  props.dotsAndBoxesGame.stop()
}

function rematch() {
  computerTurn.cancel()
  selectedDot.value = null
  props.dotsAndBoxesGame.start()
}

function newGameSettings() {
  computerTurn.cancel()
  StorageService.removeItem(CURRENT_GAME)
  props.dotsAndBoxesGame.reset()
}

// History in place of the game (RP-12..RP-14, END-10): the game ends as Settings ends it (it's
// already in History), and the page opens History on top of the Settings that replaces /game
function openHistory() {
  newGameSettings()
  emit('history')
}
</script>

<style lang="scss" scoped></style>
