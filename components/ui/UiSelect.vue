<script setup lang="ts">
/**
 * A native <select> in the kit's style. Put <option>s in the slot. The root
 * element is the <select>, so classes and attributes land on it.
 *
 *   <UiSelect v-model="sortBy">
 *     <option value="name">Name</option>
 *   </UiSelect>
 */
withDefaults(defineProps<{ size?: 'sm' | 'md' }>(), { size: 'md' });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const model = defineModel<any>();
</script>

<template>
  <select v-model="model" class="ui-select" :class="`ui-select--${size}`">
    <slot />
  </select>
</template>

<style scoped>
.ui-select {
  height: var(--ui-control-h);
  padding: 0 2rem 0 0.7rem;
  font-family: inherit;
  font-size: 0.875rem;
  color: var(--vp-c-text-1);
  background-color: var(--ui-control-bg);
  /* A chevron drawn in the text color via mask isn't possible on <select>,
     so it's a gray that reads on both themes. */
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238e8e93' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.65rem center;
  border: 1px solid var(--ui-control-border);
  border-radius: var(--ui-radius);
  box-shadow: var(--ui-shadow-sm);
  appearance: none;
  cursor: pointer;
  transition:
    border-color var(--ui-transition),
    box-shadow var(--ui-transition);
}

.ui-select:hover:not(:disabled):not(:focus) {
  border-color: var(--ui-control-hover-border);
}

.ui-select:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
  box-shadow: var(--ui-focus-ring);
}

.ui-select:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ui-select--sm {
  height: var(--ui-control-h-sm);
  padding: 0 1.75rem 0 0.55rem;
  font-size: 0.8125rem;
  background-position: right 0.5rem center;
  border-radius: var(--ui-radius-sm);
}
</style>
