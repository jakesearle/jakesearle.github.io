<script setup lang="ts">
import { ref, computed } from 'vue';
import { rowInstruction } from '../../utils/crochet';
import { UiField, UiInput, UiPanel } from '../ui';

const start = ref<number | null>(null);
const end = ref<number | null>(null);

const result = computed(() => {
  if (start.value === null || end.value === null || start.value <= 0 || end.value <= 0) {
    return '';
  }

  try {
    return `${rowInstruction(start.value, end.value)} (${end.value})`;
  } catch (e) {
    return (e as Error).message;
  }
});
</script>

<template>
  <UiPanel class="crochet-widget">
    <div class="inputs">
      <UiField label="Starting stitches">
        <UiInput v-model.number="start" type="number" min="1" placeholder="12" />
      </UiField>

      <UiField label="Ending stitches">
        <UiInput v-model.number="end" type="number" min="1" placeholder="18" />
      </UiField>
    </div>

    <pre v-if="result" class="output">{{ result }}</pre>
  </UiPanel>
</template>

<style scoped>
.crochet-widget {
  max-width: 520px;
}

.inputs {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

.inputs .ui-input {
  width: 140px;
}

.output {
  margin: 1.1rem 0 0;
  padding: 0.9rem 1rem;
  font-family: var(--vp-font-family-mono);
  font-size: 0.9rem;
  white-space: pre-wrap;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--ui-radius);
}
</style>
