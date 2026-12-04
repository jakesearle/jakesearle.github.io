<script setup lang="ts">
import { ref } from 'vue';
import {
  UiButton,
  UiCheckbox,
  UiField,
  UiFileButton,
  UiInput,
  UiPanel,
  UiSegmented,
  UiSelect,
  UiSlider,
  UiTextarea,
} from '.';

const view = ref<'grid' | 'list' | 'map'>('grid');
const name = ref('Orcane');
const count = ref(12);
const size = ref('md');
const opacity = ref(0.6);
const notes = ref('3 1\n1 1');
const debug = ref(true);
const grid = ref(false);
</script>

<template>
  <div class="showcase">
    <UiPanel title="Buttons">
      <div class="row">
        <UiButton variant="primary">Primary</UiButton>
        <UiButton>Secondary</UiButton>
        <UiButton variant="ghost">Ghost</UiButton>
        <UiButton variant="danger">Danger</UiButton>
        <UiButton disabled>Disabled</UiButton>
      </div>
      <div class="row">
        <UiButton size="sm">Small</UiButton>
        <UiButton>Medium</UiButton>
        <UiButton size="lg">Large</UiButton>
        <UiButton icon aria-label="Add">+</UiButton>
        <UiButton :pressed="grid" @click="grid = !grid">Toggle: {{ grid ? 'on' : 'off' }}</UiButton>
      </div>
    </UiPanel>

    <UiPanel title="Choices">
      <div class="row">
        <UiSegmented
          v-model="view"
          aria-label="View"
          :options="[
            { value: 'grid', label: 'Grid' },
            { value: 'list', label: 'List' },
            { value: 'map', label: 'Map' },
          ]"
        />
        <UiSelect v-model="size">
          <option value="sm">Small</option>
          <option value="md">Medium</option>
          <option value="lg">Large</option>
        </UiSelect>
        <UiCheckbox v-model="debug">Debug mode</UiCheckbox>
      </div>
    </UiPanel>

    <UiPanel title="Inputs">
      <div class="row">
        <UiField label="Name" hint="Any text">
          <UiInput v-model="name" placeholder="Name" />
        </UiField>
        <UiField label="Stitches">
          <UiInput v-model.number="count" type="number" min="1" style="width: 100px" />
        </UiField>
        <UiField label="Search">
          <UiInput type="search" placeholder="Search…" />
        </UiField>
      </div>
      <UiField class="wide" :label="`Overlay opacity: ${opacity.toFixed(2)}`">
        <UiSlider v-model.number="opacity" min="0" max="1" step="0.01" />
      </UiField>
      <UiField class="wide" label="Clues">
        <UiTextarea v-model="notes" rows="3" mono />
      </UiField>
      <UiFileButton accept="image/*">Choose image</UiFileButton>
    </UiPanel>
  </div>
</template>

<style scoped>
.showcase {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1.5rem;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem;
}

.row + .row {
  margin-top: 0.75rem;
}

.wide {
  display: flex;
  margin: 1rem 0;
}
</style>
