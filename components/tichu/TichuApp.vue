<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';
import { UiButton, UiPanel, UiTabs } from '../ui';
import type { TichuStore } from '../../utils/tichu-store';
import TichuGame from './TichuGame.vue';
import TichuGameList from './TichuGameList.vue';
import TichuNewGame from './TichuNewGame.vue';
import TichuPlayers from './TichuPlayers.vue';

// Loaded on the client only, so Firebase stays out of the prerendered page.
const store = shallowRef<TichuStore | null>(null);
const loadFailed = ref(false);
onMounted(async () => {
  try {
    store.value = (await import('../../utils/tichu-store')).createTichuStore();
  } catch (e) {
    console.error(e);
    loadFailed.value = true;
  }
});

const status = computed(() => store.value?.status.value ?? 'loading');
const error = computed(() => store.value?.error.value ?? '');
const players = computed(() => store.value?.players.value ?? []);
const games = computed(() => store.value?.games.value ?? []);

const tab = ref<'games' | 'new' | 'players'>('games');
const TABS = [
  { id: 'games', label: 'Games' },
  { id: 'new', label: 'New game' },
  { id: 'players', label: 'Players' },
] as const;

const openId = ref('');
const openGame = computed(() => games.value.find((g) => g.id === openId.value));

function start(teamA: string[], teamB: string[], target: number) {
  openId.value = store.value!.addGame({ teamA, teamB, target });
  tab.value = 'games';
}

function removeGame(id: string) {
  store.value!.deleteGame(id);
  openId.value = '';
}
</script>

<template>
  <div class="tichu">
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <p v-if="loadFailed" class="error" role="alert">
      The scorecard didn't load. Check your connection and refresh.
    </p>
    <p v-else-if="status === 'loading'" class="muted">Loading…</p>

    <UiPanel v-else-if="status === 'not-configured'" title="Almost there">
      Firebase isn't connected yet. Follow the steps in docs/tichu.md.
    </UiPanel>

    <UiPanel v-else-if="status === 'signed-out'" title="Scorekeepers only">
      <p class="lead">Sign in to see players and keep score.</p>
      <UiButton variant="primary" size="lg" block @click="store!.signIn()">
        Sign in with Google
      </UiButton>
    </UiPanel>

    <UiPanel v-else-if="status === 'not-approved'" title="Waiting for approval">
      <p class="lead">
        You're signed in, but not on the scorekeeper list. Send this ID to the site's owner. This
        page opens by itself once you're added.
      </p>
      <code class="uid">{{ store!.uid.value }}</code>
      <UiButton @click="store!.signOut()">Sign out</UiButton>
    </UiPanel>

    <UiPanel v-else-if="status === 'offline'" title="You're offline">
      Connect once so the scorecard can check your access.
    </UiPanel>

    <template v-else-if="store">
      <TichuGame
        v-if="openGame"
        :key="openGame.id"
        :game="openGame"
        :players="players"
        @back="openId = ''"
        @save="store.saveRounds(openGame.id, $event)"
        @remove="removeGame(openGame.id)"
      />
      <template v-else>
        <UiTabs v-model="tab" :tabs="TABS" id-prefix="tichu-" />
        <section
          :id="`tichu-panel-${tab}`"
          class="panel"
          role="tabpanel"
          :aria-labelledby="`tichu-tab-${tab}`"
        >
          <TichuGameList
            v-if="tab === 'games'"
            :games="games"
            :players="players"
            @open="openId = $event"
            @create="tab = 'new'"
          />
          <TichuNewGame
            v-else-if="tab === 'new'"
            :players="players"
            :add-player="store.addPlayer"
            @start="start"
          />
          <TichuPlayers
            v-else
            :games="games"
            :players="players"
            @add="store.addPlayer($event)"
            @rename="(id, name) => store!.renamePlayer(id, name)"
            @remove="store.deletePlayer($event)"
          />
        </section>
      </template>

      <footer class="foot">
        <span>{{ store.unsynced.value ? 'Waiting to sync…' : 'All scores synced' }}</span>
        <UiButton variant="link" @click="store.signOut()">Sign out</UiButton>
      </footer>
    </template>
  </div>
</template>

<style scoped>
.tichu {
  max-width: 560px;
  margin-top: 1.25rem;
}

.lead {
  margin: 0 0 1rem;
}

.uid {
  display: block;
  margin-bottom: 1rem;
  overflow-wrap: anywhere;
  user-select: all;
}

.panel {
  padding-top: 1.25rem;
}

.muted {
  color: var(--vp-c-text-2);
}

.error {
  padding: 0.75rem 1rem;
  color: var(--vp-c-danger-1);
  background-color: var(--vp-c-danger-soft);
  border-radius: var(--ui-radius);
}

.foot {
  display: flex;
  justify-content: space-between;
  margin-top: 2rem;
  padding-top: 0.75rem;
  font-size: 0.8125rem;
  color: var(--vp-c-text-2);
  border-top: 1px solid var(--vp-c-divider);
}
</style>
