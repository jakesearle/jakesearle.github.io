<script setup lang="ts">
/**
 * A file picker that looks like a UiButton and shows the chosen file's name.
 * `@change` receives the native change event, as on <input type="file">.
 *
 *   <UiFileButton accept="image/*" @change="handleUpload">Choose image</UiFileButton>
 *
 * The icon follows `accept`: a photo when it only takes images, an open
 * folder otherwise. Files are read in the browser, so there's no upload icon.
 */
import { computed, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    accept?: string;
    multiple?: boolean;
    variant?: 'primary' | 'secondary';
    size?: 'sm' | 'md';
    /** Show the chosen file's name beside the button. */
    showName?: boolean;
  }>(),
  { accept: undefined, variant: 'secondary', size: 'md', showName: true }
);

const imagesOnly = computed(
  () =>
    !!props.accept &&
    props.accept.split(',').every((type) => {
      const t = type.trim().toLowerCase();
      return t.startsWith('image/') || /^\.(png|jpe?g|gif|webp|svg|avif|bmp)$/.test(t);
    })
);

const emit = defineEmits<{ change: [event: Event] }>();
const fileName = ref('');

function onChange(event: Event) {
  const files = (event.target as HTMLInputElement).files;
  fileName.value =
    !files || files.length === 0
      ? ''
      : files.length === 1
        ? files[0].name
        : `${files.length} files`;
  emit('change', event);
}
</script>

<template>
  <span class="ui-file">
    <label class="ui-file__btn" :class="[`ui-file__btn--${variant}`, `ui-file__btn--${size}`]">
      <input
        type="file"
        class="ui-file__input"
        :accept="accept"
        :multiple="multiple"
        @change="onChange"
      />
      <svg
        viewBox="0 0 24 24"
        width="15"
        height="15"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <template v-if="imagesOnly">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="9" cy="9" r="1.5" />
          <path d="m21 15-4.5-4.5L6 21" />
        </template>
        <path
          v-else
          d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"
        />
      </svg>
      <slot>Choose file</slot>
    </label>
    <span v-if="showName" class="ui-file__name">{{ fileName || 'No file chosen' }}</span>
  </span>
</template>

<style scoped>
.ui-file {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
}

.ui-file__btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.45em;
  height: var(--ui-control-h);
  padding: 0 0.9rem;
  font-size: 0.875rem;
  font-weight: 500;
  white-space: nowrap;
  border: 1px solid transparent;
  border-radius: var(--ui-radius);
  box-shadow: var(--ui-shadow-sm);
  cursor: pointer;
  transition:
    background-color var(--ui-transition),
    border-color var(--ui-transition),
    box-shadow var(--ui-transition);
}

.ui-file__btn--sm {
  height: var(--ui-control-h-sm);
  padding: 0 0.65rem;
  font-size: 0.8125rem;
  border-radius: var(--ui-radius-sm);
}

.ui-file__btn--secondary {
  color: var(--vp-c-text-1);
  background-color: var(--ui-control-bg);
  border-color: var(--ui-control-border);
}

.ui-file__btn--secondary:hover {
  border-color: var(--ui-control-hover-border);
  background-color: var(--vp-c-bg-soft);
}

.ui-file__btn--primary {
  color: var(--vp-c-white);
  background-color: var(--vp-c-brand-3);
}

.ui-file__btn--primary:hover {
  background-color: var(--vp-c-brand-2);
}

.ui-file__btn:has(:focus-visible) {
  box-shadow: var(--ui-focus-ring);
}

/* Visually hidden but still focusable and clickable through the label. */
.ui-file__input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  overflow: hidden;
}

.ui-file__name {
  min-width: 0;
  overflow: hidden;
  font-size: 0.8125rem;
  color: var(--vp-c-text-2);
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media print {
  .ui-file {
    display: none;
  }
}
</style>
