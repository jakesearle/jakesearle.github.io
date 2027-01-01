/** Round values for the score chart's axis, wide enough to cover min, max and zero. */
export function scoreTicks(min: number, max: number): number[] {
  const low = Math.min(0, min);
  const high = Math.max(0, max);
  const fits = (step: number) => Math.ceil(high / step) - Math.floor(low / step) <= 5;
  const step = [50, 100, 200, 250, 500, 1000, 2000, 5000].find(fits) ?? 10000;
  const ticks = [];
  for (let t = Math.floor(low / step) * step; t < high + step; t += step) ticks.push(t);
  return ticks;
}

/** Which rounds to label, so they don't crowd. Always starts at round 0. */
export function roundTicks(rounds: number, most = 8): number[] {
  const step = Math.ceil(rounds / most) || 1;
  return Array.from({ length: Math.floor(rounds / step) + 1 }, (_, i) => i * step);
}
