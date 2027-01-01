<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';
import { UiButton, UiDialog, UiPanel, UiTabs } from '../ui';
import type { TichuStore } from '../../utils/tichu-store';
import TichuGame from './TichuGame.vue';
import TichuGameList from './TichuGameList.vue';
import TichuIcon from './TichuIcon.vue';
import TichuNewGame from './TichuNewGame.vue';
import TichuPlayers from './TichuPlayers.vue';
import TichuScorekeepers from './TichuScorekeepers.vue';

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
  { id: 'games', label: 'Games', icon: 'games' },
  { id: 'new', label: 'New game', icon: 'plus' },
  { id: 'players', label: 'Players', icon: 'players' },
] as const;

const showSettings = ref(false);
const unsynced = computed(() => store.value?.unsynced.value ?? false);
const syncLabel = computed(() => (unsynced.value ? 'Waiting to sync' : 'All scores synced'));

const copied = ref(false);
async function copyCode() {
  try {
    await navigator.clipboard.writeText(store.value!.uid.value);
    copied.value = true;
  } catch {
    // Clipboard blocked. The code is on screen to select by hand.
  }
}

const openId = ref('');
const openGame = computed(() => games.value.find((g) => g.id === openId.value));

function start(teamA: string[], teamB: string[], target: number) {
  openId.value = store.value!.addGame({ teamA, teamB, target });
  tab.value = 'games';
}

function reopen(id: string) {
  openId.value = id;
  tab.value = 'games';
}

function removeGame(id: string) {
  store.value!.deleteGame(id);
  openId.value = '';
}
</script>

<template>
  <div class="tichu">
    <header class="top">
      <h1>Tichu Scorecard</h1>
      <div v-if="status === 'ready'" class="tools">
        <span
          class="sync"
          :class="{ waiting: unsynced }"
          role="img"
          :aria-label="syncLabel"
          :title="syncLabel"
        >
          <TichuIcon :name="unsynced ? 'syncing' : 'synced'" :size="20" />
        </span>
        <UiButton variant="ghost" icon aria-label="Settings" @click="showSettings = true">
          <TichuIcon name="settings" :size="20" />
        </UiButton>
      </div>
    </header>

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
        You're signed in, but not on the scorekeeper list. Send this code to the site's owner. This
        page opens by itself once you're added.
      </p>
      <code class="uid">{{ store!.uid.value }}</code>
      <div class="actions">
        <UiButton variant="primary" @click="copyCode">
          {{ copied ? 'Copied' : 'Copy code' }}
        </UiButton>
        <UiButton @click="store!.signOut()">Sign out</UiButton>
      </div>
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
        <UiTabs v-model="tab" class="tabs" :tabs="TABS" id-prefix="tichu-">
          <template #tab="{ tab: t }">
            <TichuIcon :name="TABS.find((x) => x.id === t.id)!.icon" />
            {{ t.label }}
          </template>
        </UiTabs>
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
            :games="games"
            :add-player="store.addPlayer"
            @open="reopen"
            @start="start"
          />
          <TichuPlayers
            v-else
            :games="games"
            :players="players"
            @add="store.addPlayer($event)"
            @update="(id, name, icon) => store!.updatePlayer(id, name, icon)"
            @remove="store.deletePlayer($event)"
          />
        </section>
      </template>

      <UiDialog v-model="showSettings" title="Settings" size="sm">
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <TichuScorekeepers
          v-if="store.isOwner.value"
          :scorekeepers="store.scorekeepers.value"
          :me="store.uid.value"
          @add="(id, name) => store!.addScorekeeper(id, name)"
          @remove="store.removeScorekeeper($event)"
        />
        <p class="sync-note">
          {{
            unsynced
              ? "Some scores haven't synced. Go online first, or signing out will lose them."
              : 'All scores synced. Signing out removes them from this device only.'
          }}
        </p>
        <UiButton
          size="lg"
          block
          :variant="unsynced ? 'danger' : 'secondary'"
          @click="store.signOut()"
        >
          {{ unsynced ? 'Sign out and lose them' : 'Sign out' }}
        </UiButton>
      </UiDialog>
    </template>
  </div>
</template>

<style scoped>
.tichu {
  max-width: 560px;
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

.actions {
  display: flex;
  gap: 0.5rem;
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

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.tools {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.25rem;
  margin-right: -0.5rem;
}

.sync {
  display: inline-flex;
  color: var(--vp-c-text-2);
}

.sync.waiting {
  color: var(--vp-c-warning-1);
}

/* Tighter than the kit's tabs, so all three fit on a phone with their icons. */
.tabs :deep(.ui-tabs__tab) {
  gap: 5px;
  padding-inline: 10px;
}

.sync-note {
  margin: 0 0 1rem;
  color: var(--vp-c-text-2);
}
</style>
