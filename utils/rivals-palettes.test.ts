import { describe, it, expect } from 'vitest';
import {
  filterSkins,
  groupByCharacter,
  isCoinShopAlt,
  lookout,
  trackedSkins,
  type PaletteData,
  type PaletteFilter,
  type Skin,
} from './rivals-palettes';
import data from '../rivals/palettes/palettes.json';

const pal = (name: string, unlock: string) => ({ name, unlock, image: '' });
const skin = (name: string, ...palettes: ReturnType<typeof pal>[]): Skin => ({
  name,
  rarity: 'Rare',
  description: '',
  wiki: '',
  palettes,
});

const COIN = 'Purchasable in the Coin Shop';
const sample: PaletteData = {
  source: '',
  scraped: '',
  characters: [
    {
      name: 'Gouie',
      wiki: '',
      skins: [
        skin('Default', pal('Neutral', 'Unlocked by Default'), pal('Black', COIN)),
        skin('Abyss', pal('Neutral', 'Unlocked at Character Level 100'), pal('Midnight', COIN)),
        // sold in the Coin Shop, but its other palettes come with it
        skin('Mallard', pal('Neutral', COIN), pal('Blue', 'Comes with purchase of this skin')),
      ],
    },
    {
      name: 'Slade',
      wiki: '',
      skins: [skin('Lovers', pal('Neutral', 'Lovestruck Event Pass'), pal('Black', COIN))],
    },
  ],
};

const noFilter: PaletteFilter = {
  character: 'all',
  query: '',
  ownedOnly: false,
  hideBought: false,
};

describe('isCoinShopAlt', () => {
  it('ignores the base palette, which comes with the skin', () => {
    expect(isCoinShopAlt(pal('Neutral', COIN), 0)).toBe(false);
    expect(isCoinShopAlt(pal('Midnight', COIN), 1)).toBe(true);
    expect(isCoinShopAlt(pal('Gold', 'Patreon - Golden Patron exclusive'), 1)).toBe(false);
  });
});

describe('trackedSkins', () => {
  const skins = trackedSkins(sample);

  it('keeps only skins with a Coin Shop alt palette', () => {
    expect(skins.map((t) => t.key)).toEqual(['Gouie/Default', 'Gouie/Abyss', 'Slade/Lovers']);
  });

  it('treats Default skins as owned', () => {
    expect(skins.map((t) => t.ownedByDefault)).toEqual([true, false, false]);
  });
});

describe('lookout', () => {
  const skins = trackedSkins(sample);

  it('lists unbought palettes for owned skins only', () => {
    const l = lookout(skins, { 'Gouie/Abyss': true }, { 'Gouie/Default/Black': true });
    expect(l.flatMap((t) => t.coinAlts.map((a) => a.key))).toEqual(['Gouie/Abyss/Midnight']);
  });
});

describe('filterSkins', () => {
  const skins = trackedSkins(sample);
  const keys = (f: Partial<PaletteFilter>, owned = {}, bought = {}) =>
    filterSkins(skins, { ...noFilter, ...f }, owned, bought).flatMap((t) =>
      t.coinAlts.map((a) => a.key)
    );

  it('narrows a palette-name search to that palette', () => {
    expect(keys({ query: 'black' })).toEqual(['Gouie/Default/Black', 'Slade/Lovers/Black']);
  });

  it('keeps every palette when the search names the skin or character', () => {
    expect(keys({ query: 'gouie' })).toEqual(['Gouie/Default/Black', 'Gouie/Abyss/Midnight']);
  });

  it('filters by character, ownership and bought palettes', () => {
    expect(keys({ character: 'Slade' })).toEqual(['Slade/Lovers/Black']);
    expect(keys({ ownedOnly: true })).toEqual(['Gouie/Default/Black']);
    expect(keys({ hideBought: true }, {}, { 'Gouie/Default/Black': true })).toEqual([
      'Gouie/Abyss/Midnight',
      'Slade/Lovers/Black',
    ]);
  });
});

describe('groupByCharacter', () => {
  it('groups in order of first appearance', () => {
    const g = groupByCharacter(trackedSkins(sample));
    expect(g.map((x) => [x.character, x.items.length])).toEqual([
      ['Gouie', 2],
      ['Slade', 1],
    ]);
  });
});

describe('scraped data', () => {
  const skins = trackedSkins(data as PaletteData);

  it('has unique skin and palette keys (they key saved progress)', () => {
    const skinKeys = skins.map((t) => t.key);
    const palKeys = skins.flatMap((t) => t.coinAlts.map((a) => a.key));
    expect(new Set(skinKeys).size).toBe(skinKeys.length);
    expect(new Set(palKeys).size).toBe(palKeys.length);
  });

  it('gives every character a Default skin owned by default', () => {
    for (const c of (data as PaletteData).characters) {
      expect(
        skins.some((t) => t.character === c.name && t.ownedByDefault),
        c.name
      ).toBe(true);
    }
  });
});
