<script setup lang="ts">
/** Google first, with email and password for anyone without a Google account. */
import { computed, ref } from 'vue';
import { UiButton, UiField, UiInput } from '../ui';
import type { TichuStore } from '../../utils/tichu-store';

const props = defineProps<{ store: TichuStore }>();

/** Only checked when creating an account. Firebase itself accepts six. */
const MIN_PASSWORD = 10;

type Mode = 'google' | 'sign-in' | 'create' | 'reset';
const mode = ref<Mode>('google');
const email = ref('');
const password = ref('');
const busy = ref(false);
const resetSent = ref(false);

const SUBMIT = { 'sign-in': 'Sign in', create: 'Create account', reset: 'Send reset link' };
const ready = computed(
  () =>
    !!email.value.trim() &&
    (mode.value === 'reset' ||
      password.value.length >= (mode.value === 'create' ? MIN_PASSWORD : 1))
);

function show(next: Mode) {
  mode.value = next;
  password.value = '';
  resetSent.value = false;
  props.store.clearError();
}

async function submit() {
  if (!ready.value || busy.value) return;
  const address = email.value.trim();
  busy.value = true;
  resetSent.value = false;
  if (mode.value === 'create') await props.store.createAccount(address, password.value);
  else if (mode.value === 'reset') resetSent.value = await props.store.resetPassword(address);
  else await props.store.signInWithEmail(address, password.value);
  busy.value = false;
}
</script>

<template>
  <div v-if="mode === 'google'" class="stack">
    <UiButton variant="primary" size="lg" block @click="store.signIn()">
      Sign in with Google
    </UiButton>
    <UiButton variant="ghost" block @click="show('sign-in')">Use email instead</UiButton>
  </div>

  <form v-else class="stack" @submit.prevent="submit">
    <UiField label="Email">
      <UiInput
        v-model="email"
        size="lg"
        type="email"
        name="email"
        autocomplete="username"
        autocapitalize="off"
        required
      />
    </UiField>
    <UiField
      v-if="mode !== 'reset'"
      label="Password"
      :hint="mode === 'create' ? `At least ${MIN_PASSWORD} characters.` : undefined"
    >
      <UiInput
        :key="mode"
        v-model="password"
        size="lg"
        type="password"
        name="password"
        :autocomplete="mode === 'create' ? 'new-password' : 'current-password'"
        required
      />
    </UiField>
    <p v-if="resetSent" class="sent" role="status">
      If that email has an account, a reset link is on its way. Check spam too.
    </p>
    <UiButton type="submit" variant="primary" size="lg" block :disabled="!ready || busy">
      {{ SUBMIT[mode] }}
    </UiButton>
    <div class="links">
      <template v-if="mode === 'sign-in'">
        <UiButton variant="ghost" size="sm" @click="show('create')">Create account</UiButton>
        <UiButton variant="ghost" size="sm" @click="show('reset')">Forgot password?</UiButton>
      </template>
      <UiButton v-else variant="ghost" size="sm" @click="show('sign-in')">Back to sign in</UiButton>
      <UiButton variant="ghost" size="sm" @click="show('google')">Use Google</UiButton>
    </div>
  </form>
</template>

<style scoped>
.stack {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.25rem;
}

.sent {
  margin: 0;
  color: var(--vp-c-text-2);
}
</style>
