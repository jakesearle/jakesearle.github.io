<script setup lang="ts">
/**
 * A modal dialog with a title bar and close button, built on the native
 * <dialog> element: Escape and clicking the backdrop close it, focus stays
 * inside while it's open and goes back to where it was after, and the page
 * behind doesn't scroll.
 *
 *   <UiDialog v-model="showSettings" title="Settings">
 *     …
 *     <template #footer><UiButton variant="primary" block>Save</UiButton></template>
 *   </UiDialog>
 *
 * The body only renders while the dialog is open, so it can safely use data
 * that only exists then.
 */
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import UiButton from './UiButton.vue';

withDefaults(defineProps<{ title?: string; size?: 'sm' | 'md' }>(), {
  title: undefined,
  size: 'md',
});

const open = defineModel<boolean>({ default: false });

const el = ref<HTMLDialogElement | null>(null);
const titleId = useId();
let returnFocusTo: HTMLElement | null = null;
let shown = false;

async function show() {
  const dialog = el.value;
  if (!dialog || shown) return;
  shown = true;
  returnFocusTo = document.activeElement as HTMLElement | null;
  document.documentElement.style.overflow = 'hidden';
  // Wait for the body to render so focus lands on something inside it.
  await nextTick();
  if (shown && !dialog.open) dialog.showModal();
}

function hide() {
  if (!shown) return;
  shown = false;
  const dialog = el.value;
  if (dialog?.open) dialog.close();
  document.documentElement.style.overflow = '';
  returnFocusTo?.focus?.();
  returnFocusTo = null;
}

function close() {
  open.value = false;
}

// A click whose target is the <dialog> itself landed on the backdrop: the
// content fills the dialog's box, so clicks inside hit a child.
function onClick(event: MouseEvent) {
  if (event.target === el.value) close();
}

watch(open, (isOpen) => (isOpen ? show() : hide()));
onMounted(() => {
  if (open.value) show();
});
onBeforeUnmount(hide);
</script>

<template>
  <dialog
    ref="el"
    class="ui-dialog"
    :class="`ui-dialog--${size}`"
    :aria-labelledby="titleId"
    @cancel.prevent="close"
    @click="onClick"
  >
    <template v-if="open">
      <header class="ui-dialog__header">
        <h3 :id="titleId" class="ui-dialog__title">
          <slot name="title">{{ title }}</slot>
        </h3>
        <UiButton variant="ghost" icon aria-label="Close" @click="close">
          <span class="ui-dialog__x" aria-hidden="true">×</span>
        </UiButton>
      </header>
      <div class="ui-dialog__body">
        <slot />
      </div>
      <footer v-if="$slots.footer" class="ui-dialog__footer">
        <slot name="footer" />
      </footer>
    </template>
  </dialog>
</template>

<style scoped>
.ui-dialog {
  width: min(90vw, 500px);
  max-height: min(90vh, 900px);
  padding: 0;
  color: var(--vp-c-text-1);
  background-color: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--ui-radius-lg);
  box-shadow: var(--vp-shadow-5);
  overflow: hidden;
}

.ui-dialog[open] {
  display: flex;
  flex-direction: column;
  animation: ui-dialog-in 0.18s ease-out;
}

.ui-dialog--sm {
  width: min(90vw, 360px);
}

.ui-dialog::backdrop {
  background-color: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(3px);
}

.ui-dialog__header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 0.75rem 0.75rem 1.25rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

.ui-dialog__title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
  line-height: 1.3;
}

.ui-dialog__x {
  font-size: 1.5rem;
  line-height: 1;
}

.ui-dialog__body {
  flex: 1;
  padding: 1.25rem;
  overflow-y: auto;
}

.ui-dialog__footer {
  flex: none;
  padding: 0.75rem 1.25rem 1.25rem;
}

@keyframes ui-dialog-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.98);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-dialog[open] {
    animation: none;
  }
}
</style>
