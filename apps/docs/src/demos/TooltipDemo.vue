<script setup lang="ts">
import { ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { Tooltip } from 'familiar-vue/tooltip'

const page = ref('rooms')
</script>

<template>
  <LabSection
    id="tooltip"
    index="20"
    title="Tooltip"
    package-name="tooltip"
    description="One host for the page. Any element carrying a data-tip attribute shows that text on hover, and at once when it receives keyboard focus."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="tooltip-stage">
        <Tooltip :path="page" />
        <button type="button" data-tip="Rename this room">Rename</button>
        <button type="button" data-tip="Move it to another floor">Move</button>
        <button type="button" @click="page = page === 'rooms' ? 'floors' : 'rooms'">
          Change page ({{ page }})
        </button>
      </div>
    </template>
  </LabSection>
</template>

<style scoped>
.tooltip-stage { display: flex; flex-wrap: wrap; gap: 10px; }
.tooltip-stage button {
  border: 1px solid rgba(23, 24, 26, 0.16);
  border-radius: 999px;
  padding: 8px 14px;
  background: transparent;
  cursor: pointer;
}
</style>
