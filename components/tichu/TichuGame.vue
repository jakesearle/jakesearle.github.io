<script setup lang="ts">
import { computed, ref } from 'vue';
import { UiButton, UiDialog } from '../ui';
import {
  runningTotals,
  scoreRound,
  totalScore,
  winner,
  type Game,
  type Player,
  type Round,
} from '../../utils/tichu';
import TichuAvatar from './TichuAvatar.vue';
import TichuChart from './TichuChart.vue';
import TichuRoundForm from './TichuRoundForm.vue';

const props = defineProps<{ game: Game; players: Player[] }>();
const emit = defineEmits<{ back: []; save: [rounds: Round[]]; remove: [] }>();

const nameOf = (id: string) => props.players.find((p) => p.id === id)?.name ?? 'Removed player';
const iconOf = (id: string) => props.players.find((p) => p.id === id)?.icon;
const teams = computed(() => ({
  a: props.game.teamA.map(nameOf).join(' & '),
  b: props.game.teamB.map(nameOf).join(' & '),
}));
const total = computed(() => totalScore(props.game));
const won = computed(() => winner(props.game));

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const totals = computed(() => runningTotals(props.game));
const rows = computed(() => {
  return props.game.rounds.map((round, i) => ({
    score: scoreRound(props.game, round),
    total: totals.value[i],
    notes: [
      round.double ? 'Double victory' : '',
      ...Object.entries(round.calls).map(
        ([id, call]) =>
          `${nameOf(id)} ${id === round.first ? 'made' : 'missed'} ${call === 'grand' ? 'Grand Tichu' : 'Tichu'}`
      ),
    ]
      .filter(Boolean)
      .join(', '),
  }));
});

/** Round being edited; `rounds.length` means a new one, null means closed. */
const editing = ref<number | null>(null);
const roundOpen = computed({
  get: () => editing.value !== null,
  set: (isOpen) => {
    if (!isOpen) editing.value = null;
  },
});
const isNew = computed(() => editing.value === props.game.rounds.length);

function saveRound(round: Round) {
  const rounds = [...props.game.rounds];
  rounds[editing.value!] = round;
  emit('save', rounds);
  editing.value = null;
}

function removeRound() {
  emit(
    'save',
    props.game.rounds.filter((_, i) => i !== editing.value)
  );
  editing.value = null;
}

const confirmDelete = ref(false);
</script>

<template>
  <div class="tichu-game">
    <UiButton variant="ghost" size="sm" class="back" @click="$emit('back')">← All games</UiButton>

    <div class="board">
      <div v-for="t in ['a', 'b'] as const" :key="t" class="side" :class="{ won: won === t }">
        <span class="avatars">
          <TichuAvatar
            v-for="id in t === 'a' ? game.teamA : game.teamB"
            :id="id"
            :key="id"
            :name="nameOf(id)"
            :icon="iconOf(id)"
          />
        </span>
        <span class="names">{{ teams[t] }}</span>
        <span class="total">{{ total[t] }}</span>
      </div>
    </div>
    <p class="status" aria-live="polite">
      {{ won ? `${teams[won]} win!` : `Playing to ${game.target}` }}
    </p>

    <UiButton v-if="!won" variant="primary" size="lg" block @click="editing = game.rounds.length">
      Add round {{ game.rounds.length + 1 }}
    </UiButton>

    <TichuChart v-if="totals.length > 1" :totals="totals" :teams="teams" :target="game.target" />

    <ol v-if="rows.length" class="rounds">
      <li v-for="(r, i) in rows" :key="i">
        <button type="button" :aria-label="`Edit round ${i + 1}`" @click="editing = i">
          <span class="num">{{ i + 1 }}</span>
          <span class="cell">
            <strong>{{ r.total.a }}</strong>
            <small>{{ signed(r.score.a) }}</small>
          </span>
          <span class="cell">
            <strong>{{ r.total.b }}</strong>
            <small>{{ signed(r.score.b) }}</small>
          </span>
          <span v-if="r.notes" class="notes">{{ r.notes }}</span>
        </button>
      </li>
    </ol>
    <p v-if="rows.length" class="hint">Tap a round to fix it.</p>

    <UiButton variant="ghost" size="sm" @click="confirmDelete = true">Delete game</UiButton>

    <UiDialog v-model="roundOpen" :title="`Round ${(editing ?? 0) + 1}`">
      <TichuRoundForm
        :game="game"
        :name-of="nameOf"
        :icon-of="iconOf"
        :number="editing! + 1"
        :round="isNew ? undefined : game.rounds[editing!]"
        @save="saveRound"
        @remove="removeRound"
      />
    </UiDialog>

    <UiDialog v-model="confirmDelete" title="Delete this game?" size="sm">
      <p class="confirm">Its rounds disappear from everyone's stats. This can't be undone.</p>
      <template #footer>
        <UiButton variant="danger" size="lg" block @click="$emit('remove')">Delete game</UiButton>
      </template>
    </UiDialog>
  </div>
</template>

<style scoped>
.tichu-game .back {
  margin: 0 0 0.5rem -0.65rem;
}

.board {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.side {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  padding: 0.85rem 1rem;
  background-color: var(--ui-surface-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--ui-radius-lg);
}

.side.won {
  background-color: var(--vp-c-brand-soft);
  border-color: var(--vp-c-brand-1);
}

.avatars {
  display: flex;
  gap: 0.25rem;
  margin-bottom: 0.35rem;
}

.names {
  font-size: 0.875rem;
  line-height: 1.35;
  color: var(--vp-c-text-2);
  overflow-wrap: anywhere;
}

.total {
  font-size: 2.5rem;
  font-weight: 700;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
}

.status {
  margin: 0.75rem 0;
  text-align: center;
  color: var(--vp-c-text-2);
}

.rounds {
  margin: 1.25rem 0 0;
  padding: 0;
  list-style: none;
}

.rounds li {
  margin: 0;
  border-top: 1px solid var(--vp-c-divider);
}

.rounds button {
  display: grid;
  grid-template-columns: 2rem 1fr 1fr;
  align-items: baseline;
  width: 100%;
  min-height: 44px;
  padding: 0.5rem 0.25rem;
  text-align: left;
  font-variant-numeric: tabular-nums;
}

.rounds button:hover {
  background-color: var(--vp-c-bg-soft);
}

.rounds button:focus-visible {
  outline: none;
  box-shadow: var(--ui-focus-ring);
}

.num,
.cell small,
.notes,
.hint {
  color: var(--vp-c-text-2);
}

.cell small {
  margin-left: 0.4rem;
}

.notes {
  grid-column: 2 / -1;
  font-size: 0.8125rem;
  line-height: 1.5;
}

.hint {
  margin: 0.5rem 0 1rem;
  font-size: 0.8125rem;
}

.confirm {
  margin: 0;
}
</style>
