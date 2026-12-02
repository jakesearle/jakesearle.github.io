import { describe, it, expect } from 'vitest';
import {
  filterSkins,
  groupByCharacter,
  exportOwned,
  importOwned,
  isCoinShopAlt,
  isEventSkin,
  isChampionSkin,
  markSkinsOwned,
  rarityRank,
  shortUnlock,
  sortByRarity,
  lookout,
  newPalettes,
  paletteKeys,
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
      icon: '',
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
      icon: '',
      skins: [skin('Lovers', pal('Neutral', 'Lovestruck Event Pass'), pal('Black', COIN))],
    },
  ],
};

const noFilter: PaletteFilter = {
  character: 'all',
  query: '',
  hideUnowned: false,
  hideBought: false,
  hideDefault: false,
  hideEmpty: true,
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

  it('keeps every skin, with only the Coin Shop alts as coinAlts', () => {
    expect(skins.map((t) => [t.key, t.coinAlts.length])).toEqual([
      ['Gouie/Default', 1],
      ['Gouie/Abyss', 1],
      ['Gouie/Mallard', 0],
      ['Slade/Lovers', 1],
    ]);
  });

  it('treats Default skins as owned', () => {
    expect(skins.map((t) => t.ownedByDefault)).toEqual([true, false, false, false]);
  });
});

describe('lookout', () => {
  const skins = trackedSkins(sample);

  it('lists unbought palettes for owned skins only', () => {
    const l = lookout(skins, { 'Gouie/Abyss': true }, { 'Gouie/Default/Black': true });
    expect(l.flatMap((t) => t.coinAlts.map((a) => a.key))).toEqual(['Gouie/Abyss/Midnight']);
  });

  it('can leave out the Default skins', () => {
    const keys = (hideDefault: boolean) =>
      lookout(skins, { 'Gouie/Abyss': true }, {}, { hideDefault }).map((t) => t.key);
    expect(keys(false)).toEqual(['Gouie/Default', 'Gouie/Abyss']);
    expect(keys(true)).toEqual(['Gouie/Abyss']);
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
    expect(keys({ hideUnowned: true })).toEqual(['Gouie/Default/Black']);
    expect(keys({ hideDefault: true })).toEqual(['Gouie/Abyss/Midnight', 'Slade/Lovers/Black']);
    expect(keys({ hideBought: true }, {}, { 'Gouie/Default/Black': true })).toEqual([
      'Gouie/Abyss/Midnight',
      'Slade/Lovers/Black',
    ]);
  });
});

describe('filterSkins with skins that have no Coin Shop palettes', () => {
  const skins = trackedSkins(sample);
  const keys = (f: Partial<PaletteFilter>) =>
    filterSkins(skins, { ...noFilter, ...f }, {}, {}).map((t) => t.key);

  it('hides them unless told not to', () => {
    expect(keys({})).not.toContain('Gouie/Mallard');
    expect(keys({ hideEmpty: false })).toContain('Gouie/Mallard');
  });

  it('matches them by name but not by palette search', () => {
    expect(keys({ hideEmpty: false, query: 'mallard' })).toEqual(['Gouie/Mallard']);
    expect(keys({ hideEmpty: false, query: 'midnight' })).toEqual(['Gouie/Abyss']);
  });

  it("doesn't drop them for having nothing to hide", () => {
    expect(keys({ hideEmpty: false, hideBought: true })).toContain('Gouie/Mallard');
  });
});

describe('newPalettes', () => {
  const skins = trackedSkins(sample);

  it('treats nothing as new on a first visit', () => {
    expect(newPalettes(skins, null)).toEqual({});
  });

  it('flags palettes missing from the seen record', () => {
    const seen = paletteKeys(skins);
    delete seen['Slade/Lovers/Black'];
    expect(newPalettes(skins, seen)).toEqual({ 'Slade/Lovers/Black': true });
  });
});

describe('shortUnlock', () => {
  it.each([
    ['Purchasable in the Bucks Shop', 'Bucks Shop'],
    ['Purchasable in the Coin Shop', 'Coin Shop'],
    ['Purchasable from Evo online store', 'Evo online store'],
    ['Purchased from Genesis X2 online store', 'Genesis X2 online store'],
    ['Unlocked at Character Level 50', 'Level 50'],
    ['Unlocked by Default', ''],
    ['Comes with plushie purchase', 'Plushie'],
    ['Tournament attendee exclusive', 'Tournament attendee'],
    ['Lovestruck Event Pass', 'Lovestruck Event Pass'],
    ['Giveaway', 'Giveaway'],
  ])('%s -> %s', (from, to) => {
    expect(shortUnlock(from)).toBe(to);
  });
});

describe('event skins', () => {
  const ev = (unlock: string, description = '') => ({
    ...skin('X', pal('Neutral', unlock)),
    description,
  });

  it('finds Event Pass skins by unlock note or description', () => {
    expect(isEventSkin(ev('Lovestruck Event Pass'))).toBe(true);
    expect(
      isEventSkin(
        ev('Purchasable in the Bucks Shop', 'Rare Tier skin available in the Lovers Event Pass.')
      )
    ).toBe(true);
    expect(isEventSkin(ev('Purchasable in the Bucks Shop'))).toBe(false);
  });

  it('ticks only Event Pass skins, counting the ones it added', () => {
    const skins = trackedSkins(sample);
    const { owned, added } = markSkinsOwned(skins, { 'Gouie/Abyss': true }, isEventSkin);
    expect(owned).toEqual({ 'Gouie/Abyss': true, 'Slade/Lovers': true });
    expect(added).toBe(1);
    expect(markSkinsOwned(skins, owned, isEventSkin).added).toBe(0);
  });

  // Known members rather than a total: the weekly scrape adds new ones.
  it('finds Event Pass skins in the scraped data, including ones now sold in a shop', () => {
    const keys = trackedSkins(data as PaletteData)
      .filter((t) => isEventSkin(t.skin))
      .map((t) => t.key);
    expect(keys).toEqual(
      expect.arrayContaining(['Kragg/Easter Egg', 'Loxodont/Lovers', 'Orcane/Root Beer Float'])
    );
  });
});

describe('Champion skins', () => {
  // At most one each: a newly added character may not have one yet.
  it('finds at most one per character in the scraped data, all named Champion', () => {
    const champs = trackedSkins(data as PaletteData).filter((t) => isChampionSkin(t.skin));
    expect(champs.length).toBeGreaterThan(0);
    expect(new Set(champs.map((t) => t.character)).size).toBe(champs.length);
    expect(champs.every((t) => t.skin.name === 'Champion')).toBe(true);
  });
});

describe('search by unlock', () => {
  const skins = trackedSkins(data as PaletteData);
  const found = (query: string) =>
    filterSkins(skins, { ...noFilter, query, hideEmpty: false }, {}, {}).map((t) => t.key);

  it('finds every Level 50 skin', () => {
    const level50 = skins.filter((t) => t.base.unlock === 'Unlocked at Character Level 50');
    expect(found('level 50').sort()).toEqual(level50.map((t) => t.key).sort());
  });

  it('finds every Event Pass skin with "event", including ones now sold in a shop', () => {
    const eventSkins = skins.filter((t) => isEventSkin(t.skin)).map((t) => t.key);
    expect(found('event').sort()).toEqual(eventSkins.sort());
    expect(eventSkins).toContain('Orcane/Root Beer Float');
  });

  it("keeps all of a matching skin's palettes", () => {
    const lovers = filterSkins(skins, { ...noFilter, query: 'lovestruck' }, {}, {});
    expect(lovers.every((t) => t.coinAlts.length > 0)).toBe(true);
  });
});

describe('exportOwned', () => {
  it('lists ticked skins and bought palettes, sorted', () => {
    expect(
      exportOwned(
        { 'Slade/Lovers': true, 'Gouie/Abyss': true },
        { 'Gouie/Abyss/Midnight': true },
        '2026-12-02'
      )
    ).toEqual({
      exported: '2026-12-02',
      ownedSkins: ['Gouie/Abyss', 'Slade/Lovers'],
      boughtPalettes: ['Gouie/Abyss/Midnight'],
    });
  });
});

describe('importOwned', () => {
  const skins = trackedSkins(sample);
  const file = (ownedSkins: string[], boughtPalettes: string[]) =>
    JSON.stringify({ exported: '2026-12-02', ownedSkins, boughtPalettes });

  it('merges an export into what is already ticked', () => {
    const r = importOwned(
      file(['Gouie/Abyss', 'Slade/Lovers'], ['Gouie/Abyss/Midnight']),
      skins,
      { 'Gouie/Abyss': true },
      {}
    );
    expect(r.owned).toEqual({ 'Gouie/Abyss': true, 'Slade/Lovers': true });
    expect(r.bought).toEqual({ 'Gouie/Abyss/Midnight': true });
    expect(r.added).toBe(2);
    expect(r.unknown).toBe(0);
  });

  it('round-trips exportOwned', () => {
    const owned = { 'Gouie/Abyss': true as const };
    const bought = { 'Slade/Lovers/Black': true as const };
    const r = importOwned(JSON.stringify(exportOwned(owned, bought, 'x')), skins, {}, {});
    expect([r.owned, r.bought]).toEqual([owned, bought]);
  });

  it('drops and counts keys it does not know, and Default skins', () => {
    const r = importOwned(
      file(['Gouie/Gone', 'Gouie/Default'], ['Gouie/Abyss/Nope']),
      skins,
      {},
      {}
    );
    expect(r.owned).toEqual({});
    expect(r.unknown).toBe(3);
  });

  it('rejects files that are not exports', () => {
    expect(() => importOwned('not json', skins, {}, {})).toThrow(/isn't JSON/);
    expect(() => importOwned('{"ownedSkins": 3}', skins, {}, {})).toThrow(/isn't an export/);
    expect(() => importOwned('null', skins, {}, {})).toThrow(/isn't an export/);
  });
});

describe('rarity sorting', () => {
  const r = (name: string, rarity: string | null) => ({ skin: { ...skin(name), rarity } });
  const items = [r('a', 'Rare'), r('b', null), r('c', 'Epic'), r('d', 'Common'), r('e', 'Rare')];
  const names = (xs: typeof items) => xs.map((x) => x.skin.name).join('');

  it('ranks Default (no rarity) below Common, Rare and Epic', () => {
    expect(items.map((x) => rarityRank(x.skin))).toEqual([2, 0, 3, 1, 2]);
  });

  it('sorts both ways, keeping ties in their original order', () => {
    expect(names(sortByRarity(items, 'asc'))).toBe('bdaec');
    expect(names(sortByRarity(items, 'desc'))).toBe('caedb');
  });
});

describe('groupByCharacter', () => {
  it('groups in order of first appearance', () => {
    const g = groupByCharacter(trackedSkins(sample));
    expect(g.map((x) => [x.character, x.items.length])).toEqual([
      ['Gouie', 3],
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

  it('has a stock icon for every character', () => {
    for (const c of (data as PaletteData).characters) expect(c.icon, c.name).toMatch(/^https:/);
  });

  it('keeps skins the wiki nests inside an earlier skin by mistake', () => {
    // An unclosed <div> on Loxodont's page puts Gardener through Plushie
    // inside Primal (Mammoth)'s section.
    const lox = skins.filter((t) => t.character === 'Loxodont').map((t) => t.skin.name);
    expect(lox).toEqual(
      expect.arrayContaining(['Primal (Mammoth)', 'Lovers', 'Hockey', 'Plushie'])
    );
  });

  it("uses the in-game name where the wiki's differs", () => {
    const ranno = skins.filter((t) => t.character === 'Ranno').map((t) => t.skin.name);
    expect(ranno).toContain('Pond Frog');
    expect(ranno).not.toContain('Solid');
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
