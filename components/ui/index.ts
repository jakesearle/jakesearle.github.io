/**
 * The site's shared UI kit. Widgets import what they use from here so every
 * page's buttons, inputs and toggles look and behave the same:
 *
 *   import { UiButton, UiField, UiInput } from '../ui';
 *
 * Styling comes from the `--ui-*` and `--vp-c-*` tokens in
 * .vitepress/theme/style.css, so the kit follows the brand color and dark mode.
 * See all of it in one place at /ui.
 */
export { default as UiBadge } from './UiBadge.vue';
export { default as UiButton } from './UiButton.vue';
export { default as UiCheckbox } from './UiCheckbox.vue';
export { default as UiDialog } from './UiDialog.vue';
export { default as UiDisclosure } from './UiDisclosure.vue';
export { default as UiField } from './UiField.vue';
export { default as UiFileButton } from './UiFileButton.vue';
export { default as UiInput } from './UiInput.vue';
export { default as UiPanel } from './UiPanel.vue';
export { default as UiSegmented } from './UiSegmented.vue';
export type { SegmentedOption } from './UiSegmented.vue';
export { default as UiSelect } from './UiSelect.vue';
export { default as UiSlider } from './UiSlider.vue';
export { default as UiTabs } from './UiTabs.vue';
export type { TabItem } from './UiTabs.vue';
export { default as UiTextarea } from './UiTextarea.vue';
