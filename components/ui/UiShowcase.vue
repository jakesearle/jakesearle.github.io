<script setup lang="ts">
import { ref } from 'vue';
import {
  UiBadge,
  UiButton,
  UiCheckbox,
  UiDialog,
  UiDisclosure,
  UiField,
  UiFileButton,
  UiInput,
  UiPanel,
  UiSegmented,
  UiSelect,
  UiSlider,
  UiTabs,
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
const tab = ref<'overview' | 'details' | 'history'>('overview');
const dialogOpen = ref(false);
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
      <p class="prose">
        Inline actions use the link style:
        <UiButton variant="link">Mark all as seen</UiButton>
      </p>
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
      <div class="row">
        <UiFileButton accept="image/*">Choose image</UiFileButton>
        <UiFileButton accept="application/json,.json">Choose file</UiFileButton>
      </div>
    </UiPanel>

    <UiPanel title="Badges">
      <div class="row">
        <UiBadge>Neutral</UiBadge>
        <UiBadge variant="outline">TV</UiBadge>
        <UiBadge tone="brand" caps>Must-watch</UiBadge>
        <UiBadge tone="brand" variant="solid" caps>New</UiBadge>
        <UiBadge tone="info" variant="outline" caps>Rare</UiBadge>
        <UiBadge tone="purple" variant="outline" caps>Epic</UiBadge>
        <UiBadge tone="warning">Warning</UiBadge>
        <UiBadge tone="danger" variant="solid">Danger</UiBadge>
      </div>
    </UiPanel>

    <UiPanel title="Tabs">
      <UiTabs
        v-model="tab"
        id-prefix="showcase-"
        aria-label="Showcase tabs"
        :tabs="[
          { id: 'overview', label: 'Overview' },
          { id: 'details', label: 'Details' },
          { id: 'history', label: 'History' },
        ]"
      />
      <div
        :id="`showcase-panel-${tab}`"
        role="tabpanel"
        :aria-labelledby="`showcase-tab-${tab}`"
        class="tab-panel"
      >
        Showing the
        <strong>{{ tab }}</strong>
        panel. Arrow keys move between tabs.
      </div>
    </UiPanel>

    <UiDisclosure summary="Collapsible card" open>
      <p class="prose">Sections that open and close, like a tool's configuration.</p>
      <UiDisclosure variant="plain" summary="Plain variant (3)">
        <p class="prose">A quieter toggle for extra detail inside a section.</p>
      </UiDisclosure>
    </UiDisclosure>

    <UiPanel title="Dialog">
      <UiButton @click="dialogOpen = true">Open dialog</UiButton>
      <UiDialog v-model="dialogOpen" title="Settings">
        <UiField label="Name" hint="Escape or a click on the backdrop closes this.">
          <UiInput v-model="name" />
        </UiField>
        <template #footer>
          <UiButton variant="primary" block @click="dialogOpen = false">Done</UiButton>
        </template>
      </UiDialog>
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

.prose {
  margin: 0.75rem 0 0;
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.tab-panel {
  padding-top: 0.9rem;
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.wide {
  display: flex;
  margin: 1rem 0;
}
</style>
