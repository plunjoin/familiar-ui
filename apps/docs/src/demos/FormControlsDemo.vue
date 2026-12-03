<script setup lang="ts">
import { ref } from 'vue'
import { ButtonGroup, CheckboxGroup, SearchField } from 'familiar-vue/forms'

const query = ref('')
const loading = ref(false)
const selected = ref(['works', 'joined'])
const saved = ref('')

let timer: ReturnType<typeof setTimeout> | undefined

function search(value: string) {
  query.value = value
  loading.value = Boolean(value.trim())
  window.clearTimeout(timer)
  timer = window.setTimeout(() => { loading.value = false }, 700)
}
</script>

<template>
  <div class="demo-shell">
    <div class="demo-block">
      <p class="demo-label">SearchField</p>
      <SearchField
        :model-value="query"
        placeholder="Search people"
        aria-label="Search people"
        :loading="loading"
        @update:model-value="search"
      />
    </div>

    <div class="demo-block">
      <p class="demo-label">CheckboxGroup</p>
      <CheckboxGroup
        v-model="selected"
        aria-label="Profile visibility"
        :options="[
          { value: 'works', label: 'Show works' },
          { value: 'favorites', label: 'Show favorites' },
          { value: 'bio', label: 'Show bio and website' },
          { value: 'joined', label: 'Show join date' },
        ]"
      />
    </div>

    <div class="demo-block">
      <p class="demo-label">ButtonGroup</p>
      <ButtonGroup aria-label="Account actions">
        <button type="button" class="demo-primary" @click="saved = 'Profile saved'">Edit profile</button>
        <button type="button" class="demo-secondary" @click="saved = 'Cover editor opened'">Edit cover</button>
        <button type="button" class="demo-tertiary" @click="saved = 'Signed out'">Sign out</button>
      </ButtonGroup>
      <p v-if="saved" class="demo-status" role="status">{{ saved }}</p>
    </div>
  </div>
</template>

<style scoped>
.demo-shell {
  display: grid;
  gap: 22px;
  width: min(560px, 100%);
  padding: 22px;
  border: 1px solid #e8e3da;
  border-radius: 18px;
  background: #faf9f6;
  color: #1e1c19;
}
.demo-block { display: grid; gap: 8px; }
.demo-label { margin: 0; color: #8c857a; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; }
button { height: 38px; padding: 0 18px; border-radius: 999px; font-size: 13px; font-weight: 600; cursor: pointer; }
.demo-primary { border: 1px solid transparent; background: #1e1c19; color: #fff; }
.demo-secondary { border: 1px solid #e4dfd6; background: #fff; color: #1e1c19; }
.demo-tertiary { border: 0; background: transparent; color: #938c81; }
.demo-status { margin: 0; color: #6379db; font-size: 12px; }
</style>
