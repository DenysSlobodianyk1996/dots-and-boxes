<template>
  <!-- centered horizontally, top-aligned (MB-9) -->
  <div class="mx-auto max-w-130">
    <!-- only about settings: how to play is on Welcome and in the rules panel (WL-13) -->
    <!-- takes focus when Start opens this screen; a ring only for keyboard use -->
    <h3
      data-setup-title
      data-screen-heading
      tabindex="-1"
      class="mb-4 rounded-lg text-center text-2xl font-extrabold focus-visible:outline-2 focus-visible:outline-accent"
    >
      {{ t('setup.title') }}
    </h3>
    <!-- keep-values: what's typed survives a game mode switch (CM-10) -->
    <Form
      ref="form"
      :initial-values="formInitialValues"
      keep-values
      class="flex flex-col gap-4"
      @submit="submit"
      v-slot="{ values }"
    >
      <!-- first, in both modes, above the game mode switch (GS-7, TU-1..TU-4) -->
      <BaseSegmentedControl
        v-model="turnRule"
        :label="t('setup.turnRule')"
        :options="turnRuleOptions"
        :hint="turnRuleHint"
      />
      <BaseSegmentedControl v-model="gameMode" :label="t('setup.mode')" :options="modeOptions" />
      <!-- difficulty only in Versus computer mode (CM-5, CM-6) -->
      <BaseSegmentedControl
        v-if="isComputerMode"
        v-model="difficulty"
        :label="t('setup.difficulty')"
        :options="difficultyOptions"
        :hint="difficultyHint"
      />

      <div class="flex flex-col gap-4 sm:flex-row">
        <template v-if="isComputerMode">
          <PlayerField
            :number="1"
            parent-form="player1"
            :legend="t('setup.you')"
            :other-player-names="[]"
            reject-computer-name
          />
          <ComputerOpponentField :color="computerColorFor(values.player1?.color)" />
        </template>
        <template v-else>
          <PlayerField
            :number="1"
            parent-form="player1"
            :other-player-names="[values.player2?.name]"
            :other-player-color="values.player2?.color"
          />
          <PlayerField
            :number="2"
            parent-form="player2"
            :other-player-names="[values.player1?.name]"
            :other-player-color="values.player1?.color"
          />
        </template>
      </div>

      <Field
        name="size"
        :label="t('setup.size')"
        :rules="`required|integer|min_value:${MIN_SIZE}|max_value:${MAX_SIZE}`"
        v-slot="{ field, errorMessage }"
      >
        <div class="flex flex-col gap-2">
          <BaseLabel :for="field.name" required>{{ t('setup.size') }}</BaseLabel>
          <BaseInput
            v-bind="field"
            :id="field.name"
            :title="field.value"
            type="number"
            aria-required="true"
            :aria-invalid="errorMessage ? 'true' : undefined"
            :aria-describedby="errorMessage ? `${sizeHintId} ${sizeErrorId}` : sizeHintId"
          />
          <!-- the hint always shows; a validation error goes below it, and both describe the
               input (GS-2) -->
          <BaseHint :id="sizeHintId">{{
            t('setup.sizeHint', { min: MIN_SIZE, max: MAX_SIZE })
          }}</BaseHint>
          <BaseFieldError :id="sizeErrorId" :errorMessage />
        </div>
      </Field>

      <!-- Back to the left of Play, equal width (SP-5); part of the form, not the footer (FT-1) -->
      <div data-setup-actions class="flex gap-3">
        <BaseButton
          color="secondary"
          type="button"
          data-setup-back
          class="min-w-0 flex-1"
          @click="emit('back')"
        >
          {{ t('setup.back') }}
        </BaseButton>
        <BaseButton color="primary" type="submit" data-setup-play class="min-w-0 flex-1">
          {{ t('setup.play') }}
        </BaseButton>
      </div>
    </Form>
  </div>
</template>

<script setup lang="ts">
import { Form, Field, defineRule } from 'vee-validate'
import { required, integer, min_value, max_value } from '@vee-validate/rules'
import { computed, onBeforeUnmount, ref, useId, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import PlayerField from './PlayerField.vue'
import ComputerOpponentField from './ComputerOpponentField.vue'
import { useSetupDraft, type SetupFormValues } from './useSetupDraft'
import { readLastSettings, saveLastSettings } from './last-settings'
import {
  createComputerPlayer,
  type Difficulty,
  type GameMode,
  type GameSetupForm,
  type TurnRule,
} from '@/models'

import BaseLabel from '@/shared/components/BaseLabel.vue'
import BaseInput from '@/shared/components/BaseInput.vue'
import BaseFieldError from '@/shared/components/BaseFieldError.vue'
import BaseButton from '@/shared/components/BaseButton.vue'
import BaseSegmentedControl from '@/shared/components/BaseSegmentedControl.vue'
import BaseHint from '@/shared/components/BaseHint.vue'

import { computerColorFor } from '@/utils'
import { MAX_SIZE, MIN_SIZE } from '@/static'

defineRule('required', required)
defineRule('integer', integer)
defineRule('min_value', min_value)
defineRule('max_value', max_value)

const { t } = useI18n()
const sizeHintId = useId()
const sizeErrorId = useId()

// each value with its label's message key, listed once; the switches show them in this order
const GAME_MODE_OPTIONS: { value: GameMode; labelKey: string }[] = [
  { value: 'computer', labelKey: 'setup.modeComputer' },
  { value: 'twoPlayers', labelKey: 'setup.modeTwoPlayers' },
]
// hintKey: as for difficulty, the hint describes only the selected turn rule (TU-3)
const TURN_RULE_OPTIONS: { value: TurnRule; labelKey: string; hintKey: string }[] = [
  { value: 'extraTurn', labelKey: 'setup.extraTurn', hintKey: 'setup.extraTurnHint' },
  { value: 'oneLineEach', labelKey: 'setup.oneLineEach', hintKey: 'setup.oneLineEachHint' },
]
// hintKey: the hint under the difficulty switch describes only the selected difficulty (VC-26)
const DIFFICULTY_OPTIONS: { value: Difficulty; labelKey: string; hintKey: string }[] = [
  { value: 'easy', labelKey: 'setup.easy', hintKey: 'setup.easyHint' },
  { value: 'normal', labelKey: 'setup.normal', hintKey: 'setup.normalHint' },
]

// a draft left by going Home comes back as it was (WL-11, WL-12); otherwise Settings opens with
// the last game started, kept across launches, or the defaults (ET-1..ET-12)
const setupDraft = useSetupDraft()
const initial = setupDraft.read() ?? readLastSettings()

const gameMode = ref<GameMode>(initial.gameMode)
const turnRule = ref<TurnRule>(initial.turnRule)
const difficulty = ref<Difficulty>(initial.difficulty)
const isComputerMode = computed(() => gameMode.value === 'computer')

const modeOptions = computed(() =>
  GAME_MODE_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) })),
)
const turnRuleOptions = computed(() =>
  TURN_RULE_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) })),
)
const turnRuleHint = computed(() => {
  const option = TURN_RULE_OPTIONS.find(({ value }) => value === turnRule.value)
  return option ? t(option.hintKey) : undefined
})
const difficultyOptions = computed(() =>
  DIFFICULTY_OPTIONS.map(({ value, labelKey }) => ({ value, label: t(labelKey) })),
)
const difficultyHint = computed(() => {
  const option = DIFFICULTY_OPTIONS.find(({ value }) => value === difficulty.value)
  return option ? t(option.hintKey) : undefined
})

const formInitialValues: SetupFormValues = initial.values

const form = useTemplateRef<{ getValues: () => SetupFormValues }>('form')
let isSubmitted = false
onBeforeUnmount(() => {
  if (isSubmitted || !form.value) return
  setupDraft.save({
    values: form.value.getValues(),
    gameMode: gameMode.value,
    turnRule: turnRule.value,
    difficulty: difficulty.value,
  })
})

const emit = defineEmits<{
  gameSetup: [GameSetupForm]
  // back to Welcome, like Home: the draft is kept on unmount (SP-6)
  back: []
}>()

// In Versus computer mode the second player is the computer player; values typed for a second
// person stay in the form (CM-10) but aren't used.
function submit(values: Record<string, unknown>) {
  const { player1, player2, size } = values as SetupFormValues
  isSubmitted = true
  setupDraft.clear()
  // the whole form, the second player's fields too (CM-10, ET-7); the difficulty even in Two
  // players, for the next Versus computer game (CM-7)
  saveLastSettings({
    gameMode: gameMode.value,
    turnRule: turnRule.value,
    difficulty: difficulty.value,
    values: { player1, player2, size },
  })
  emit(
    'gameSetup',
    isComputerMode.value
      ? {
          gameMode: 'computer',
          difficulty: difficulty.value,
          turnRule: turnRule.value,
          player1,
          player2: createComputerPlayer(player1.color),
          size,
        }
      : {
          gameMode: 'twoPlayers',
          difficulty: null,
          turnRule: turnRule.value,
          player1,
          player2,
          size,
        },
  )
}
</script>

<style lang="scss" scoped></style>
