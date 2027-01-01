import { describe, it, expect } from 'vitest';
import { roundTicks, scoreTicks } from './tichu-chart';

describe('scoreTicks', () => {
  it('covers the range in round steps', () => {
    expect(scoreTicks(0, 1000)).toEqual([0, 200, 400, 600, 800, 1000]);
    expect(scoreTicks(0, 500)).toEqual([0, 100, 200, 300, 400, 500]);
  });

  it('goes below zero when a team does', () => {
    expect(scoreTicks(-160, 1000)).toEqual([-250, 0, 250, 500, 750, 1000]);
    expect(scoreTicks(-900, 1155)).toEqual([-1000, -500, 0, 500, 1000, 1500]);
  });
});

describe('roundTicks', () => {
  it('labels every round in a short game and skips some in a long one', () => {
    expect(roundTicks(3)).toEqual([0, 1, 2, 3]);
    expect(roundTicks(20)).toEqual([0, 3, 6, 9, 12, 15, 18]);
  });
});
