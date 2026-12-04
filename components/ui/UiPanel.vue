<script setup lang="ts">
/**
 * A soft card that groups a widget's controls or output.
 *
 *   <UiPanel title="Settings">…</UiPanel>
 *   <UiPanel padding="sm">…</UiPanel>
 */
withDefaults(defineProps<{ title?: string; padding?: 'none' | 'sm' | 'md' }>(), {
  title: undefined,
  padding: 'md',
});
</script>

<template>
  <section class="ui-panel" :class="`ui-panel--pad-${padding}`">
    <header v-if="title || $slots.header" class="ui-panel__header">
      <slot name="header">
        <h4 class="ui-panel__title">{{ title }}</h4>
      </slot>
    </header>
    <slot />
  </section>
</template>

<style scoped>
.ui-panel {
  background-color: var(--ui-surface-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--ui-radius-lg);
}

.ui-panel--pad-sm {
  padding: 0.75rem;
}

.ui-panel--pad-md {
  padding: 1.1rem 1.25rem;
}

.ui-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.85rem;
}

.ui-panel__title {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--vp-c-text-2);
}
</style>
