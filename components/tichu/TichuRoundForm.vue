<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { UiButton, UiCheckbox, UiSegmented, UiSlider } from '../ui';
import {
  MAX_CARDS,
  MIN_CARDS,
  scoreRound,
  teamOf,
  type Call,
  type Game,
  type Round,
} from '../../utils/tichu';
import TichuAvatar from './TichuAvatar.vue';

const props = defineProps<{
  game: Game;
  nameOf: (id: string) => string;
  iconOf: (id: string) => string | undefined;
  /** Which round this is, counting from 1. */
  number: number;
  /** The round to edit. Leave out for a new one. */
  round?: Round;
}>();
const emit = defineEmits<{ save: [round: Round]; remove: [] }>();

const seats = [...props.game.teamA, ...props.game.teamB];
const CALLS: { value: Call | 'none'; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'tichu', label: 'Tichu' },
  { value: 'grand', label: 'Grand' },
];

// The form starts fresh each time the dialog opens, so props are only read once.
const first = ref(props.round?.first ?? '');
const double = ref(props.round?.double ?? false);
const cardsA = ref(props.round?.cardsA ?? 50);
const calls = reactive<Record<string, Call | 'none'>>(
  Object.fromEntries(seats.map((id) => [id, props.round?.calls[id] ?? 'none']))
);

const teamName = (ids: string[]) => ids.map(props.nameOf).join(' & ');
const partner = computed(() => {
  if (!first.value) return '';
  const team = teamOf(props.game, first.value) === 'a' ? props.game.teamA : props.game.teamB;
  return props.nameOf(team.find((id) => id !== first.value)!);
});
const doubleLabel = computed(() =>
  partner.value ? `Double victory with ${partner.value}` : 'Double victory'
);

const result = computed<Round>(() => ({
  first: first.value,
  double: double.value,
  cardsA: double.value ? 0 : cardsA.value,
  calls: Object.fromEntries(
    Object.entries(calls).filter((e): e is [string, Call] => e[1] !== 'none')
  ),
}));
const score = computed(() => scoreRound(props.game, result.value));

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

function nudge(by: number) {
  cardsA.value = Math.min(MAX_CARDS, Math.max(MIN_CARDS, cardsA.value + by));
}
</script>

<template>
  <form class="form" @submit.prevent="emit('save', result)">
    <fieldset>
      <legend>Who went out first?</legend>
      <div class="grid">
        <UiButton
          v-for="id in seats"
          :key="id"
          size="lg"
          class="who"
          :pressed="first === id"
          @click="first = id"
        >
          <TichuAvatar :id="id" :name="nameOf(id)" :icon="iconOf(id)" />
          <span class="clip">{{ nameOf(id) }}</span>
        </UiButton>
      </div>
      <UiCheckbox v-model="double" class="double" :disabled="!first">{{ doubleLabel }}</UiCheckbox>
    </fieldset>

    <fieldset>
      <legend>Calls</legend>
      <div v-for="id in seats" :key="id" class="call">
        <span class="clip">{{ nameOf(id) }}</span>
        <UiSegmented v-model="calls[id]" :options="CALLS" :aria-label="`${nameOf(id)}'s call`" />
      </div>
    </fieldset>

    <fieldset v-if="!double">
      <legend>Card points</legend>
      <div class="points">
        <span>
          {{ teamName(game.teamA) }}
          <strong>{{ cardsA }}</strong>
        </span>
        <span class="right">
          {{ teamName(game.teamB) }}
          <strong>{{ 100 - cardsA }}</strong>
        </span>
      </div>
      <div class="stepper">
        <UiButton
          size="lg"
          icon
          :disabled="cardsA >= MAX_CARDS"
          :aria-label="`5 more for ${teamName(game.teamA)}`"
          @click="nudge(5)"
        >
          +
        </UiButton>
        <UiSlider
          v-model.number="cardsA"
          class="slide"
          :min="MIN_CARDS"
          :max="MAX_CARDS"
          step="5"
          :aria-label="`Card points for ${teamName(game.teamA)}`"
        />
        <UiButton
          size="lg"
          icon
          :disabled="cardsA <= MIN_CARDS"
          :aria-label="`5 more for ${teamName(game.teamB)}`"
          @click="nudge(-5)"
        >
          +
        </UiButton>
      </div>
    </fieldset>

    <div class="result" aria-live="polite">
      <span v-if="double" class="names">{{ teamName(game.teamA) }}</span>
      <span v-if="double" class="names right">{{ teamName(game.teamB) }}</span>
      <div class="totals">
        <strong>{{ first ? signed(score.a) : '–' }}</strong>
        <span>Round {{ number }}</span>
        <strong class="right">{{ first ? signed(score.b) : '–' }}</strong>
      </div>
    </div>
    <UiButton type="submit" variant="primary" size="lg" block :disabled="!first">
      Save round
    </UiButton>
    <UiButton v-if="round" variant="ghost" block @click="emit('remove')">Delete round</UiButton>
  </form>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

fieldset {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: none;
}

legend {
  margin-bottom: 0.5rem;
  padding: 0;
  font-weight: 600;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto auto;
  grid-auto-flow: column;
  gap: 0.5rem;
}

.grid .who {
  min-width: 0;
}

.clip {
  min-width: 0;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.double {
  min-height: 44px;
}

.call {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 44px;
}

.points {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.875rem;
  color: var(--vp-c-text-2);
}

.points span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.points strong {
  display: block;
  font-size: 1.5rem;
  color: var(--vp-c-text-1);
  font-variant-numeric: tabular-nums;
}

.right {
  text-align: right;
}

.stepper {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.25rem;
}

.slide {
  flex: 1;
  min-width: 0;
}

/* Sits under the card points like the total of a sum. */
.result {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 1rem;
  padding-top: 0.75rem;
  font-size: 0.875rem;
  color: var(--vp-c-text-2);
  border-top: 1px solid var(--vp-c-divider);
}

.names {
  min-width: 0;
  overflow-wrap: anywhere;
}

.totals {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: 1fr auto 1fr;
  align-items: baseline;
}

.totals strong {
  font-size: 1.5rem;
  color: var(--vp-c-text-1);
  font-variant-numeric: tabular-nums;
}
</style>
