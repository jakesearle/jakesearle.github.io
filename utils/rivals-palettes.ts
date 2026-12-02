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
  skins: Skin[];
}

export interface PaletteData {
  source: string;
  scraped: string;
  characters: Character[];
}

// A skin that has at least one alt palette sold separately in the Coin Shop.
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
  ownedOnly: boolean;
  hideBought: boolean;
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
      if (!coinAlts.length) continue;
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
export function lookout(skins: TrackedSkin[], owned: KeySet, bought: KeySet) {
  return skins
    .filter((t) => isOwned(t, owned))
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
    .filter((t) => !f.ownedOnly || isOwned(t, owned))
    .map((t) => {
      let alts = f.hideBought ? t.coinAlts.filter((a) => !bought[a.key]) : t.coinAlts;
      // A query naming a palette (e.g. "Midnight", spotted in the shop) narrows
      // to that palette; one naming the character or skin keeps them all.
      if (q && !`${t.character} ${t.skin.name}`.toLowerCase().includes(q)) {
        alts = alts.filter((a) => a.palette.name.toLowerCase().includes(q));
      }
      return { ...t, coinAlts: alts };
    })
    .filter((t) => t.coinAlts.length);
}

export function groupByCharacter<T extends { character: string }>(items: T[]) {
  const groups = new Map<string, T[]>();
  for (const it of items) {
    if (!groups.has(it.character)) groups.set(it.character, []);
    groups.get(it.character)!.push(it);
  }
  return [...groups].map(([character, items]) => ({ character, items }));
}
