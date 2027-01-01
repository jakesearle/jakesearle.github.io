<script setup lang="ts">
import { computed, ref } from 'vue';
import { UiButton, UiDialog, UiField, UiPanel, UiSegmented, UiSelect } from '../ui';
import { findUnfinished, type Game, type Player } from '../../utils/tichu';
import TichuAddPlayer from './TichuAddPlayer.vue';

const props = defineProps<{
  players: Player[];
  games: Game[];
  /** Saves a player and returns their id. */
  addPlayer: (name: string) => string;
}>();
const emit = defineEmits<{
  open: [id: string];
  start: [teamA: string[], teamB: string[], target: number];
}>();

/** Seats 0 and 1 are the first team, 2 and 3 the second. */
const seats = ref(['', '', '', '']);
const target = ref(1000);
const TEAMS = [
  { label: 'Team 1', seats: [0, 1] },
  { label: 'Team 2', seats: [2, 3] },
];
const TARGETS = [500, 1000].map((n) => ({ value: n, label: String(n) }));

const ready = computed(() => seats.value.every((id) => props.players.some((p) => p.id === id)));
const takenElsewhere = (id: string, seat: number) =>
  seats.value.some((other, i) => i !== seat && other === id);

/** The "Add new…" option. It opens a dialog instead of filling the seat. */
const ADD_NEW = 'add-new';
const addingSeat = ref<number | null>(null);
let previous = '';
const adding = computed({
  get: () => addingSeat.value !== null,
  set: (isOpen) => {
    if (isOpen || addingSeat.value === null) return;
    // Canceled: put back whoever was in the seat.
    seats.value[addingSeat.value] = previous;
    addingSeat.value = null;
  },
});

function pick(seat: number, id: string) {
  if (id === ADD_NEW) {
    previous = seats.value[seat];
    addingSeat.value = seat;
  }
  seats.value[seat] = id;
}

function addToSeat(name: string) {
  seats.value[addingSeat.value!] = props.addPlayer(name);
  addingSeat.value = null;
}

const duplicate = computed(() =>
  ready.value
    ? findUnfinished(props.games, { teamA: seats.value.slice(0, 2), teamB: seats.value.slice(2) })
    : undefined
);
const duplicateText = computed(() => {
  if (!duplicate.value) return '';
  const { createdAt, rounds } = duplicate.value;
  const date = new Date(createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' });
  const played = rounds.length === 1 ? '1 round' : `${rounds.length} rounds`;
  return `These teams already have a game in progress, started ${date} with ${played} played.`;
});

function start() {
  emit('start', seats.value.slice(0, 2), seats.value.slice(2), target.value);
}
</script>

<template>
  <div class="new">
    <UiPanel v-for="team in TEAMS" :key="team.label" :title="team.label">
      <div class="seats">
        <UiSelect
          v-for="seat in team.seats"
          :key="seat"
          :model-value="seats[seat]"
          class="seat"
          :aria-label="`${team.label}, player ${(seat % 2) + 1}`"
          @update:model-value="pick(seat, $event)"
        >
          <option value="" disabled>Pick…</option>
          <option
            v-for="p in players"
            :key="p.id"
            :value="p.id"
            :disabled="takenElsewhere(p.id, seat)"
          >
            {{ p.name }}
          </option>
          <option :value="ADD_NEW">Add new…</option>
        </UiSelect>
      </div>
    </UiPanel>

    <UiField label="Play to">
      <UiSegmented v-model="target" :options="TARGETS" block aria-label="Play to" />
    </UiField>

    <div v-if="duplicate" class="duplicate" role="status">
      <p>{{ duplicateText }}</p>
      <UiButton variant="primary" size="lg" block @click="$emit('open', duplicate.id)">
        Open that game
      </UiButton>
      <UiButton size="lg" block @click="start">Start another anyway</UiButton>
    </div>
    <UiButton v-else variant="primary" size="lg" block :disabled="!ready" @click="start">
      Start game
    </UiButton>

    <UiDialog v-model="adding" title="New player" size="sm">
      <TichuAddPlayer :players="players" label="Name" autofocus @add="addToSeat" />
    </UiDialog>
  </div>
</template>

<style scoped>
.new {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.duplicate {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 1rem;
  background-color: var(--vp-c-warning-soft);
  border-radius: var(--ui-radius-lg);
}

.duplicate p {
  margin: 0;
  line-height: 1.5;
}

.seats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem;
}

/* 16px keeps iOS from zooming in on focus. */
.seats .seat {
  width: 100%;
  min-width: 0;
  height: var(--ui-control-h-lg);
  font-size: 1rem;
}
</style>
