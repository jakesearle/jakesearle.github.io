<script setup lang="ts" generic="T extends string">
/**
 * An underlined tab bar. It owns the tabs; you render the panels, giving each
 * the id and aria-labelledby from `panelId()`/`tabId()` (exposed on the
 * component, or build them from the same `id-prefix`):
 *
 *   <UiTabs v-model="tab" :tabs="[{ id: 'a', label: 'One' }, { id: 'b', label: 'Two' }]" id-prefix="demo-" />
 *   <section v-if="tab === 'a'" id="demo-panel-a" role="tabpanel" aria-labelledby="demo-tab-a">…</section>
 *
 * Arrow keys, Home and End move between tabs. Use the `tab` slot to add
 * something beside a label, such as a badge or dot.
 */
import { useId } from 'vue';

export interface TabItem<V> {
  id: V;
  label: string;
}

const props = defineProps<{
  tabs: readonly TabItem<T>[];
  /** Prefix for the tab and panel ids. Defaults to a unique one. */
  idPrefix?: string;
}>();

const model = defineModel<T>({ required: true });

const prefix = props.idPrefix ?? `${useId()}-`;
const tabId = (id: T) => `${prefix}tab-${id}`;
const panelId = (id: T) => `${prefix}panel-${id}`;
defineExpose({ tabId, panelId });

function onKeydown(event: KeyboardEvent, index: number) {
  const last = props.tabs.length - 1;
  const next =
    event.key === 'ArrowRight'
      ? index === last
        ? 0
        : index + 1
      : event.key === 'ArrowLeft'
        ? index === 0
          ? last
          : index - 1
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? last
            : null;
  if (next === null) return;
  event.preventDefault();
  model.value = props.tabs[next].id;
  const bar = (event.currentTarget as HTMLElement).parentElement;
  (bar?.children[next] as HTMLElement | undefined)?.focus();
}
</script>

<template>
  <div class="ui-tabs" role="tablist">
    <button
      v-for="(t, i) in tabs"
      :id="tabId(t.id)"
      :key="t.id"
      type="button"
      role="tab"
      class="ui-tabs__tab"
      :class="{ 'is-active': model === t.id }"
      :aria-selected="model === t.id"
      :aria-controls="panelId(t.id)"
      :tabindex="model === t.id ? 0 : -1"
      @click="model = t.id"
      @keydown="onKeydown($event, i)"
    >
      <slot name="tab" :tab="t" :active="model === t.id">{{ t.label }}</slot>
    </button>
  </div>
</template>

<style scoped>
.ui-tabs {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  border-bottom: 1px solid var(--vp-c-divider);
  scrollbar-width: none;
}

.ui-tabs__tab {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  margin-bottom: -1px;
  font-family: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  white-space: nowrap;
  color: var(--vp-c-text-2);
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  border-radius: var(--ui-radius-sm) var(--ui-radius-sm) 0 0;
  cursor: pointer;
  transition:
    color var(--ui-transition),
    border-color var(--ui-transition),
    background-color var(--ui-transition);
}

.ui-tabs__tab:hover:not(.is-active) {
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-default-soft);
}

.ui-tabs__tab:focus-visible {
  outline: none;
  box-shadow: var(--ui-focus-ring);
}

.ui-tabs__tab.is-active {
  color: var(--vp-c-brand-1);
  border-bottom-color: var(--vp-c-brand-1);
}
</style>
