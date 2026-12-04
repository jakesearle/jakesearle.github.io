<template>
  <div class="address-search">
    <UiInput
      v-model="query"
      type="text"
      size="lg"
      class="input-box"
      placeholder="Enter address..."
      @input="onInput"
      @keydown.down="highlightNext"
      @keydown.up="highlightPrev"
      @keydown.enter.prevent="selectHighlighted"
    />

    <ul v-if="suggestions.length && showSuggestions" class="suggestions">
      <li
        v-for="(suggestion, index) in suggestions"
        :key="suggestion.place_id"
        :class="{ highlighted: index === highlightedIndex }"
        @click="selectSuggestion(suggestion)"
      >
        {{ suggestion.display_name }}
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { UiInput } from '../ui';

const query = ref('');
const suggestions = ref([]);
const showSuggestions = ref(false);
const highlightedIndex = ref(-1);
let controller = null;
let debounceTimeout = null;

const emit = defineEmits(['select']);

const onInput = () => {
  if (debounceTimeout) clearTimeout(debounceTimeout);

  debounceTimeout = setTimeout(() => {
    fetchSuggestions();
  }, 500);
};

const fetchSuggestions = async () => {
  if (query.value.length < 3) {
    suggestions.value = [];
    showSuggestions.value = false;
    return;
  }

  if (controller) controller.abort();
  controller = new AbortController();

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query.value
      )}&addressdetails=1&limit=5`,
      {
        headers: { 'Accept-Language': 'en' },
        signal: controller.signal,
      }
    );

    if (!res.ok) throw new Error('Failed to fetch suggestions');

    const data = await res.json();
    suggestions.value = data;
    showSuggestions.value = true;
    highlightedIndex.value = -1;
  } catch (err) {
    if (err.name !== 'AbortError') console.error('Search error:', err);
  }
};

const selectSuggestion = (suggestion) => {
  query.value = suggestion.display_name;
  suggestions.value = [];
  showSuggestions.value = false;
  highlightedIndex.value = -1;
  emit('select', suggestion);
};

const highlightNext = () => {
  if (highlightedIndex.value < suggestions.value.length - 1) {
    highlightedIndex.value++;
  }
};

const highlightPrev = () => {
  if (highlightedIndex.value > 0) {
    highlightedIndex.value--;
  }
};

const selectHighlighted = () => {
  if (highlightedIndex.value >= 0) {
    selectSuggestion(suggestions.value[highlightedIndex.value]);
  }
};

watch(query, () => {
  showSuggestions.value = true;
});
</script>

<style scoped>
.address-search {
  position: relative;
  width: 100%;
  max-width: 600px;
}

.input-box {
  width: 100%;
}

.suggestions {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  z-index: 1000;
  max-height: 240px;
  overflow-y: auto;
  background-color: var(--ui-surface-raised);
  border: 1px solid var(--vp-c-divider);
  border-radius: var(--ui-radius);
  box-shadow: var(--ui-shadow);
  margin-top: 4px;
  padding: 4px;
  list-style: none;
}

.suggestions li {
  padding: 8px 10px;
  border-radius: var(--ui-radius-sm);
  font-size: 0.9rem;
  cursor: pointer;
  color: var(--vp-c-text-1);
}

.suggestions li:hover,
.suggestions li.highlighted {
  background-color: var(--vp-c-default-soft);
  color: var(--vp-c-text-1);
}
</style>
