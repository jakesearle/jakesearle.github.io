<script setup lang="ts">
/**
 * A section that opens and closes, built on <details>.
 *
 *   <UiDisclosure summary="Puzzle" open>…</UiDisclosure>               a bordered card
 *   <UiDisclosure summary="Past events (3)" variant="plain">…</UiDisclosure>   a quiet text toggle
 *
 * `open` sets the starting state and is re-applied whenever it changes, so
 * `:open="!hasResult"` collapses the section once there's a result. Use the
 * `summary` slot when the label needs markup.
 */
withDefaults(defineProps<{ summary?: string; open?: boolean; variant?: 'card' | 'plain' }>(), {
  summary: undefined,
  open: false,
  variant: 'card',
});
</script>

<template>
  <details class="ui-disc" :class="`ui-disc--${variant}`" :open="open">
    <summary class="ui-disc__summary">
      <svg
        class="ui-disc__chevron"
        viewBox="0 0 24 24"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m9 6 6 6-6 6" />
      </svg>
      <span class="ui-disc__label">
        <slot name="summary">{{ summary }}</slot>
      </span>
    </summary>
    <div class="ui-disc__body">
      <slot />
    </div>
  </details>
</template>

<style scoped>
.ui-disc__summary {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
  list-style: none;
  user-select: none;
}

.ui-disc__summary::-webkit-details-marker {
  display: none;
}

.ui-disc__summary:focus-visible {
  outline: none;
  box-shadow: var(--ui-focus-ring);
}

.ui-disc__chevron {
  flex: none;
  color: var(--vp-c-text-3);
  transition: transform var(--ui-transition);
}

.ui-disc[open] > .ui-disc__summary .ui-disc__chevron {
  transform: rotate(90deg);
}

/* Card */
.ui-disc--card {
  background-color: var(--ui-surface-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--ui-radius-lg);
}

.ui-disc--card > .ui-disc__summary {
  padding: 0.7rem 1rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  border-radius: var(--ui-radius-lg);
}

.ui-disc--card[open] > .ui-disc__summary {
  border-bottom: 1px solid var(--vp-c-divider);
  border-radius: var(--ui-radius-lg) var(--ui-radius-lg) 0 0;
}

.ui-disc--card > .ui-disc__body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem;
}

/* Plain */
.ui-disc--plain > .ui-disc__summary {
  display: inline-flex;
  padding: 0.15rem 0;
  font-size: 0.8125rem;
  color: var(--vp-c-text-2);
  border-radius: var(--ui-radius-sm);
}

.ui-disc--plain > .ui-disc__summary:hover {
  color: var(--vp-c-text-1);
}

.ui-disc--plain[open] > .ui-disc__body {
  margin-top: 0.5rem;
}
</style>
