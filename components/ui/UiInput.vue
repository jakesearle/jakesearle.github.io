<script setup lang="ts">
/**
 * Text, number and search inputs. The root element is the <input> itself, so
 * any attribute (type, min, step, placeholder…) and any class or width you
 * give it lands on the input. `v-model.number` and `v-model.trim` work as on a
 * native input.
 *
 *   <UiInput v-model.number="rows" type="number" min="1" />
 */
withDefaults(defineProps<{ size?: 'sm' | 'md' | 'lg' }>(), { size: 'md' });

const model = defineModel<string | number | null | undefined>();
</script>

<template>
  <input v-model="model" class="ui-input" :class="`ui-input--${size}`" />
</template>

<style scoped>
.ui-input {
  height: var(--ui-control-h);
  min-width: 0;
  padding: 0 0.7rem;
  font-family: inherit;
  font-size: 0.9rem;
  color: var(--vp-c-text-1);
  background-color: var(--ui-control-bg);
  border: 1px solid var(--ui-control-border);
  border-radius: var(--ui-radius);
  box-shadow: var(--ui-shadow-sm);
  transition:
    border-color var(--ui-transition),
    box-shadow var(--ui-transition);
}

.ui-input:hover:not(:disabled):not(:focus) {
  border-color: var(--ui-control-hover-border);
}

.ui-input:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
  box-shadow: var(--ui-focus-ring);
}

.ui-input::placeholder {
  color: var(--vp-c-text-3);
}

.ui-input:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ui-input--sm {
  height: var(--ui-control-h-sm);
  padding: 0 0.5rem;
  font-size: 0.8125rem;
  border-radius: var(--ui-radius-sm);
}

.ui-input--lg {
  height: var(--ui-control-h-lg);
  padding: 0 0.9rem;
  font-size: 1rem;
}

.ui-input[type='number'] {
  font-variant-numeric: tabular-nums;
}
</style>
