<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import data from '../../rivals/palettes/palettes.json';
import {
  filterSkins,
  groupByCharacter,
  isOwned,
  lookout,
  trackedSkins,
  type KeySet,
  type PaletteData,
  type PaletteFilter,
} from '../../utils/rivals-palettes';

const palettes = data as PaletteData;
const skins = trackedSkins(palettes);
const characters = [...new Set(skins.map((t) => t.character))];
const altCount = skins.reduce((n, t) => n + t.coinAlts.length, 0);

const STORAGE_OWNED = 'rivals-palettes-owned';
const STORAGE_BOUGHT = 'rivals-palettes-bought';
const STORAGE_FILTER = 'rivals-palettes-filter';

const filter = reactive<PaletteFilter>({
  character: 'all',
  query: '',
  ownedOnly: false,
  hideBought: false,
});
const owned = ref<KeySet>({});
const bought = ref<KeySet>({});

// localStorage doesn't exist during SSR, so hydrate on the client.
onMounted(() => {
  try {
    owned.value = JSON.parse(localStorage.getItem(STORAGE_OWNED) || '{}');
    bought.value = JSON.parse(localStorage.getItem(STORAGE_BOUGHT) || '{}');
    const f = JSON.parse(localStorage.getItem(STORAGE_FILTER) || '{}');
    if (f.character === 'all' || characters.includes(f.character)) filter.character = f.character;
    for (const k of ['ownedOnly', 'hideBought'] as const) {
      if (typeof f[k] === 'boolean') filter[k] = f[k];
    }
  } catch {
    // corrupt or blocked storage — keep defaults
  }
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

function toggle(set: typeof owned, storageKey: string, key: string) {
  const next = { ...set.value };
  if (next[key]) delete next[key];
  else next[key] = true;
  set.value = next;
  save(storageKey, next);
}
const toggleOwned = (key: string) => toggle(owned, STORAGE_OWNED, key);
const toggleBought = (key: string) => toggle(bought, STORAGE_BOUGHT, key);

const watchFor = computed(() => groupByCharacter(lookout(skins, owned.value, bought.value)));
const watchCount = computed(() =>
  watchFor.value.reduce((n, g) => n + g.items.reduce((m, t) => m + t.coinAlts.length, 0), 0)
);
const visible = computed(() =>
  groupByCharacter(filterSkins(skins, filter, owned.value, bought.value))
);

// Sentences are built as strings: Prettier's whitespace-insensitive HTML
// formatting would otherwise drop the spaces between template fragments.
const summary =
  `${altCount} alt palettes across ${skins.length} skins can be bought on their own in the ` +
  `rotating Coin Shop. Tick the skins you own and the palettes you've bought; ` +
  `what's left is your lookout list.`;
const lookoutTitle = computed(() =>
  watchCount.value
    ? `On the lookout for ${watchCount.value} palette${watchCount.value === 1 ? '' : 's'}`
    : 'Nothing left to look out for'
);
const scrapedNote = `Palette data from each character's page on dragdown.wiki, scraped ${palettes.scraped}.`;
</script>

<template>
  <div class="tracker">
    <p class="summary">{{ summary }}</p>

    <details class="lookout" open>
      <summary>
        <h2 id="lookout-title">{{ lookoutTitle }}</h2>
      </summary>
      <p class="muted">Every character's Default skin counts as owned. Tick ✓ when you buy one.</p>
      <div v-for="g in watchFor" :key="g.character" class="lookout-group">
        <span class="lookout-char">{{ g.character }}</span>
        <ul class="chips">
          <template v-for="t in g.items" :key="t.key">
            <li v-for="a in t.coinAlts" :key="a.key">
              <img :src="a.palette.image" alt="" loading="lazy" />
              <span>
                <span class="chip-skin">{{ t.skin.name }}</span>
                {{ a.palette.name }}
              </span>
              <button
                type="button"
                class="chip-done"
                :aria-label="`Mark ${t.character} ${t.skin.name} ${a.palette.name} as bought`"
                title="Bought it"
                @click="toggleBought(a.key)"
              >
                ✓
              </button>
            </li>
          </template>
        </ul>
      </div>
    </details>

    <div class="controls">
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
          {{ c }}
        </button>
      </div>
      <div class="row">
        <input
          v-model="filter.query"
          type="search"
          placeholder="Spotted one in the shop? Search a palette, skin or character…"
          aria-label="Search palettes, skins or characters"
        />
        <label>
          <input v-model="filter.ownedOnly" type="checkbox" />
          Only skins I own
        </label>
        <label>
          <input v-model="filter.hideBought" type="checkbox" />
          Hide bought palettes
        </label>
      </div>
    </div>

    <p v-if="!visible.length" class="muted">Nothing matches.</p>

    <section v-for="g in visible" :key="g.character" class="char">
      <h3>{{ g.character }}</h3>
      <article v-for="t in g.items" :key="t.key" class="skin" :class="{ owned: isOwned(t, owned) }">
        <label class="skin-head" :title="t.ownedByDefault ? 'Everyone has this skin' : undefined">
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
            <span class="skin-unlock">{{ t.base.unlock }}</span>
          </span>
        </label>
        <a class="wiki" :href="t.skin.wiki" target="_blank" rel="noopener">wiki</a>

        <ul class="alts">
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
              <span class="alt-state">{{ bought[a.key] ? 'Bought ✓' : 'Not yet' }}</span>
            </button>
          </li>
        </ul>
      </article>
    </section>

    <p class="muted credit">
      {{ scrapedNote }}
      <a :href="palettes.source" target="_blank" rel="noopener">dragdown.wiki/wiki/RoA2</a>
    </p>
  </div>
</template>

<style scoped>
.summary {
  color: var(--vp-c-text-2);
}

.muted {
  color: var(--vp-c-text-2);
}

/* ── Lookout list ─────────────────────────────────────────── */
.lookout {
  border: 1px solid var(--vp-c-brand-2);
  background: var(--vp-c-brand-soft);
  border-radius: 10px;
  padding: 12px 14px;
  margin: 16px 0;
}

.lookout summary {
  margin: 0;
  cursor: pointer;
}

.lookout h2 {
  display: inline;
  margin: 0 0 6px;
  padding: 0;
  border: 0;
  font-size: 17px;
  line-height: 1.4;
}

.lookout p {
  margin: 4px 0 0;
  font-size: 14px;
}

.lookout-group {
  display: flex;
  gap: 4px 10px;
  align-items: baseline;
  flex-wrap: wrap;
  margin-top: 8px;
}

.lookout-char {
  flex: 0 0 90px;
  font-weight: 600;
  font-size: 14px;
}

ul.chips {
  flex: 1 1 300px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  list-style: none;
  padding: 0;
  margin: 0;
}

ul.chips li {
  display: flex;
  gap: 6px;
  align-items: center;
  margin: 0;
  padding: 2px 4px 2px 2px;
  border-radius: 999px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  font-size: 13px;
  line-height: 1.2;
}

ul.chips img {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--vp-c-bg-soft);
}

.chip-skin {
  color: var(--vp-c-text-2);
}

.chip-done {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  font-size: 12px;
  color: var(--vp-c-text-2);
  border: 1px solid var(--vp-c-divider);
}

.chip-done:hover {
  color: var(--vp-c-white);
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
}

/* ── Controls ─────────────────────────────────────────────── */
.controls {
  position: sticky;
  top: var(--vp-nav-height, 64px);
  z-index: 5;
  background: var(--vp-c-bg);
  padding: 10px 0;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--vp-c-divider);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pills {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.pills button {
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 13px;
  white-space: nowrap;
  color: var(--vp-c-text-1);
}

/* Same contrast handling as the Bob's Burgers watchlist pills. */
.pills button[aria-pressed='true'] {
  background: var(--vp-c-brand-1);
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-white);
}

.dark .pills button[aria-pressed='true'] {
  background: var(--vp-c-brand-3);
  border-color: var(--vp-c-brand-3);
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

/* ── Skin cards ───────────────────────────────────────────── */
.char h3 {
  margin: 24px 0 8px;
}

.skin {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  border-radius: 10px;
  padding: 10px 12px;
  margin: 8px 0;
}

.skin.owned {
  border-color: var(--vp-c-brand-2);
}

.skin-head {
  display: flex;
  gap: 10px;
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
  width: 48px;
  height: 48px;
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
  gap: 6px;
  align-items: center;
  font-weight: 600;
}

.skin-unlock {
  font-size: 12px;
  color: var(--vp-c-text-2);
}

.wiki {
  font-size: 12px;
  color: var(--vp-c-text-2);
  align-self: start;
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

ul.alts {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  list-style: none;
  padding: 0;
  margin: 0;
}

ul.alts li {
  margin: 0;
}

.alt {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 92px;
  padding: 6px 4px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  font-size: 12px;
  line-height: 1.3;
  color: var(--vp-c-text-1);
}

.alt:hover {
  border-color: var(--vp-c-brand-1);
}

.alt img {
  width: 72px;
  height: 72px;
}

.alt-name {
  font-weight: 600;
  text-align: center;
}

.alt-state {
  color: var(--vp-c-text-3);
  font-size: 11px;
}

.alt.bought {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}

.alt.bought .alt-state {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}

.credit {
  margin-top: 24px;
  font-size: 12px;
}

.credit a {
  color: var(--vp-c-text-2);
}
</style>
