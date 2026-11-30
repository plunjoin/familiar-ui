<script setup lang="ts">
import { ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { Select } from 'familiar-vue/select'
import type { SelectOption } from 'familiar-vue/select'

const voice = ref('alto')
const voices: SelectOption[] = [
  { value: 'soprano', label: 'Soprano' },
  { value: 'alto', label: 'Alto' },
  { value: 'tenor', label: 'Tenor' },
  { value: 'bass', label: 'Bass', disabled: true },
]
</script>

<template>
  <LabSection
    id="select"
    index="19"
    title="Select"
    package-name="select"
    description="A combobox button with a floating listbox. Arrows move through the options, typing finds one, and the list opens upward when there is no room below."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="select-stage">
        <Select v-model="voice" :options="voices" aria-label="Voice" />
        <p class="select-note">Selected: <span>{{ voice }}</span></p>
      </div>
    </template>
  </LabSection>
</template>

<style scoped>
.select-stage { display: grid; gap: 14px; justify-items: start; }
.select-note span { font-weight: 650; }
</style>
