<script setup lang="ts">
import { computed, ref } from 'vue';
import { UiButton, UiField, UiInput } from '../ui';
import type { Player } from '../../utils/tichu';

const props = withDefaults(
  defineProps<{ players: Player[]; label?: string; autofocus?: boolean }>(),
  { label: 'Add a player' }
);
const emit = defineEmits<{ add: [name: string] }>();

const name = ref('');
const taken = computed(() =>
  props.players.some((p) => p.name.toLowerCase() === name.value.trim().toLowerCase())
);

function submit() {
  const trimmed = name.value.trim();
  if (!trimmed || taken.value) return;
  emit('add', trimmed);
  name.value = '';
}
</script>

<template>
  <form class="add" @submit.prevent="submit">
    <UiField class="field" :label="label" :hint="taken ? 'That name is taken.' : undefined">
      <UiInput v-model="name" :autofocus="autofocus" size="lg" maxlength="30" autocomplete="off" />
    </UiField>
    <UiButton type="submit" size="lg" class="submit" :disabled="!name.trim() || taken">
      Add
    </UiButton>
  </form>
</template>

<style scoped>
.add {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}

.field {
  flex: 1;
}

/* Skips the label's height, so the button lines up with the input even when a hint shows. */
.add .submit {
  margin-top: calc(0.8125rem * 1.3 + 0.35rem);
}
</style>
