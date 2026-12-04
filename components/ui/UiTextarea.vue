<script setup lang="ts">
/**
 * A multi-line text box. The root element is the <textarea>, so rows,
 * placeholder and classes land on it. Add `mono` for code-like input.
 *
 *   <UiTextarea v-model="clues" rows="6" mono />
 */
withDefaults(defineProps<{ mono?: boolean }>(), { mono: false });

const model = defineModel<string>();
</script>

<template>
  <textarea v-model="model" class="ui-textarea" :class="{ 'ui-textarea--mono': mono }"></textarea>
</template>

<style scoped>
.ui-textarea {
  width: 100%;
  min-width: 0;
  padding: 0.5rem 0.7rem;
  font-family: inherit;
  font-size: 0.9rem;
  line-height: 1.5;
  color: var(--vp-c-text-1);
  background-color: var(--ui-control-bg);
  border: 1px solid var(--ui-control-border);
  border-radius: var(--ui-radius);
  box-shadow: var(--ui-shadow-sm);
  resize: vertical;
  transition:
    border-color var(--ui-transition),
    box-shadow var(--ui-transition);
}

.ui-textarea:hover:not(:disabled):not(:focus) {
  border-color: var(--ui-control-hover-border);
}

.ui-textarea:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
  box-shadow: var(--ui-focus-ring);
}

.ui-textarea::placeholder {
  color: var(--vp-c-text-3);
}

.ui-textarea--mono {
  font-family: var(--vp-font-family-mono);
  font-size: 0.85rem;
}
</style>
