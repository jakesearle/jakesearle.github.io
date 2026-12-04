<script setup lang="ts">
/**
 * The site's one button. Everything clickable that isn't a link or a custom
 * visual (swatches, grid cells, portraits) should be one of these.
 *
 *   <UiButton variant="primary" @click="save">Save</UiButton>
 *   <UiButton size="sm" :pressed="showGrid" @click="showGrid = !showGrid">Grid</UiButton>
 *   <UiButton icon aria-label="Settings">⚙</UiButton>
 *   <UiButton variant="link" @click="undo">Undo</UiButton>   (inline, reads as a link)
 */
import { ref } from 'vue';

withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
    size?: 'sm' | 'md' | 'lg';
    /** Toggle buttons: sets aria-pressed and the "on" look. Leave unset for plain buttons. */
    pressed?: boolean;
    /** Square button for a lone icon or glyph. Give it an aria-label. */
    icon?: boolean;
    /** Stretch to the container's width. */
    block?: boolean;
    type?: 'button' | 'submit' | 'reset';
  }>(),
  { variant: 'secondary', size: 'md', pressed: undefined, type: 'button' }
);

const el = ref<HTMLButtonElement | null>(null);
defineExpose({ focus: () => el.value?.focus() });
</script>

<template>
  <button
    ref="el"
    :type="type"
    class="ui-btn"
    :class="[
      `ui-btn--${variant}`,
      `ui-btn--${size}`,
      { 'ui-btn--icon': icon, 'ui-btn--block': block, 'is-pressed': pressed },
    ]"
    :aria-pressed="pressed"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4em;
  height: var(--ui-control-h);
  padding: 0 0.9rem;
  font-family: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  border: 1px solid transparent;
  border-radius: var(--ui-radius);
  cursor: pointer;
  user-select: none;
  transition:
    background-color var(--ui-transition),
    border-color var(--ui-transition),
    color var(--ui-transition),
    box-shadow var(--ui-transition),
    transform 0.08s ease;
}

.ui-btn:focus-visible {
  outline: none;
  box-shadow: var(--ui-focus-ring);
}

.ui-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.ui-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Sizes */
.ui-btn--sm {
  height: var(--ui-control-h-sm);
  padding: 0 0.65rem;
  font-size: 0.8125rem;
  border-radius: var(--ui-radius-sm);
}

.ui-btn--lg {
  height: var(--ui-control-h-lg);
  padding: 0 1.25rem;
  font-size: 0.95rem;
}

.ui-btn--icon {
  width: var(--ui-control-h);
  padding: 0;
}

.ui-btn--icon.ui-btn--sm {
  width: var(--ui-control-h-sm);
}

.ui-btn--icon.ui-btn--lg {
  width: var(--ui-control-h-lg);
}

.ui-btn--block {
  display: flex;
  width: 100%;
}

/* Variants */
.ui-btn--primary {
  color: var(--vp-c-white);
  background-color: var(--vp-c-brand-3);
  box-shadow: var(--ui-shadow-sm);
}

.ui-btn--primary:hover:not(:disabled) {
  background-color: var(--vp-c-brand-2);
}

.ui-btn--secondary {
  color: var(--vp-c-text-1);
  background-color: var(--ui-control-bg);
  border-color: var(--ui-control-border);
  box-shadow: var(--ui-shadow-sm);
}

.ui-btn--secondary:hover:not(:disabled) {
  border-color: var(--ui-control-hover-border);
  background-color: var(--vp-c-bg-soft);
}

.ui-btn--ghost {
  color: var(--vp-c-text-2);
  background-color: transparent;
}

.ui-btn--ghost:hover:not(:disabled) {
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-default-soft);
}

.ui-btn--danger {
  color: var(--vp-c-white);
  background-color: var(--vp-c-danger-3);
  box-shadow: var(--ui-shadow-sm);
}

.ui-btn--danger:hover:not(:disabled) {
  background-color: var(--vp-c-danger-2);
}

/* Link: inline text that acts like a button, for small actions in prose. */
.ui-btn--link {
  height: auto;
  padding: 0;
  font-size: inherit;
  color: var(--vp-c-brand-1);
  background: none;
  border-radius: 2px;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  vertical-align: baseline;
}

.ui-btn--link:hover:not(:disabled) {
  color: var(--vp-c-brand-2);
  text-decoration-thickness: 2px;
}

.ui-btn--link:active:not(:disabled) {
  transform: none;
}

/* Toggle "on" state */
.ui-btn.is-pressed:not(.ui-btn--primary):not(.ui-btn--danger):not(.ui-btn--link) {
  color: var(--vp-c-brand-1);
  background-color: var(--vp-c-brand-soft);
  border-color: color-mix(in srgb, var(--vp-c-brand-1) 45%, transparent);
}

@media print {
  .ui-btn {
    display: none;
  }
}
</style>
