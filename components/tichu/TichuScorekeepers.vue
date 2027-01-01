<script setup lang="ts">
/** The owner's list of people who can open the scorecard. */
import { computed, ref } from 'vue';
import { UiBadge, UiButton, UiField, UiInput } from '../ui';
import type { Scorekeeper } from '../../utils/tichu-store';

const props = defineProps<{ scorekeepers: Scorekeeper[]; me: string }>();
const emit = defineEmits<{ add: [id: string, name: string]; remove: [id: string] }>();

const name = ref('');
const code = ref('');
// Codes get pasted out of messages, often with a space or line break attached.
const id = computed(() => code.value.replace(/\s/g, ''));
const exists = computed(() => props.scorekeepers.some((s) => s.id === id.value));
const valid = computed(() => /^[A-Za-z0-9]{20,40}$/.test(id.value));
const hint = computed(() =>
  exists.value
    ? 'They already have access.'
    : id.value && !valid.value
      ? "That doesn't look like a full code."
      : 'They see it after signing in.'
);

function add() {
  if (!name.value.trim() || !valid.value || exists.value) return;
  emit('add', id.value, name.value.trim());
  name.value = '';
  code.value = '';
}

/** Removing takes a second tap. */
const removing = ref('');
function remove(s: Scorekeeper) {
  if (removing.value !== s.id) {
    removing.value = s.id;
    return;
  }
  emit('remove', s.id);
  removing.value = '';
}
</script>

<template>
  <section class="keepers">
    <h4>Scorekeepers</h4>
    <ul>
      <li v-for="s in scorekeepers" :key="s.id">
        <span class="who">{{ s.name || (s.id === me ? 'You' : `${s.id.slice(0, 8)}…`) }}</span>
        <UiBadge v-if="s.owner" tone="brand">Owner</UiBadge>
        <UiButton
          v-else-if="s.id !== me"
          size="sm"
          :variant="removing === s.id ? 'danger' : 'ghost'"
          @click="remove(s)"
        >
          {{ removing === s.id ? 'Remove access?' : 'Remove' }}
        </UiButton>
      </li>
    </ul>
    <form @submit.prevent="add">
      <UiField label="Name">
        <UiInput v-model="name" size="lg" maxlength="30" autocomplete="off" />
      </UiField>
      <UiField label="Their code" :hint="hint">
        <UiInput
          v-model="code"
          size="lg"
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
        />
      </UiField>
      <UiButton type="submit" size="lg" block :disabled="!name.trim() || !valid || exists">
        Add scorekeeper
      </UiButton>
    </form>
  </section>
</template>

<style scoped>
.keepers {
  margin-bottom: 1.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid var(--vp-c-divider);
}

h4 {
  margin: 0;
  font-size: 1rem;
}

ul {
  margin: 0.5rem 0 1rem;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  min-height: 40px;
  margin: 0;
}

.who {
  min-width: 0;
  overflow-wrap: anywhere;
}

form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
</style>
