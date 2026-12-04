<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue';
import { UiButton, UiField, UiFileButton, UiInput, UiPanel, UiSlider } from '../ui';

const imageUrl = ref<string | null>(null);
const container = ref<HTMLDivElement | null>(null);
const overlayOpacity = ref(0.6);
const lines = reactive([
  [
    { x: 0.3, y: 0.3 },
    { x: 0.7, y: 0.7 },
  ],
]);
const spineLengthCm = ref(6);
const draggingSpinePoint = ref<{
  lineIndex: number;
  pointIndex: number;
} | null>(null);

const STORAGE_KEY = 'skeleton-tool-save';

watch(
  () => ({
    lines,
    spineLengthCm: spineLengthCm.value,
  }),
  (data) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },
  { deep: true }
);

onMounted(() => {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);

    if (parsed.lines) {
      lines.splice(0, lines.length, ...parsed.lines);
    }

    if (parsed.spineLengthCm) {
      spineLengthCm.value = parsed.spineLengthCm;
    }
  } catch (e) {
    console.warn('Failed to load skeleton save');
  }
});

function handleUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => (imageUrl.value = reader.result as string);
  reader.readAsDataURL(file);
}

function startSpineDrag(lineIndex: number, pointIndex: number, e: PointerEvent) {
  e.preventDefault();
  draggingSpinePoint.value = { lineIndex, pointIndex };
}

function stopDrag() {
  draggingSpinePoint.value = null;
}

function handlePointerMove(e: PointerEvent) {
  if (!container.value) return;

  const rect = container.value.getBoundingClientRect();
  const mouseX = (e.clientX - rect.left) / rect.width;
  const mouseY = (e.clientY - rect.top) / rect.height;

  if (draggingSpinePoint.value !== null) {
    const { lineIndex, pointIndex } = draggingSpinePoint.value;

    lines[lineIndex][pointIndex].x = Math.min(Math.max(mouseX, 0), 1);
    lines[lineIndex][pointIndex].y = Math.min(Math.max(mouseY, 0), 1);
  }
}

const mainSpine = computed(() => {
  return line2String(lines[0]);
});

function line2String(line: any) {
  return JSON.stringify(line, (key, value) => {
    if (typeof value === 'number') {
      return Number(value.toFixed(3));
    }
    return value;
  });
}

function addSpine() {
  // Default new spine slightly offset so it doesn't overlap
  const offset = lines.length * 0.05;

  lines.push([
    { x: 0.2, y: 0.5 + offset },
    { x: 0.8, y: 0.5 + offset },
  ]);
}

function getNormalizedLength(line: { x: number; y: number }[]) {
  const dx = line[1].x - line[0].x;
  const dy = line[1].y - line[0].y;
  return Math.hypot(dx, dy);
}

function getLengthCm(index: number) {
  const baseLength = getNormalizedLength(lines[0]);
  const thisLength = getNormalizedLength(lines[index]);

  if (baseLength === 0) return 0;

  return (thisLength / baseLength) * spineLengthCm.value;
}
</script>

<template>
  <div class="spine-widget">
    <UiPanel class="controls">
      <div class="control-row">
        <UiFileButton accept="image/*" @change="handleUpload">Choose image</UiFileButton>
      </div>
      <div class="control-row">
        <UiField label="x1">
          <UiInput v-model.number="lines[0][0].x" type="number" step="0.001" min="0" max="1" />
        </UiField>
        <UiField label="y1">
          <UiInput v-model.number="lines[0][0].y" type="number" step="0.001" min="0" max="1" />
        </UiField>
        <UiField label="x2">
          <UiInput v-model.number="lines[0][1].x" type="number" step="0.001" min="0" max="1" />
        </UiField>
        <UiField label="y2">
          <UiInput v-model.number="lines[0][1].y" type="number" step="0.001" min="0" max="1" />
        </UiField>
        <UiField label="Spine length (cm)">
          <UiInput v-model.number="spineLengthCm" type="number" step="0.1" placeholder="6" />
        </UiField>
      </div>
      <div v-for="(line, index) in lines.slice(1)" :key="index" class="control-row">
        <UiField label="x1">
          <UiInput v-model.number="line[0].x" type="number" step="0.001" min="0" max="1" />
        </UiField>
        <UiField label="y1">
          <UiInput v-model.number="line[0].y" type="number" step="0.001" min="0" max="1" />
        </UiField>
        <UiField label="x2">
          <UiInput v-model.number="line[1].x" type="number" step="0.001" min="0" max="1" />
        </UiField>
        <UiField label="y2">
          <UiInput v-model.number="line[1].y" type="number" step="0.001" min="0" max="1" />
        </UiField>
        <UiField label="Spine length (cm)">
          <UiInput type="number" :model-value="getLengthCm(index + 1).toFixed(1)" readonly />
        </UiField>
      </div>
      <div class="control-row">
        <UiButton size="sm" @click="addSpine">+ Add spine</UiButton>
      </div>
      <UiField class="slider" :label="`Overlay opacity: ${overlayOpacity.toFixed(2)}`">
        <UiSlider v-model.number="overlayOpacity" min="0" max="1" step="0.01" />
      </UiField>
    </UiPanel>

    <div
      v-if="imageUrl"
      ref="container"
      class="image-container"
      @pointermove="handlePointerMove"
      @pointerup="stopDrag"
      @pointerleave="stopDrag"
    >
      <img :src="imageUrl" />

      <svg class="overlay" viewBox="0 0 1 1" :style="{ opacity: overlayOpacity }">
        <!-- Spine -->
        <line
          v-for="(points, i) in lines"
          :key="i"
          :x1="points[0].x"
          :y1="points[0].y"
          :x2="points[1].x"
          :y2="points[1].y"
          stroke="var(--vp-c-brand-1)"
          stroke-width="0.01"
        />

        <g v-for="(line, lineIndex) in lines" :key="lineIndex">
          <circle
            v-for="(point, pointIndex) in line"
            :key="pointIndex"
            :cx="point.x"
            :cy="point.y"
            r="0.01"
            @pointerdown="startSpineDrag(lineIndex, pointIndex, $event)"
          />
        </g>
      </svg>
    </div>
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.control-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.75rem 1rem;
}

.control-row .ui-input {
  width: 110px;
}

.slider {
  width: 100%;
}

.computed {
  font-weight: 600;
  color: var(--vp-c-brand-1);
}

.spine-widget {
  margin-top: 1rem;
}

.image-container {
  position: relative;
  width: 100%;
}

.image-container img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 12px;
  border: 1px solid var(--vp-c-border);
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  /* Safari */
  -moz-user-select: none;
  /* Firefox */
  -ms-user-select: none;
  /* old Edge */
}

.overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  transition: opacity 0.15s ease;
}

circle {
  pointer-events: all;
}

.instructions {
  margin-top: 1.5rem;
}

.instructions h3 {
  margin-bottom: 0.5rem;
  color: var(--vp-c-text-1);
}

.instructions pre {
  font-family:
    ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
    monospace;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-border);
  border-radius: 12px;
  padding: 1rem;
  overflow-x: auto;
  line-height: 1.4;
  color: var(--vp-c-text-1);
}

.debug-table {
  margin-top: 1rem;
}

.debug-table table {
  border-collapse: collapse;
  width: 100%;
  font-family: ui-monospace, monospace;
}

.debug-table th,
.debug-table td {
  border: 1px solid var(--vp-c-border);
  padding: 0.4rem 0.6rem;
  text-align: center;
}

.debug-table th {
  background-color: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
}

@media print {
  .instructions {
    break-before: page;
  }
}
</style>
