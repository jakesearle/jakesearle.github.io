<script setup lang="ts">
import { computed, ref } from 'vue';
import { UiButton, UiDialog, UiField, UiInput } from '../ui';
import { playerStats, toIcon, type Game, type Player } from '../../utils/tichu';
import TichuAvatar from './TichuAvatar.vue';
import TichuAddPlayer from './TichuAddPlayer.vue';

const props = defineProps<{ games: Game[]; players: Player[] }>();
const emit = defineEmits<{
  add: [name: string];
  update: [id: string, name: string, icon: string];
  remove: [id: string];
}>();

const rows = computed(() =>
  props.players.map((p) => ({ ...p, stats: playerStats(props.games, p.id) }))
);
const percent = (part: number, whole: number) =>
  whole ? `${Math.round((part / whole) * 100)}%` : '–';

const editing = ref<Player | null>(null);
const name = ref('');
const icon = ref('');
/** Shortcuts. The box takes any emoji or character. */
const ICONS = ['🐉', '🦅', '🐕', '🀄', '🦊', '🐼', '🐙', '🦄', '🍕', '🎲', '🔥', '👑'];
const open = computed({
  get: () => !!editing.value,
  set: (isOpen) => {
    if (!isOpen) editing.value = null;
  },
});
const hasGames = computed(() =>
  props.games.some((g) => [...g.teamA, ...g.teamB].includes(editing.value?.id ?? ''))
);
const taken = computed(() =>
  props.players.some(
    (p) => p.id !== editing.value?.id && p.name.toLowerCase() === name.value.trim().toLowerCase()
  )
);

function edit(player: Player) {
  editing.value = player;
  name.value = player.name;
  icon.value = player.icon;
}

function save() {
  const trimmed = name.value.trim();
  if (!editing.value || !trimmed || taken.value) return;
  emit('update', editing.value.id, trimmed, icon.value);
  editing.value = null;
}

function remove() {
  emit('remove', editing.value!.id);
  editing.value = null;
}
</script>

<template>
  <div class="players">
    <TichuAddPlayer :players="players" @add="$emit('add', $event)" />

    <article v-for="p in rows" :key="p.id" class="player">
      <header>
        <TichuAvatar :id="p.id" :name="p.name" :icon="p.icon" />
        <strong class="name">{{ p.name }}</strong>
        <UiButton size="sm" variant="ghost" :aria-label="`Edit ${p.name}`" @click="edit(p)">
          Edit
        </UiButton>
      </header>
      <dl>
        <div>
          <dt>Games won</dt>
          <dd>{{ p.stats.wins }} / {{ p.stats.games }}</dd>
        </div>
        <div>
          <dt>Out first</dt>
          <dd>{{ percent(p.stats.firstOuts, p.stats.rounds) }}</dd>
        </div>
        <div>
          <dt>Tichu</dt>
          <dd>{{ p.stats.tichuMade }} / {{ p.stats.tichuCalls }}</dd>
        </div>
        <div>
          <dt>Grand</dt>
          <dd>{{ p.stats.grandMade }} / {{ p.stats.grandCalls }}</dd>
        </div>
      </dl>
    </article>

    <UiDialog v-model="open" title="Edit player" size="sm">
      <form class="edit" @submit.prevent="save">
        <UiField label="Name" :hint="taken ? 'That name is taken.' : undefined">
          <UiInput v-model="name" size="lg" maxlength="30" autocomplete="off" />
        </UiField>
        <UiField label="Icon" hint="Any emoji or character. Leave empty to use their initial.">
          <UiInput
            :model-value="icon"
            size="lg"
            autocomplete="off"
            @update:model-value="icon = toIcon(String($event ?? ''))"
          />
        </UiField>
        <div class="icons" role="group" aria-label="Icon shortcuts">
          <UiButton
            v-for="e in ICONS"
            :key="e"
            class="emoji"
            :pressed="icon === e"
            @click="icon = e"
          >
            {{ e }}
          </UiButton>
        </div>
        <UiButton type="submit" variant="primary" size="lg" block :disabled="!name.trim() || taken">
          Save
        </UiButton>
        <p v-if="hasGames" class="note">
          Players with games can't be removed. Delete their games first, or rename them.
        </p>
        <UiButton v-else variant="ghost" block @click="remove">Remove player</UiButton>
      </form>
    </UiDialog>
  </div>
</template>

<style scoped>
.players {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.player {
  padding: 0.75rem 1rem;
  background-color: var(--ui-surface-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--ui-radius-lg);
}

.player header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

dl {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.5rem;
  margin: 0.4rem 0 0;
}

dt {
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--vp-c-text-2);
}

dd {
  margin: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.edit {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.icons {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.4rem;
}

.icons .emoji {
  height: var(--ui-control-h-lg);
  padding: 0;
  font-size: 1.35rem;
}

.note {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}
</style>
