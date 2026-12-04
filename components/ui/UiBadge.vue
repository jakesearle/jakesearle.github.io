<script setup lang="ts">
/**
 * A small label for status, rarity, counts and the like.
 *
 *   <UiBadge>TV</UiBadge>                              neutral outline
 *   <UiBadge tone="brand">Must-watch</UiBadge>          soft brand tint
 *   <UiBadge tone="brand" variant="solid">New</UiBadge>
 *   <UiBadge tone="purple" variant="outline">Epic</UiBadge>
 */
withDefaults(
  defineProps<{
    tone?: 'neutral' | 'brand' | 'info' | 'purple' | 'warning' | 'danger';
    variant?: 'soft' | 'outline' | 'solid';
    /** Uppercase with letter spacing, for short codes like "NEW" or "EPIC". */
    caps?: boolean;
  }>(),
  { tone: 'neutral', variant: 'soft', caps: false }
);
</script>

<template>
  <span
    class="ui-badge"
    :class="[`ui-badge--${tone}`, `ui-badge--${variant}`, { 'ui-badge--caps': caps }]"
  >
    <slot />
  </span>
</template>

<style scoped>
.ui-badge {
  --tone-text: var(--vp-c-text-2);
  --tone-solid: var(--vp-c-gray-3);
  --tone-soft: var(--vp-c-default-soft);

  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  vertical-align: 1px;
  border: 1px solid transparent;
  border-radius: 4px;
}

.ui-badge--caps {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

/* Tones set three colors; variants pick which to use. */
.ui-badge--brand {
  --tone-text: var(--vp-c-brand-1);
  --tone-solid: var(--vp-c-brand-3);
  --tone-soft: var(--vp-c-brand-soft);
}

.ui-badge--info {
  --tone-text: var(--vp-c-blue-1, #3a5ccc);
  --tone-solid: var(--vp-c-blue-3, #3a5ccc);
  --tone-soft: var(--vp-c-blue-soft, rgba(100, 108, 255, 0.14));
}

.ui-badge--purple {
  --tone-text: var(--vp-c-purple-1, #6f42c1);
  --tone-solid: var(--vp-c-purple-3, #6f42c1);
  --tone-soft: var(--vp-c-purple-soft, rgba(159, 122, 234, 0.14));
}

.ui-badge--warning {
  --tone-text: var(--vp-c-warning-1);
  --tone-solid: var(--vp-c-warning-3);
  --tone-soft: var(--vp-c-warning-soft);
}

.ui-badge--danger {
  --tone-text: var(--vp-c-danger-1);
  --tone-solid: var(--vp-c-danger-3);
  --tone-soft: var(--vp-c-danger-soft);
}

.ui-badge--soft {
  color: var(--tone-text);
  background-color: var(--tone-soft);
}

.ui-badge--outline {
  color: var(--tone-text);
  border-color: currentColor;
}

.ui-badge--neutral.ui-badge--outline {
  border-color: var(--vp-c-text-3);
}

.ui-badge--solid {
  color: var(--vp-c-white);
  background-color: var(--tone-solid);
}
</style>
