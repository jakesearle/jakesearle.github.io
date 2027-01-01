<script setup lang="ts">
import { computed } from 'vue';
import { UiBadge, UiButton } from '../ui';
import { totalScore, winner, type Game, type Player } from '../../utils/tichu';

const props = defineProps<{ games: Game[]; players: Player[] }>();
defineEmits<{ open: [id: string]; create: [] }>();

const rows = computed(() => {
  const names = new Map(props.players.map((p) => [p.id, p.name]));
  const team = (ids: string[]) => ids.map((id) => names.get(id) ?? 'Removed player').join(' & ');
  return props.games.map((g) => ({
    id: g.id,
    won: winner(g),
    score: totalScore(g),
    a: team(g.teamA),
    b: team(g.teamB),
    date: new Date(g.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' }),
  }));
});
</script>

<template>
  <div v-if="!rows.length" class="empty">
    <p>No games yet.</p>
    <UiButton variant="primary" size="lg" @click="$emit('create')">Start a game</UiButton>
  </div>
  <div v-else class="list">
    <button v-for="g in rows" :key="g.id" type="button" class="game" @click="$emit('open', g.id)">
      <span class="meta">
        {{ g.date }}
        <UiBadge v-if="!g.won" tone="brand">In progress</UiBadge>
      </span>
      <span class="team" :class="{ won: g.won === 'a' }">
        <span class="names">{{ g.a }}</span>
        <span>{{ g.score.a }}</span>
      </span>
      <span class="team" :class="{ won: g.won === 'b' }">
        <span class="names">{{ g.b }}</span>
        <span>{{ g.score.b }}</span>
      </span>
    </button>
  </div>
</template>

<style scoped>
.empty {
  padding: 1.5rem 0;
  text-align: center;
  color: var(--vp-c-text-2);
}

.list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.game {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  padding: 0.85rem 1rem;
  text-align: left;
  background-color: var(--ui-surface-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--ui-radius-lg);
  transition: border-color var(--ui-transition);
}

.game:hover {
  border-color: var(--ui-control-hover-border);
}

.game:focus-visible {
  outline: none;
  box-shadow: var(--ui-focus-ring);
}

.meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.8125rem;
  color: var(--vp-c-text-2);
}

.team {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  font-variant-numeric: tabular-nums;
}

.names {
  min-width: 0;
  overflow-wrap: anywhere;
}

.won {
  font-weight: 700;
  color: var(--vp-c-brand-1);
}
</style>
