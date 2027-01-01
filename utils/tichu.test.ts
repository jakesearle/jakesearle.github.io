import { describe, it, expect } from 'vitest';
import {
  findUnfinished,
  playerStats,
  scoreRound,
  toIcon,
  totalScore,
  winner,
  type Game,
  type Round,
} from './tichu';

const teams = { teamA: ['ann', 'abe'], teamB: ['bea', 'bob'] };
const round = (over: Partial<Round> = {}): Round => ({
  first: 'ann',
  double: false,
  cardsA: 50,
  calls: {},
  ...over,
});
const game = (rounds: Round[], target = 1000): Game => ({
  id: 'g',
  ...teams,
  target,
  rounds,
  createdAt: 0,
});

describe('scoreRound', () => {
  it('splits 100 card points between the teams', () => {
    expect(scoreRound(teams, round({ cardsA: 65 }))).toEqual({ a: 65, b: 35 });
    expect(scoreRound(teams, round({ cardsA: -25 }))).toEqual({ a: -25, b: 125 });
  });

  it('gives 200 and no card points for a double victory', () => {
    expect(scoreRound(teams, round({ double: true, cardsA: 70 }))).toEqual({ a: 200, b: 0 });
    expect(scoreRound(teams, round({ double: true, first: 'bob' }))).toEqual({ a: 0, b: 200 });
  });

  it('adds a made call and subtracts a failed one', () => {
    expect(scoreRound(teams, round({ calls: { ann: 'tichu' } }))).toEqual({ a: 150, b: 50 });
    expect(scoreRound(teams, round({ calls: { bea: 'grand' } }))).toEqual({ a: 50, b: -150 });
  });

  it("fails a call when the caller's partner goes out first", () => {
    expect(scoreRound(teams, round({ calls: { abe: 'tichu' } }))).toEqual({ a: -50, b: 50 });
  });

  it('scores several calls in one round', () => {
    const r = round({ double: true, calls: { ann: 'grand', abe: 'tichu', bob: 'tichu' } });
    expect(scoreRound(teams, r)).toEqual({ a: 300, b: -100 });
  });
});

describe('winner', () => {
  const doubleA = round({ double: true });
  const doubleB = round({ double: true, first: 'bea' });

  it('is undecided before the target', () => {
    expect(totalScore(game([]))).toEqual({ a: 0, b: 0 });
    expect(winner(game([doubleA]))).toBeNull();
  });

  it('is the team that reaches the target', () => {
    expect(winner(game([doubleA, doubleA], 400))).toBe('a');
  });

  it('is the higher team when both pass the target', () => {
    expect(winner(game([doubleA, doubleB, doubleB], 200))).toBe('b');
  });

  it('plays on when tied past the target', () => {
    expect(winner(game([doubleA, doubleB], 200))).toBeNull();
  });
});

describe('toIcon', () => {
  it('keeps joined emoji whole', () => {
    for (const icon of ['🐉', '👍🏽', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', '👩🏽‍❤️‍💋‍👨🏽', '🇯🇵', '龍', '★']) expect(toIcon(icon)).toBe(icon);
  });

  it('keeps only the newest character', () => {
    expect(toIcon('🐉🦊')).toBe('🦊');
    expect(toIcon('🐉 ')).toBe('🐉');
  });

  it('is empty when there is nothing usable', () => {
    expect(toIcon('  ')).toBe('');
    expect(toIcon('a' + '\u0301'.repeat(20))).toBe('');
  });
});

describe('findUnfinished', () => {
  const open = game([round()]);

  it('matches the same teams in any order', () => {
    for (const [teamA, teamB] of [
      [
        ['ann', 'abe'],
        ['bea', 'bob'],
      ],
      [
        ['abe', 'ann'],
        ['bea', 'bob'],
      ],
      [
        ['bea', 'bob'],
        ['ann', 'abe'],
      ],
      [
        ['bob', 'bea'],
        ['abe', 'ann'],
      ],
    ]) {
      expect(findUnfinished([open], { teamA, teamB })).toBe(open);
    }
  });

  it('ignores the same four players with different partners', () => {
    expect(
      findUnfinished([open], { teamA: ['ann', 'bea'], teamB: ['abe', 'bob'] })
    ).toBeUndefined();
  });

  it('ignores finished games', () => {
    expect(findUnfinished([game([round({ double: true })], 200)], teams)).toBeUndefined();
  });
});

describe('playerStats', () => {
  it('counts wins from finished games and calls from every round', () => {
    const finished = game(
      [
        round({ double: true, calls: { ann: 'tichu' } }),
        round({ first: 'bob', calls: { ann: 'grand' } }),
        round({ double: true, calls: { ann: 'tichu' } }),
      ],
      400
    );
    const running = game([round({ first: 'abe', calls: { ann: 'tichu' } })]);
    expect(playerStats([finished, running], 'ann')).toEqual({
      games: 1,
      wins: 1,
      rounds: 4,
      firstOuts: 2,
      tichuCalls: 3,
      tichuMade: 2,
      grandCalls: 1,
      grandMade: 0,
    });
    expect(playerStats([finished], 'bob').wins).toBe(0);
    expect(playerStats([finished], 'nobody').rounds).toBe(0);
  });
});
