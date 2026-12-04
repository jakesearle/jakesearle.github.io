<script setup lang="ts">
import { UiButton } from '../ui';

function print() {
  if (typeof window !== 'undefined') {
    window.print();
  }
}
</script>

<template>
  <UiButton class="print-btn" @click="print">Print / Save as PDF</UiButton>
</template>

<style scoped>
.print-btn {
  margin-top: 16px;
}
</style>
