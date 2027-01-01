<script setup lang="ts">
/** A player's emoji, or their initial, on a color of their own. Decorative: show their name beside it. */
import { computed } from 'vue';

const props = defineProps<{ id: string; name: string; icon?: string }>();

const initial = computed(() => [...props.name][0]?.toUpperCase() ?? '?');
// From the id, so a player keeps their color when renamed.
const hue = computed(() => [...props.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0));
</script>

<template>
  <span class="avatar" :class="{ emoji: icon }" :style="{ '--hue': hue }" aria-hidden="true">
    {{ icon || initial }}
  </span>
</template>

<style scoped>
.avatar {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1;
  color: #fff;
  background-color: hsl(var(--hue) 50% 32%);
  border-radius: 50%;
}

.avatar.emoji {
  font-size: 0.9rem;
}
</style>
