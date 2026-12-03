<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import data from '../../rivals/palettes/palettes.json';
import {
  exportOwned,
  importOwned,
  filterSkins,
  groupByCharacter,
  isOwned,
  lookout,
  isChampionSkin,
  isEventSkin,
  markSkinsOwned,
  newPalettes,
  paletteKeys,
  shortUnlock,
  sortByRarity,
  trackedSkins,
  type KeySet,
  type PaletteData,
  type PaletteFilter,
} from '../../utils/rivals-palettes';

const palettes = data as PaletteData;
const skins = trackedSkins(palettes);
const characters = [...new Set(skins.map((t) => t.character))];
const icons = Object.fromEntries(palettes.characters.map((c) => [c.name, c.icon]));
const allPaletteKeys = paletteKeys(skins);

const TABS = [
  { id: 'lookout', label: 'Look out for' },
  { id: 'skins', label: 'My skins' },
  { id: 'settings', label: 'Settings' },
] as const;
type Tab = (typeof TABS)[number]['id'];

const STORAGE_OWNED = 'rivals-palettes-owned';
const STORAGE_BOUGHT = 'rivals-palettes-bought';
const STORAGE_FILTER = 'rivals-palettes-filter';
const STORAGE_SEEN = 'rivals-palettes-seen';
const STORAGE_TAB = 'rivals-palettes-tab';

const tab = ref<Tab>('lookout');
const filter = reactive<PaletteFilter>({
  character: 'all',
  query: '',
  hideUnowned: false,
  hideBought: false,
  // Everyone has the Default skins, so their palettes would otherwise swamp
  // both lists before you've ticked anything.
  hideDefault: true,
  hideEmpty: true,
});
const owned = ref<KeySet>({});
const bought = ref<KeySet>({});
// Palettes the visitor has already seen; null until loaded on the client.
const seen = ref<KeySet | null>(null);

// localStorage doesn't exist during SSR, so hydrate on the client.
onMounted(() => {
  let savedTab: string | null = null;
  try {
    owned.value = JSON.parse(localStorage.getItem(STORAGE_OWNED) || '{}');
    bought.value = JSON.parse(localStorage.getItem(STORAGE_BOUGHT) || '{}');
    const f = JSON.parse(localStorage.getItem(STORAGE_FILTER) || '{}');
    if (f.character === 'all' || characters.includes(f.character)) filter.character = f.character;
    for (const k of ['hideUnowned', 'hideBought', 'hideDefault', 'hideEmpty'] as const) {
      if (typeof f[k] === 'boolean') filter[k] = f[k];
    }
    const s = localStorage.getItem(STORAGE_SEEN);
    seen.value = s ? JSON.parse(s) : null;
    savedTab = localStorage.getItem(STORAGE_TAB);
  } catch {
    // corrupt or blocked storage — keep defaults
  }
  // First visit: everything on the page now is the baseline, not "new".
  if (!seen.value) markAllSeen();
  // Until you've ticked something, the lookout list has nothing to show.
  if (TABS.some((t) => t.id === savedTab)) tab.value = savedTab as Tab;
  else if (!ownsAny.value) tab.value = 'skins';
});

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

watch(
  () => ({ ...filter, query: '' }),
  (f) => save(STORAGE_FILTER, f)
);
watch(tab, (t) => {
  try {
    localStorage.setItem(STORAGE_TAB, t);
  } catch {
    /* storage unavailable */
  }
});

function setOwned(next: KeySet) {
  owned.value = next;
  save(STORAGE_OWNED, next);
}
function setBought(next: KeySet) {
  bought.value = next;
  save(STORAGE_BOUGHT, next);
}
function toggle(set: typeof owned, storageKey: string, key: string) {
  const next = { ...set.value };
  if (next[key]) delete next[key];
  else next[key] = true;
  set.value = next;
  save(storageKey, next);
}
const toggleOwned = (key: string) => toggle(owned, STORAGE_OWNED, key);
const toggleBought = (key: string) => toggle(bought, STORAGE_BOUGHT, key);

function markAllSeen() {
  seen.value = { ...seen.value, ...allPaletteKeys };
  save(STORAGE_SEEN, seen.value);
}
const fresh = computed(() => newPalettes(skins, seen.value));
const anyFresh = computed(() => Object.keys(fresh.value).length > 0);

const ownsAny = computed(() => Object.keys(owned.value).length > 0);
const lookoutAll = computed(() =>
  lookout(skins, owned.value, bought.value, { hideDefault: filter.hideDefault })
);
// The lookout list, narrowed by the character pills and search box, one card
// per palette. Not sorted by rarity: the wiki only records the skin's, and a
// palette's price in the Coin Shop often doesn't follow it.
const lookoutCards = computed(() =>
  filterSkins(
    lookoutAll.value,
    { ...filter, hideUnowned: false, hideBought: false, hideEmpty: true },
    owned.value,
    bought.value
  ).flatMap((t) => t.coinAlts.map((a) => ({ key: a.key, t, a })))
);
// Each character's skins in one grid: those with Coin Shop palettes first,
// then (when shown) those with none yet, rarest first within each.
const skinsVisible = computed(() =>
  groupByCharacter(filterSkins(skins, filter, owned.value, bought.value)).map((g) => ({
    character: g.character,
    items: [
      ...sortByRarity(
        g.items.filter((t) => t.coinAlts.length),
        'desc'
      ),
      ...sortByRarity(
        g.items.filter((t) => !t.coinAlts.length),
        'desc'
      ),
    ],
  }))
);

// ── Settings actions ──────────────────────────────────────────
// Bulk "mark as owned" shortcuts and import. The last one used can be undone.
const MACROS = [
  {
    id: 'event',
    label: 'Mark all Event Pass skins as owned',
    hint: "For players who've finished every Event Pass.",
    noun: 'Event Pass skin',
    pick: isEventSkin,
  },
  {
    id: 'champion',
    label: 'Mark all Champion skins as owned',
    hint: "Each character's Medals Shop skin.",
    noun: 'Champion skin',
    pick: isChampionSkin,
  },
];
const macroStatus = ref<{ id: string; text: string } | null>(null);
const beforeMacro = ref<{ id: string; owned: KeySet; bought: KeySet } | null>(null);
function runMacro(m: (typeof MACROS)[number]) {
  const { owned: next, added } = markSkinsOwned(skins, owned.value, m.pick);
  if (!added) {
    macroStatus.value = { id: m.id, text: `Every ${m.noun} is already ticked.` };
    beforeMacro.value = null;
    return;
  }
  beforeMacro.value = { id: m.id, owned: owned.value, bought: bought.value };
  setOwned(next);
  macroStatus.value = { id: m.id, text: `Ticked ${added} ${m.noun}${added === 1 ? '' : 's'}.` };
}
function undoMacro() {
  if (!beforeMacro.value) return;
  setOwned(beforeMacro.value.owned);
  setBought(beforeMacro.value.bought);
  macroStatus.value = { id: beforeMacro.value.id, text: 'Undone.' };
  beforeMacro.value = null;
}

const importInput = ref<HTMLInputElement | null>(null);
async function importFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = ''; // so picking the same file again still fires change
  if (!file) return;
  beforeMacro.value = null;
  let r: ReturnType<typeof importOwned>;
  try {
    r = importOwned(await file.text(), skins, owned.value, bought.value);
  } catch (err) {
    macroStatus.value = { id: 'import', text: (err as Error).message };
    return;
  }
  const skipped =
    r.unknown === 1
      ? " 1 wasn't recognized, so it was skipped."
      : r.unknown
        ? ` ${r.unknown} weren't recognized, so they were skipped.`
        : '';
  if (!r.added) {
    macroStatus.value = {
      id: 'import',
      text: `Everything in that file is already ticked.${skipped}`,
    };
    return;
  }
  beforeMacro.value = { id: 'import', owned: owned.value, bought: bought.value };
  setOwned(r.owned);
  setBought(r.bought);
  macroStatus.value = { id: 'import', text: `Ticked ${r.added} more.${skipped}` };
}

function downloadOwned() {
  const today = new Date().toISOString().slice(0, 10);
  const json = JSON.stringify(exportOwned(owned.value, bought.value, today), null, 2);
  const url = URL.createObjectURL(new Blob([json + '\n'], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `rivals2-owned-skins-${today}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// The scraper only moves this date when skins or palettes change; it checks weekly.
const scrapedNote = `Palette data from each character's page on dragdown.wiki, last changed ${palettes.scraped}.`;
</script>

<template>
  <div class="tracker">
    <div class="controls">
      <div class="tabs" role="tablist" aria-label="Tracker sections">
        <button
          v-for="t in TABS"
          :id="`tab-${t.id}`"
          :key="t.id"
          type="button"
          role="tab"
          :aria-selected="tab === t.id"
          :aria-controls="`panel-${t.id}`"
          @click="tab = t.id"
        >
          {{ t.label }}
          <span v-if="t.id === 'lookout' && anyFresh" class="new-dot" title="New palettes" />
        </button>
      </div>

      <template v-if="tab !== 'settings'">
        <div class="pills" role="group" aria-label="Character">
          <button
            type="button"
            :aria-pressed="filter.character === 'all'"
            @click="filter.character = 'all'"
          >
            All
          </button>
          <button
            v-for="c in characters"
            :key="c"
            type="button"
            :aria-pressed="filter.character === c"
            @click="filter.character = c"
          >
            <img class="stock" :src="icons[c]" alt="" />
            {{ c }}
          </button>
        </div>
        <div class="row">
          <input
            v-model="filter.query"
            type="search"
            placeholder="Search a palette, skin, character or unlock (Level 50, event…)"
            aria-label="Search palettes, skins, characters or how they unlock"
          />
          <label>
            <input v-model="filter.hideDefault" type="checkbox" />
            Hide Default skin palettes
          </label>
          <template v-if="tab === 'skins'">
            <label>
              <input v-model="filter.hideUnowned" type="checkbox" />
              Hide unowned skins
            </label>
            <label>
              <input v-model="filter.hideBought" type="checkbox" />
              Hide bought palettes
            </label>
            <label>
              <input v-model="filter.hideEmpty" type="checkbox" />
              Hide skins with no Coin Shop palettes
            </label>
          </template>
        </div>
      </template>
    </div>

    <!-- ── Look out for ─────────────────────────────────────── -->
    <section
      v-if="tab === 'lookout'"
      id="panel-lookout"
      role="tabpanel"
      aria-labelledby="tab-lookout"
    >
      <p v-if="anyFresh" class="fresh-note">
        <span class="new-tag">New</span>
        Coin Shop palettes have been added since you last checked.
        <button type="button" class="link-button" @click="markAllSeen">Mark all as seen</button>
      </p>

      <div v-if="!lookoutAll.length" class="empty-state">
        <template v-if="ownsAny">
          <p>You've bought every Coin Shop palette for the skins you own.</p>
        </template>
        <template v-else>
          <p>Tick the skins you own, and their Coin Shop palettes show up here.</p>
          <button type="button" class="primary" @click="tab = 'skins'">Go to My skins</button>
        </template>
      </div>
      <p v-else-if="!lookoutCards.length" class="muted">Nothing matches.</p>

      <!-- One flat grid: per-character headings left most rows nearly empty. -->
      <div class="want-grid">
        <article v-for="{ key, t, a } in lookoutCards" :key="key" class="want">
          <span v-if="fresh[a.key]" class="new-tag want-new">New</span>
          <img
            class="stock want-char"
            :src="icons[t.character]"
            :alt="t.character"
            :title="t.character"
          />
          <img class="want-img" :src="a.palette.image" alt="" loading="lazy" />
          <!-- "Pink Leopard"; the stock icon already names the character. -->
          <span class="want-palette">{{
            t.skin.name === 'Default' ? a.palette.name : `${a.palette.name} ${t.skin.name}`
          }}</span>
          <span class="want-foot">
            <button
              type="button"
              class="want-done"
              :aria-label="`Mark ${t.character} ${t.skin.name} ${a.palette.name} as bought`"
              @click="toggleBought(a.key)"
            >
              Bought ✓
            </button>
          </span>
        </article>
      </div>
    </section>

    <!-- ── My skins ─────────────────────────────────────────── -->
    <section v-if="tab === 'skins'" id="panel-skins" role="tabpanel" aria-labelledby="tab-skins">
      <p v-if="!filter.hideEmpty" class="muted note">
        Tick skins with no Coin Shop palettes too, so any added later go straight onto your list.
      </p>
      <p v-if="!skinsVisible.length" class="muted">Nothing matches.</p>

      <section v-for="g in skinsVisible" :key="g.character" class="char">
        <h3>
          <img class="stock" :src="icons[g.character]" alt="" />
          {{ g.character }}
        </h3>
        <div class="char-grid">
          <article
            v-for="t in g.items"
            :key="t.key"
            class="skin"
            :class="{ owned: isOwned(t, owned), many: t.coinAlts.length > 2 }"
          >
            <label
              class="skin-head"
              :title="t.ownedByDefault ? 'Everyone has this skin' : undefined"
            >
              <input
                type="checkbox"
                :checked="isOwned(t, owned)"
                :disabled="t.ownedByDefault"
                :aria-label="`I own ${t.character}'s ${t.skin.name} skin`"
                @change="toggleOwned(t.key)"
              />
              <img class="base" :src="t.base.image" alt="" loading="lazy" />
              <span class="skin-text">
                <span class="skin-name">
                  {{ t.skin.name }}
                  <span v-if="t.skin.rarity" class="tag" :class="t.skin.rarity.toLowerCase()">
                    {{ t.skin.rarity }}
                  </span>
                </span>
                <span class="skin-unlock">
                  {{ shortUnlock(t.base.unlock) }}
                  <a class="wiki" :href="t.skin.wiki" target="_blank" rel="noopener">wiki ↗</a>
                </span>
              </span>
            </label>

            <ul v-if="t.coinAlts.length" class="alts">
              <li v-for="a in t.coinAlts" :key="a.key">
                <button
                  type="button"
                  class="alt"
                  :class="{ bought: bought[a.key] }"
                  :aria-pressed="!!bought[a.key]"
                  :aria-label="`Bought ${t.character} ${t.skin.name} ${a.palette.name}`"
                  @click="toggleBought(a.key)"
                >
                  <img :src="a.palette.image" alt="" loading="lazy" />
                  <span class="alt-name">{{ a.palette.name }}</span>
                  <span v-if="fresh[a.key]" class="new-tag alt-new">New</span>
                  <span v-if="bought[a.key]" class="alt-check" aria-hidden="true">✓</span>
                </button>
              </li>
            </ul>
          </article>
        </div>
      </section>
    </section>

    <!-- ── Settings ─────────────────────────────────────────── -->
    <section
      v-if="tab === 'settings'"
      id="panel-settings"
      role="tabpanel"
      aria-labelledby="tab-settings"
      class="settings"
    >
      <div v-for="m in MACROS" :key="m.id" class="setting">
        <button type="button" class="secondary" @click="runMacro(m)">{{ m.label }}</button>
        <p class="muted">{{ m.hint }}</p>
        <p v-if="macroStatus?.id === m.id" class="status" role="status">
          {{ macroStatus.text }}
          <button
            v-if="beforeMacro?.id === m.id"
            type="button"
            class="link-button"
            @click="undoMacro"
          >
            Undo
          </button>
        </p>
      </div>

      <div class="setting">
        <button type="button" class="secondary" @click="downloadOwned">Export owned skins</button>
        <p class="muted">
          Downloads the skins you've ticked and the palettes you've bought, as a JSON file.
        </p>
      </div>

      <div class="setting">
        <button type="button" class="secondary" @click="importInput?.click()">
          Import owned skins
        </button>
        <input
          ref="importInput"
          type="file"
          accept="application/json,.json"
          hidden
          @change="importFile"
        />
        <p class="muted">
          Loads a file from Export, adding to what you've already ticked. Nothing gets unticked.
        </p>
        <p v-if="macroStatus?.id === 'import'" class="status" role="status">
          {{ macroStatus.text }}
          <button
            v-if="beforeMacro?.id === 'import'"
            type="button"
            class="link-button"
            @click="undoMacro"
          >
            Undo
          </button>
        </p>
      </div>
    </section>

    <p class="muted credit">
      {{ scrapedNote }}
      <a :href="palettes.source" target="_blank" rel="noopener">dragdown.wiki/wiki/RoA2</a>
    </p>
  </div>
</template>

<style scoped>
.muted {
  color: var(--vp-c-text-2);
}

/* ── Controls: tabs, character pills, search ─────────────────── */
.controls {
  background: var(--vp-c-bg);
  padding: 4px 0 10px;
  margin: 16px 0 8px;
  border-bottom: 1px solid var(--vp-c-divider);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* With 19 wrapped pills the bar is too tall to pin on a phone. */
@media (min-width: 768px) {
  .controls {
    position: sticky;
    top: var(--vp-nav-height, 64px);
    z-index: 5;
  }
}

.tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.tabs button {
  position: relative;
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 8px 14px;
  margin-bottom: -1px;
  border-bottom: 2px solid transparent;
  font-size: 15px;
  font-weight: 600;
  color: var(--vp-c-text-2);
}

.tabs button:hover {
  color: var(--vp-c-text-1);
}

.tabs button[aria-selected='true'] {
  color: var(--vp-c-brand-1);
  border-bottom-color: var(--vp-c-brand-1);
}

.new-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--vp-c-brand-1);
}

.pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.pills button {
  display: flex;
  gap: 4px;
  align-items: center;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  padding: 2px 10px 2px 4px;
  font-size: 13px;
  white-space: nowrap;
  color: var(--vp-c-text-1);
}

.pills button:first-child {
  padding-left: 10px;
}

/* White text needs a dark enough pill: brand-1 is the darkest brand shade in
   light mode but the lightest in dark mode, where brand-3 is darker. */
.pills button[aria-pressed='true'] {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-white);
}

.dark .pills button[aria-pressed='true'] {
  background: var(--vp-c-brand-3);
  border-color: var(--vp-c-brand-3);
}

img.stock {
  width: 20px;
  height: 20px;
  object-fit: contain;
  flex: none;
}

.row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  align-items: center;
  font-size: 13px;
  color: var(--vp-c-text-2);
}

.row input[type='search'] {
  flex: 1 1 260px;
  min-width: 0;
  padding: 5px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  font-size: 14px;
}

.row label {
  display: flex;
  gap: 5px;
  align-items: center;
  cursor: pointer;
}

/* ── Shared ───────────────────────────────────────────────── */
.char h3 {
  display: flex;
  gap: 8px;
  align-items: center;
  margin: 24px 0 8px;
}

.char h3 img.stock {
  width: 26px;
  height: 26px;
}

.note {
  font-size: 13px;
}

.tag {
  display: inline-block;
  padding: 0 5px;
  border: 1px solid currentColor;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  line-height: 16px;
  text-transform: uppercase;
  color: var(--vp-c-text-2);
}

.tag.rare {
  color: #3b6fe0;
}

.tag.epic {
  color: #b44fc0;
}

.dark .tag.rare {
  color: #7fa6ff;
}

.dark .tag.epic {
  color: #e08fe7;
}

.link-button {
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}

button.primary,
button.secondary {
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
}

button.primary {
  color: var(--vp-c-white);
  background: var(--vp-c-brand-1);
}

.dark button.primary {
  background: var(--vp-c-brand-3);
}

button.secondary {
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
}

button.secondary:hover {
  border-color: var(--vp-c-brand-1);
}

/* ── Look out for ─────────────────────────────────────────── */
.fresh-note {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  align-items: center;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--vp-c-brand-soft);
  font-size: 14px;
}

.empty-state {
  margin: 24px 0;
  padding: 24px;
  border: 1px dashed var(--vp-c-divider);
  border-radius: 10px;
  text-align: center;
}

.empty-state p {
  margin: 0 0 12px;
}

.want-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
  gap: 8px;
}

.want {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 6px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
  text-align: center;
  line-height: 1.3;
}

.want-img {
  width: 96px;
  height: 96px;
}

.want-palette {
  font-weight: 600;
}

/* Pinned to the bottom so the buttons line up across a row of cards. */
.want-foot {
  margin-top: auto;
  padding-top: 8px;
}

.want-done {
  padding: 2px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}

.want-done:hover {
  color: var(--vp-c-white);
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

.want-new {
  position: absolute;
  top: 6px;
  left: 6px;
}

.want-char {
  position: absolute;
  top: 6px;
  right: 6px;
}

.want-grid {
  margin-top: 16px;
}

/* ── My skins ─────────────────────────────────────────────── */
/* As many ~340px columns as fit: one on a phone, two or three on a desktop. */
.char-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
  gap: 8px;
}

/* Header and palette tiles share a row; skins with many palettes (Default)
   wrap their tiles underneath instead. */
.skin {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  border-radius: 10px;
  padding: 8px 10px;
}

.skin.owned {
  border-color: var(--vp-c-brand-2);
}

/* One or two tiles always sit beside the header, whose text wraps to make
   room; tiles dropping under it left a hole beside them. */
.skin:not(.many) {
  flex-wrap: nowrap;
}

.skin:not(.many) ul.alts {
  flex: none;
}

/* Skins with three or more palettes (mostly Default) get a whole row, so
   their tiles stay on one line on a desktop instead of making a tall card
   that stretches its neighbors. Where they still wrap (phones), they line
   up under the skin rather than hanging off the right edge. */
.skin.many {
  grid-column: 1 / -1;
}

.skin.many ul.alts {
  padding-left: 24px;
}

.skin-head {
  flex: 1 1 170px;
  display: flex;
  gap: 8px;
  align-items: center;
  cursor: pointer;
  min-width: 0;
}

.skin-head input {
  accent-color: var(--vp-c-brand-1);
  width: 16px;
  height: 16px;
  flex: none;
}

.skin-head input:disabled {
  cursor: default;
}

img.base {
  width: 44px;
  height: 44px;
  border-radius: 6px;
  background: var(--vp-c-bg);
  flex: none;
}

.skin:not(.owned) img.base {
  opacity: 0.55;
}

.skin-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.skin-name {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 6px;
  align-items: center;
  font-weight: 600;
  line-height: 1.3;
}

.skin-unlock {
  font-size: 12px;
  line-height: 1.35;
  color: var(--vp-c-text-2);
}

.wiki {
  white-space: nowrap;
  color: var(--vp-c-text-3);
}

.skin-unlock .wiki {
  margin-left: 4px;
}

ul.alts {
  flex: 0 1 auto;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  list-style: none;
  padding: 0;
  margin: 0;
}

ul.alts li {
  margin: 0;
}

.alt {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 72px;
  padding: 4px 2px 3px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  font-size: 11px;
  line-height: 1.25;
  color: var(--vp-c-text-1);
}

.alt:hover {
  border-color: var(--vp-c-brand-1);
}

.alt img {
  width: 56px;
  height: 56px;
}

.alt-name {
  font-weight: 600;
  text-align: center;
}

.alt.bought {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.alt.bought img {
  opacity: 0.6;
}

.alt-check {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  font-size: 11px;
  line-height: 18px;
  font-weight: 700;
  color: var(--vp-c-white);
  background: var(--vp-c-brand-1);
}

.alt-new {
  position: absolute;
  top: 3px;
  left: 3px;
}

@media (max-width: 480px) {
  img.base {
    width: 36px;
    height: 36px;
  }

  .alt {
    width: 62px;
  }

  .alt img {
    width: 48px;
    height: 48px;
  }

  .want-img {
    width: 80px;
    height: 80px;
  }
}

/* ── Settings ─────────────────────────────────────────────── */
.settings {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-width: 560px;
}

.setting {
  padding: 14px 0;
  border-bottom: 1px solid var(--vp-c-divider);
}

.setting p {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.5;
}

.setting .status {
  display: flex;
  gap: 8px;
  align-items: center;
  color: var(--vp-c-text-1);
}

/* ── "New" badges ─────────────────────────────────────────── */
.new-tag {
  display: inline-block;
  padding: 0 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  line-height: 16px;
  text-transform: uppercase;
  color: var(--vp-c-white);
  background: var(--vp-c-brand-1);
}

.dark .new-tag {
  background: var(--vp-c-brand-3);
}

.credit {
  margin-top: 32px;
  font-size: 12px;
}

.credit a {
  color: var(--vp-c-text-2);
}
</style>
