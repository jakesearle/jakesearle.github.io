// Shape of rivals/palettes/palettes.json, written by scripts/rivals2-skins/scrape_palettes.py
// from each character's Cosmetics section on dragdown.wiki.

export interface Palette {
  name: string;
  unlock: string; // the wiki's unlock note, e.g. "Purchasable in the Coin Shop"
  image: string;
}

export interface Skin {
  name: string;
  rarity: string | null; // null for Default skins
  description: string;
  wiki: string;
  palettes: Palette[]; // the first is the skin's base palette
}

export interface Character {
  name: string;
  wiki: string;
  icon: string; // stock icon
  skins: Skin[];
}

export interface PaletteData {
  source: string;
  scraped: string;
  characters: Character[];
}

// A skin and its alt palettes sold separately in the Coin Shop. coinAlts is
// empty for skins that have none yet; they're tracked anyway so ownership
// ticked now carries over when the wiki adds some.
export interface TrackedSkin {
  key: string;
  character: string;
  skin: Skin;
  base: Palette;
  ownedByDefault: boolean;
  coinAlts: { key: string; palette: Palette }[];
}

export interface PaletteFilter {
  character: string | 'all';
  query: string;
  hideUnowned: boolean; // hide skins you haven't ticked
  hideBought: boolean;
  hideDefault: boolean; // hide the Default skins' palettes
  hideEmpty: boolean; // hide skins with no Coin Shop palettes yet
}

export type KeySet = Record<string, true>;

export const skinKey = (character: string, skin: string) => `${character}/${skin}`;
export const paletteKey = (character: string, skin: string, palette: string) =>
  `${character}/${skin}/${palette}`;

// The first palette comes with the skin itself, so "Coin Shop" there means the
// skin is sold in the Coin Shop. Only later palettes are separate unlocks.
export function isCoinShopAlt(palette: Palette, index: number): boolean {
  return index > 0 && /coin shop/i.test(palette.unlock);
}

export function isOwnedByDefault(skin: Skin): boolean {
  return /unlocked by default/i.test(skin.palettes[0]?.unlock ?? '');
}

export function trackedSkins(data: PaletteData): TrackedSkin[] {
  const out: TrackedSkin[] = [];
  for (const c of data.characters) {
    for (const s of c.skins) {
      const coinAlts = s.palettes
        .map((p, i) => ({ p, i }))
        .filter(({ p, i }) => isCoinShopAlt(p, i))
        .map(({ p }) => ({ key: paletteKey(c.name, s.name, p.name), palette: p }));
      out.push({
        key: skinKey(c.name, s.name),
        character: c.name,
        skin: s,
        base: s.palettes[0],
        ownedByDefault: isOwnedByDefault(s),
        coinAlts,
      });
    }
  }
  return out;
}

export const isOwned = (t: TrackedSkin, owned: KeySet) => t.ownedByDefault || !!owned[t.key];

// Coin Shop palettes for skins you own that you haven't bought yet.
export function lookout(
  skins: TrackedSkin[],
  owned: KeySet,
  bought: KeySet,
  { hideDefault = false } = {}
) {
  return skins
    .filter((t) => isOwned(t, owned) && !(hideDefault && t.ownedByDefault))
    .map((t) => ({ ...t, coinAlts: t.coinAlts.filter((a) => !bought[a.key]) }))
    .filter((t) => t.coinAlts.length);
}

export function filterSkins(
  skins: TrackedSkin[],
  f: PaletteFilter,
  owned: KeySet,
  bought: KeySet
): TrackedSkin[] {
  const q = f.query.trim().toLowerCase();
  return skins
    .filter((t) => f.character === 'all' || t.character === f.character)
    .filter((t) => !f.hideUnowned || isOwned(t, owned))
    .filter((t) => !f.hideDefault || !t.ownedByDefault)
    .filter((t) => !f.hideEmpty || t.coinAlts.length)
    .flatMap((t) => {
      const nameHit = !q || skinSearchText(t).includes(q);
      if (!t.coinAlts.length) return nameHit ? [t] : [];
      let alts = f.hideBought ? t.coinAlts.filter((a) => !bought[a.key]) : t.coinAlts;
      // A query naming a palette (e.g. "Midnight", spotted in the shop) narrows
      // to that palette; one matching the skin itself keeps them all.
      if (!nameHit) alts = alts.filter((a) => a.palette.name.toLowerCase().includes(q));
      return alts.length ? [{ ...t, coinAlts: alts }] : [];
    });
}

// What a search can match on a skin: its character and name, how it's
// unlocked ("Level 50", "Bucks Shop"), and "event pass" for every Event Pass
// skin, including those now sold in a shop.
export function skinSearchText(t: TrackedSkin): string {
  return [
    t.character,
    t.skin.name,
    shortUnlock(t.base.unlock),
    isEventSkin(t.skin) ? 'event pass' : '',
  ]
    .join(' ')
    .toLowerCase();
}

export function paletteKeys(skins: TrackedSkin[]): KeySet {
  const out: KeySet = {};
  for (const t of skins) for (const a of t.coinAlts) out[a.key] = true;
  return out;
}

// Palettes added since the visitor last cleared their "New" badges. With no
// record (a first visit) nothing is new; otherwise everything would be.
export function newPalettes(skins: TrackedSkin[], seen: KeySet | null): KeySet {
  if (!seen) return {};
  const out: KeySet = {};
  for (const key of Object.keys(paletteKeys(skins))) if (!seen[key]) out[key] = true;
  return out;
}

export function groupByCharacter<T extends { character: string }>(items: T[]) {
  const groups = new Map<string, T[]>();
  for (const it of items) {
    if (!groups.has(it.character)) groups.set(it.character, []);
    groups.get(it.character)!.push(it);
  }
  return [...groups].map(([character, items]) => ({ character, items }));
}

// The wiki's unlock note, trimmed to what a player needs: "Purchasable in the
// Bucks Shop" -> "Bucks Shop", "Unlocked at Character Level 50" -> "Level 50".
// Default skins need no note at all.
export function shortUnlock(unlock: string): string {
  if (/^unlocked by default$/i.test(unlock)) return '';
  const level = unlock.match(/^unlocked at character (level \d+)$/i);
  if (level) return level[1][0].toUpperCase() + level[1].slice(1);
  if (/^comes with plushie purchase$/i.test(unlock)) return 'Plushie';
  return unlock
    .replace(/^purchas(?:able|ed) (?:in|from) (?:the )?/i, '')
    .replace(/^(.*) exclusive$/i, '$1')
    .replace(/^./, (c) => c.toUpperCase());
}

// Skins that were Event Pass rewards. Some are now also sold in a shop, which
// the base palette's note shows instead, so the description is checked too.
export function isEventSkin(skin: Skin): boolean {
  return /event pass/i.test(skin.palettes[0]?.unlock ?? '') || /event pass/i.test(skin.description);
}

// Each character's Champion skin, sold in the Medals Shop.
export function isChampionSkin(skin: Skin): boolean {
  return skin.name === 'Champion' || /medals shop/i.test(skin.palettes[0]?.unlock ?? '');
}

// Ticks every skin matching `pick` as owned; returns the new set and how many
// it added.
export function markSkinsOwned(skins: TrackedSkin[], owned: KeySet, pick: (s: Skin) => boolean) {
  const next = { ...owned };
  let added = 0;
  for (const t of skins) {
    if (pick(t.skin) && !t.ownedByDefault && !next[t.key]) {
      next[t.key] = true;
      added++;
    }
  }
  return { owned: next, added };
}

export interface OwnedExport {
  exported: string;
  ownedSkins: string[];
  boughtPalettes: string[];
}

// What the visitor has ticked, as saved-progress keys ("Gouie/Abyss",
// "Gouie/Abyss/Midnight"). Default skins are left out: everyone has them.
export function exportOwned(owned: KeySet, bought: KeySet, today: string): OwnedExport {
  return {
    exported: today,
    ownedSkins: Object.keys(owned).sort(),
    boughtPalettes: Object.keys(bought).sort(),
  };
}

// The wiki doesn't record palette rarity, only skin rarity. The Coin Shop
// sorts palettes into Common and Rare/Epic slots, which presumably follow the
// skin's rarity, so the skin's rarity stands in for the palette's. Default
// skins have none and rank lowest.
const RARITY_RANK: Record<string, number> = { Common: 1, Rare: 2, Epic: 3 };
export const rarityRank = (skin: Skin) => RARITY_RANK[skin.rarity ?? ''] ?? 0;

// Stable sort by skin rarity; ties keep their existing (wiki) order.
export function sortByRarity<T extends { skin: Skin }>(items: T[], order: 'asc' | 'desc'): T[] {
  const sign = order === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => sign * (rarityRank(a.skin) - rarityRank(b.skin)));
}

// Reads a file written by exportOwned and merges it into what's already
// ticked; nothing ticked is ever unticked. Keys this data doesn't know (a skin
// the wiki renamed or removed) are dropped and counted. Throws on anything
// that isn't an export.
export function importOwned(text: string, skins: TrackedSkin[], owned: KeySet, bought: KeySet) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That file isn't JSON.");
  }
  const p = parsed as Partial<OwnedExport> | null;
  const list = (v: unknown) =>
    Array.isArray(v) && v.every((k) => typeof k === 'string') ? (v as string[]) : null;
  const skinList = list(p?.ownedSkins);
  const paletteList = list(p?.boughtPalettes);
  if (!skinList || !paletteList) throw new Error("That file isn't an export of owned skins.");

  const knownSkins = new Set(skins.filter((t) => !t.ownedByDefault).map((t) => t.key));
  const knownPalettes = paletteKeys(skins);
  const next = { owned: { ...owned }, bought: { ...bought }, added: 0, unknown: 0 };
  const add = (set: KeySet, key: string, known: boolean) => {
    if (!known) next.unknown++;
    else if (!set[key]) {
      set[key] = true;
      next.added++;
    }
  };
  for (const k of skinList) add(next.owned, k, knownSkins.has(k));
  for (const k of paletteList) add(next.bought, k, !!knownPalettes[k]);
  return next;
}
