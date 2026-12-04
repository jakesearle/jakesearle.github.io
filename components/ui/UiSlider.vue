<script setup lang="ts">
/**
 * A range slider whose track fills up to the thumb in the brand color. Pass
 * min, max and step as you would on a native range input; the root element is
 * the <input>. `v-model.number` works as on a native input.
 *
 *   <UiSlider v-model.number="opacity" min="0" max="1" step="0.01" />
 */
import { computed, useAttrs } from 'vue';

const model = defineModel<number | string>();
const attrs = useAttrs();

const fill = computed(() => {
  const min = Number(attrs.min ?? 0);
  const max = Number(attrs.max ?? 100);
  const value = Number(model.value ?? min);
  if (!(max > min)) return '0%';
  return `${Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))}%`;
});
</script>

<template>
  <input v-model="model" type="range" class="ui-slider" :style="{ '--fill': fill }" />
</template>

<style scoped>
.ui-slider {
  --track-h: 6px;
  --thumb: 18px;
  width: 100%;
  height: var(--thumb);
  margin: 0;
  background: transparent;
  appearance: none;
  cursor: pointer;
}

.ui-slider:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ui-slider:focus {
  outline: none;
}

.ui-slider::-webkit-slider-runnable-track {
  height: var(--track-h);
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--vp-c-brand-3) 0 var(--fill),
    var(--vp-c-default-soft) var(--fill) 100%
  );
}

.ui-slider::-moz-range-track {
  height: var(--track-h);
  border-radius: 999px;
  background: var(--vp-c-default-soft);
}

.ui-slider::-moz-range-progress {
  height: var(--track-h);
  border-radius: 999px;
  background: var(--vp-c-brand-3);
}

.ui-slider::-webkit-slider-thumb {
  width: var(--thumb);
  height: var(--thumb);
  margin-top: calc((var(--track-h) - var(--thumb)) / 2);
  background: var(--vp-c-white);
  border: 2px solid var(--vp-c-brand-3);
  border-radius: 50%;
  box-shadow: var(--ui-shadow-sm);
  appearance: none;
  transition: box-shadow var(--ui-transition);
}

.ui-slider::-moz-range-thumb {
  width: var(--thumb);
  height: var(--thumb);
  box-sizing: border-box;
  background: var(--vp-c-white);
  border: 2px solid var(--vp-c-brand-3);
  border-radius: 50%;
  box-shadow: var(--ui-shadow-sm);
}

.ui-slider:focus-visible::-webkit-slider-thumb {
  box-shadow: var(--ui-focus-ring);
}

.ui-slider:focus-visible::-moz-range-thumb {
  box-shadow: var(--ui-focus-ring);
}
</style>
