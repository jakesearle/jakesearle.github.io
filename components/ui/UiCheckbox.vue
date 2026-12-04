<script setup lang="ts">
/**
 * A labeled checkbox. The label text goes in the slot; the whole row is
 * clickable. Attributes (disabled, title…) land on the <input>.
 *
 *   <UiCheckbox v-model="debugMode">Debug mode</UiCheckbox>
 *
 * With no slot it renders the bare box, for use inside a label of your own
 * (give it an aria-label if there's no visible text).
 */
import { computed, useAttrs, type StyleValue } from 'vue';

defineOptions({ inheritAttrs: false });

const model = defineModel<boolean>();
const attrs = useAttrs();

// With a label, class and style dress the row; everything else is the input's.
const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
const rowStyle = computed(() => attrs.style as StyleValue);
const disabled = computed(() => attrs.disabled != null && attrs.disabled !== false);
</script>

<template>
  <input
    v-if="!$slots.default"
    v-model="model"
    type="checkbox"
    class="ui-check__box"
    v-bind="$attrs"
  />
  <label
    v-else
    class="ui-check"
    :class="[attrs.class, { 'is-disabled': disabled }]"
    :style="rowStyle"
  >
    <input v-model="model" type="checkbox" class="ui-check__box" v-bind="inputAttrs" />
    <span class="ui-check__label"><slot /></span>
  </label>
</template>

<style scoped>
.ui-check {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9rem;
  color: var(--vp-c-text-1);
  cursor: pointer;
  user-select: none;
}

.ui-check.is-disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ui-check__box {
  position: relative;
  flex: none;
  width: 1.05rem;
  height: 1.05rem;
  margin: 0;
  background-color: var(--ui-control-bg);
  border: 1.5px solid var(--ui-control-border);
  border-radius: 4px;
  appearance: none;
  cursor: pointer;
  transition:
    background-color var(--ui-transition),
    border-color var(--ui-transition),
    box-shadow var(--ui-transition);
}

.ui-check__box:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.ui-check.is-disabled .ui-check__box:disabled {
  opacity: 1;
}

.ui-check:hover .ui-check__box:not(:checked):not(:disabled),
.ui-check__box:hover:not(:checked):not(:disabled) {
  border-color: var(--ui-control-hover-border);
}

.ui-check__box:focus-visible {
  outline: none;
  box-shadow: var(--ui-focus-ring);
}

.ui-check__box:checked {
  background-color: var(--vp-c-brand-3);
  border-color: var(--vp-c-brand-3);
}

/* The tick: a rotated L drawn with two borders. */
.ui-check__box:checked::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 45%;
  width: 0.28rem;
  height: 0.55rem;
  border: solid var(--vp-c-white);
  border-width: 0 2px 2px 0;
  transform: translate(-50%, -50%) rotate(45deg);
}
</style>
