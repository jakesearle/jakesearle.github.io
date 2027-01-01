/** Tichu scoring and player stats. No Firebase in here, so it's easy to test. */

export type TeamId = 'a' | 'b';
export type Call = 'tichu' | 'grand';

export interface Player {
  id: string;
  name: string;
  /** An emoji or any other single character, or empty to show their initial. */
  icon: string;
}

export interface Round {
  /** Player who went out first. */
  first: string;
  /** Their partner went out second: a flat 200, and no card points are counted. */
  double: boolean;
  /** Team A's card points. Team B always gets the rest of the 100. */
  cardsA: number;
  /** Who called what, by player id. Players who didn't call are left out. */
  calls: Record<string, Call>;
}

export interface Game {
  id: string;
  teamA: string[];
  teamB: string[];
  target: number;
  rounds: Round[];
  createdAt: number;
}

/** Matches the limit in firestore.rules. The longest standard emoji is 15. */
const MAX_ICON_LENGTH = 16;

/**
 * The last character typed, so a new icon replaces the old one. Counts what people see as one
 * character: flags and emoji with skin tones are several joined together.
 */
export function toIcon(text: string): string {
  const last = [...new Intl.Segmenter().segment(text.trim())].at(-1)?.segment ?? '';
  return last.length <= MAX_ICON_LENGTH ? last : '';
}

export type Score = Record<TeamId, number>;

export const CALL_VALUE: Record<Call, number> = { tichu: 100, grand: 200 };
export const DOUBLE_VICTORY = 200;
/** One team can take every point card plus the Dragon, or nothing but the Phoenix. */
export const MIN_CARDS = -25;
export const MAX_CARDS = 125;

type Teams = Pick<Game, 'teamA' | 'teamB'>;

export function teamOf(game: Teams, playerId: string): TeamId {
  return game.teamA.includes(playerId) ? 'a' : 'b';
}

export function scoreRound(game: Teams, round: Round): Score {
  const score: Score = round.double ? { a: 0, b: 0 } : { a: round.cardsA, b: 100 - round.cardsA };
  if (round.double) score[teamOf(game, round.first)] = DOUBLE_VICTORY;

  for (const [playerId, call] of Object.entries(round.calls)) {
    const made = playerId === round.first;
    score[teamOf(game, playerId)] += made ? CALL_VALUE[call] : -CALL_VALUE[call];
  }
  return score;
}

/** The running total after each round. */
export function runningTotals(game: Game): Score[] {
  const total: Score = { a: 0, b: 0 };
  return game.rounds.map((round) => {
    const score = scoreRound(game, round);
    total.a += score.a;
    total.b += score.b;
    return { ...total };
  });
}

export function totalScore(game: Game): Score {
  return runningTotals(game).at(-1) ?? { a: 0, b: 0 };
}

/** The winning team, or null while the game is on. A tie past the target plays on. */
export function winner(game: Game): TeamId | null {
  const { a, b } = totalScore(game);
  if (Math.max(a, b) < game.target || a === b) return null;
  return a > b ? 'a' : 'b';
}

/** The same partners against the same partners, whichever side or seat they're in. */
export function sameTeams(x: Teams, y: Teams): boolean {
  const key = (g: Teams) =>
    [g.teamA, g.teamB]
      .map((team) => [...team].sort().join())
      .sort()
      .join('|');
  return key(x) === key(y);
}

/** A game these teams haven't finished yet, if there is one. */
export function findUnfinished(games: readonly Game[], teams: Teams): Game | undefined {
  return games.find((g) => !winner(g) && sameTeams(g, teams));
}

export interface PlayerStats {
  /** Finished games only. */
  games: number;
  wins: number;
  rounds: number;
  firstOuts: number;
  tichuCalls: number;
  tichuMade: number;
  grandCalls: number;
  grandMade: number;
}

export function playerStats(games: readonly Game[], playerId: string): PlayerStats {
  const stats: PlayerStats = {
    games: 0,
    wins: 0,
    rounds: 0,
    firstOuts: 0,
    tichuCalls: 0,
    tichuMade: 0,
    grandCalls: 0,
    grandMade: 0,
  };
  for (const game of games) {
    if (!game.teamA.includes(playerId) && !game.teamB.includes(playerId)) continue;
    const won = winner(game);
    if (won) {
      stats.games++;
      if (won === teamOf(game, playerId)) stats.wins++;
    }
    for (const round of game.rounds) {
      const first = round.first === playerId;
      const call = round.calls[playerId];
      stats.rounds++;
      if (first) stats.firstOuts++;
      if (call === 'tichu') {
        stats.tichuCalls++;
        if (first) stats.tichuMade++;
      } else if (call === 'grand') {
        stats.grandCalls++;
        if (first) stats.grandMade++;
      }
    }
  }
  return stats;
}
