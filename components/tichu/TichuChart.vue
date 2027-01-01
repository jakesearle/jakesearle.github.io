<script setup lang="ts">
/**
 * Both teams' running score after each round. Touch or hover to read a round;
 * the round list on the same page has every number.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { Score, TeamId } from '../../utils/tichu';
import { roundTicks, scoreTicks } from '../../utils/tichu-chart';

const props = defineProps<{ totals: Score[]; teams: Record<TeamId, string>; target: number }>();

const TEAMS = ['a', 'b'] as const;
const HEIGHT = 200;
const PAD = { top: 18, right: 10, bottom: 22, left: 40 };

// Drawn at its real width, so the text stays the same size on every screen.
const box = ref<HTMLElement | null>(null);
const width = ref(320);
let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => (width.value = entry.contentRect.width));
  observer.observe(box.value!);
});
onBeforeUnmount(() => observer?.disconnect());

/** Starts at 0 to 0, so index n is the score after round n. */
const points = computed<Score[]>(() => [{ a: 0, b: 0 }, ...props.totals]);
const rounds = computed(() => props.totals.length);
const yTicks = computed(() => {
  const all = points.value.flatMap((p) => [p.a, p.b]);
  return scoreTicks(Math.min(...all), Math.max(props.target, ...all));
});

const plotWidth = computed(() => width.value - PAD.left - PAD.right);
const x = (round: number) => PAD.left + (round / rounds.value) * plotWidth.value;
const y = (score: number) => {
  const low = yTicks.value[0];
  const high = yTicks.value.at(-1)!;
  return PAD.top + ((high - score) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom);
};
const line = (team: TeamId) => points.value.map((p, i) => `${x(i)},${y(p[team])}`).join(' ');

const active = ref<number | null>(null);
// A round can be deleted while it's the one being read.
const shown = computed(() => (active.value === null ? null : Math.min(active.value, rounds.value)));
function read(event: PointerEvent) {
  const left = (event.currentTarget as Element).getBoundingClientRect().left;
  const round = Math.round(((event.clientX - left - PAD.left) / plotWidth.value) * rounds.value);
  active.value = Math.min(rounds.value, Math.max(0, round));
}

const summary = computed(() => {
  const last = points.value.at(-1)!;
  return (
    `Score by round. After ${rounds.value} rounds, ` +
    `${props.teams.a} have ${last.a} and ${props.teams.b} have ${last.b}.`
  );
});
</script>

<template>
  <figure ref="box" class="chart">
    <figcaption>
      <strong>{{ shown === null ? 'Score by round' : `After round ${shown}` }}</strong>
      <span v-for="t in TEAMS" :key="t" class="key" :class="t">
        {{ teams[t] }}
        <b v-if="shown !== null">{{ points[shown][t] }}</b>
      </span>
    </figcaption>
    <svg
      :width="width"
      :height="HEIGHT"
      role="img"
      :aria-label="summary"
      @pointerdown="read"
      @pointermove="read"
      @pointerleave="active = null"
      @pointercancel="active = null"
    >
      <g v-for="t in yTicks" :key="t">
        <line class="grid" :x1="PAD.left" :x2="width - PAD.right" :y1="y(t)" :y2="y(t)" />
        <text :x="PAD.left - 8" :y="y(t)" dy="0.35em" text-anchor="end">{{ t }}</text>
      </g>
      <text
        v-for="r in roundTicks(rounds)"
        :key="`r${r}`"
        :x="x(r)"
        :y="HEIGHT - 4"
        text-anchor="middle"
      >
        {{ r }}
      </text>

      <line class="goal" :x1="PAD.left" :x2="width - PAD.right" :y1="y(target)" :y2="y(target)" />
      <text :x="PAD.left + 4" :y="y(target) - 5">Goal {{ target }}</text>

      <line
        v-if="shown !== null"
        class="cursor"
        :x1="x(shown)"
        :x2="x(shown)"
        :y1="PAD.top"
        :y2="HEIGHT - PAD.bottom"
      />
      <g v-for="t in TEAMS" :key="t" :class="t">
        <polyline :points="line(t)" />
        <circle :cx="x(shown ?? rounds)" :cy="y(points[shown ?? rounds][t])" r="5" />
      </g>
    </svg>
  </figure>
</template>

<style scoped>
/* Blue and orange, checked for color blindness and contrast on both backgrounds. */
.chart {
  --team-a: #2a78d6;
  --team-b: #eb6834;

  margin: 1.25rem 0 0;
}

:global(.dark .chart) {
  --team-a: #3987e5;
  --team-b: #d95926;
}

.a {
  --team: var(--team-a);
}

.b {
  --team: var(--team-b);
}

figcaption {
  display: flex;
  flex-wrap: wrap;
  gap: 0.1rem 1rem;
  margin-bottom: 0.25rem;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}

figcaption strong {
  width: 100%;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.key::before {
  content: '';
  display: inline-block;
  width: 14px;
  height: 3px;
  margin-right: 0.35rem;
  vertical-align: middle;
  background-color: var(--team);
  border-radius: 2px;
}

.key b {
  color: var(--vp-c-text-1);
  font-variant-numeric: tabular-nums;
}

svg {
  display: block;
  /* Sideways drags read the chart; up and down still scrolls the page. */
  touch-action: pan-y;
}

text {
  font-size: 11px;
  fill: var(--vp-c-text-2);
  font-variant-numeric: tabular-nums;
  user-select: none;
}

.grid {
  stroke: var(--vp-c-divider);
}

.goal {
  stroke: var(--vp-c-text-2);
  stroke-width: 1.5;
  stroke-dasharray: 6 4;
}

.cursor {
  stroke: var(--vp-c-text-3);
}

polyline {
  fill: none;
  stroke: var(--team);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

circle {
  fill: var(--team);
  stroke: var(--vp-c-bg);
  stroke-width: 2;
}
</style>
