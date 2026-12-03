<script setup lang="ts">
import { ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { ProgressRing } from 'familiar-vue/progress-ring'

const progress = ref(62)
</script>

<template>
  <LabSection
    id="progress-ring"
    index="23"
    title="ProgressRing"
    package-name="progress-ring"
    description="A compact SVG meter that inherits the page’s colour and clamps its value to 0–100."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="ring-stage">
        <div class="ring-meter" style="width: 84px; height: 84px; color: #2f6fd1">
          <ProgressRing :progress="progress" label="Upload progress" />
        </div>
        <label class="ring-label">
          Progress
          <input v-model.number="progress" type="range" min="0" max="100" />
        </label>
        <span>{{ progress }}%</span>
      </div>
    </template>
  </LabSection>
</template>

<style scoped>
.ring-stage { display: grid; gap: 12px; justify-items: center; }
.ring-label { display: grid; gap: 6px; font: 13px system-ui, sans-serif; }
</style>
