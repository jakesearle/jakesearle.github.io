<script setup lang="ts" generic="T extends string | number | boolean">
/**
 * A row of mutually exclusive options, for filters, sort orders and modes.
 *
 *   <UiSegmented v-model="filter" :options="[
 *     { value: 'all', label: 'All' },
 *     { value: 'have', label: 'Have' },
 *   ]" aria-label="Filter" />
 */
export interface SegmentedOption<V> {
  value: V;
  label: string;
  title?: string;
  disabled?: boolean;
}

withDefaults(
  defineProps<{
    options: readonly SegmentedOption<T>[];
    size?: 'sm' | 'md';
    /** Stretch to the container's width, options sharing it equally. */
    block?: boolean;
  }>(),
  { size: 'md' }
);

const model = defineModel<T>({ required: true });
</script>

<template>
  <div class="ui-seg" :class="[`ui-seg--${size}`, { 'ui-seg--block': block }]" role="group">
    <button
      v-for="opt in options"
      :key="String(opt.value)"
      type="button"
      class="ui-seg__opt"
      :class="{ 'is-active': model === opt.value }"
      :aria-pressed="model === opt.value"
      :title="opt.title"
      :disabled="opt.disabled"
      @click="model = opt.value"
    >
      {{ opt.label }}
    </button>
  </div>
</template>

<style scoped>
.ui-seg {
  display: inline-flex;
  gap: 2px;
  height: var(--ui-control-h);
  padding: 3px;
  background-color: var(--vp-c-default-soft);
  border-radius: var(--ui-radius);
}

.ui-seg--sm {
  height: var(--ui-control-h-sm);
  border-radius: var(--ui-radius-sm);
}

.ui-seg--block {
  display: flex;
  width: 100%;
}

.ui-seg--block .ui-seg__opt {
  flex: 1 1 0;
}

.ui-seg__opt {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 0.8rem;
  font-family: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  color: var(--vp-c-text-2);
  background: transparent;
  border: none;
  border-radius: calc(var(--ui-radius) - 3px);
  cursor: pointer;
  transition:
    background-color var(--ui-transition),
    color var(--ui-transition),
    box-shadow var(--ui-transition);
}

.ui-seg--sm .ui-seg__opt {
  padding: 0 0.6rem;
  font-size: 0.8125rem;
  border-radius: calc(var(--ui-radius-sm) - 2px);
}

.ui-seg__opt:hover:not(.is-active):not(:disabled) {
  color: var(--vp-c-text-1);
}

.ui-seg__opt:focus-visible {
  outline: none;
  box-shadow: var(--ui-focus-ring);
}

.ui-seg__opt.is-active {
  color: var(--vp-c-text-1);
  font-weight: 600;
  background-color: var(--ui-surface-raised);
  box-shadow: var(--ui-shadow-sm);
}

.ui-seg__opt:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
