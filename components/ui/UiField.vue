<script setup lang="ts">
/**
 * A label stacked above a control, with an optional hint under it. Clicking
 * the label focuses the control inside.
 *
 *   <UiField label="Stitch height (cm)">
 *     <UiInput v-model.number="stitchHeight" type="number" />
 *   </UiField>
 *
 * Use the `label` slot instead of the prop when the label has markup or a
 * live value in it.
 */
defineProps<{ label?: string; hint?: string }>();
</script>

<template>
  <label class="ui-field">
    <span v-if="label || $slots.label" class="ui-field__label">
      <slot name="label">{{ label }}</slot>
    </span>
    <slot />
    <span v-if="hint || $slots.hint" class="ui-field__hint">
      <slot name="hint">{{ hint }}</slot>
    </span>
  </label>
</template>

<style scoped>
.ui-field {
  display: inline-flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
}

.ui-field__label {
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.3;
  color: var(--vp-c-text-2);
}

.ui-field__hint {
  font-size: 0.75rem;
  line-height: 1.35;
  color: var(--vp-c-text-3);
}
</style>
