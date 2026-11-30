<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { CopyField } from 'familiar-vue/copy-field'
import type { CopyFieldCopied, CopyFieldPalette } from 'familiar-vue/copy-field'
import { theme } from '../composables/theme'

const view = ref<'code' | 'link'>('code')
const corner = ref(20)
const event = ref('—')

const palette = computed<CopyFieldPalette>(() => (theme.value === 'light'
  ? { ink: '#1c1c1e', slab: '#fbfaf7' }
  : { ink: '#f2f2ef', slab: '#242529' }))

function onCopied(payload: CopyFieldCopied) {
  event.value = `Copied ${payload.text.length} characters from the ${payload.view} view`
}
</script>

<template>
  <LabSection
    id="copy-field"
    index="14"
    title="Copy Field"
    package-name="copy-field"
    description="A snippet slab with a copy button. The code view is a hairline header over an eleven-line, syntax-coloured snippet; the link view is the published pill field. Pressing the copy glyph merges the icon's two pages into a drawn check and passes a sheen through the characters, left to right."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="copy-stage">
        <CopyField
          :view="view"
          :corner="corner"
          :palette="palette"
          @copied="onCopied"
        />
        <p class="copy-note">
          Press the glyph and the pages merge into a check while the sheen runs through the text.
        </p>
        <p class="copy-event">Last event: <span>{{ event }}</span></p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Copy field controls</p>

      <label class="control">
        <span class="control-head"><span>View</span><output>{{ view }}</output></span>
        <select v-model="view" aria-label="Which face the field shows">
          <option value="code">code</option>
          <option value="link">link</option>
        </select>
      </label>

      <label class="control">
        <span class="control-head"><span>Corner</span><output>{{ corner }}px</output></span>
        <input v-model.number="corner" type="range" min="4" max="28" step="1" aria-label="Stage corner radius" />
      </label>

      <p class="lab-note">
        The copy writes the whole snippet to the clipboard. Reduced motion shortens the icon's
        merge to a blink; the sheen still runs once.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.copy-stage {
  display: flex;
  width: 100%;
  min-height: 380px;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 36px;
  border-radius: 18px;
  background:
    radial-gradient(circle at 62% 22%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 48%),
    linear-gradient(135deg, var(--surface-2), var(--surface-sunken));
}
.copy-note {
  max-width: 430px;
  margin: 0;
  color: var(--muted);
  font: 11px/1.5 var(--font-mono);
  text-align: center;
}
.copy-event {
  display: flex;
  gap: 8px;
  justify-content: center;
  margin: -12px 0 0;
  color: var(--muted);
  font: 11px/1.4 var(--font-mono);
}
.copy-event span { color: var(--text); }
</style>
