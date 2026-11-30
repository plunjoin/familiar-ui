<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { ToastStack } from 'familiar-vue/toast-stack'
import type {
  ToastStackAction,
  ToastStackDismiss,
  ToastStackPalette,
} from 'familiar-vue/toast-stack'
import { theme } from '../composables/theme'

const peek = ref(14)
const gap = ref(10)
const corner = ref(20)
const width = ref(300)
const run = ref(0)
const event = ref('—')

const palette = computed<ToastStackPalette>(() => (theme.value === 'light'
  ? { ink: '#1c1c1e', slab: '#fbfaf7', accent: '#3f7226' }
  : { ink: '#f2f2ef', slab: '#242529', accent: '#b8e986' }))

function onDismiss(payload: ToastStackDismiss) {
  event.value = `Dismissed · ${payload.toast.title}`
}

function onAction(payload: ToastStackAction) {
  event.value = `Action · ${payload.toast.action ?? '—'}`
}

function reset() {
  run.value += 1
  event.value = 'Three toasts again'
}
</script>

<template>
  <LabSection
    id="toast-stack"
    index="11"
    title="Toast Stack"
    package-name="toast-stack"
    description="Three toasts gathered at the edge, the two behind peeking out above the front one. Point at the stack and they spring apart into a list; dismiss one and the next rises in at the front, so it never runs out. Press Retry on the declined payment and that same toast turns into the payment going through, in place."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="toast-stage">
        <ToastStack
          :key="run"
          :peek="peek"
          :gap="gap"
          :corner="corner"
          :width="width"
          :palette="palette"
          @dismiss="onDismiss"
          @action="onAction"
        />
        <p class="toast-note">
          Point at the stack to fan it out. Dismiss one and a fresh toast rises in front.
        </p>
        <p class="toast-event">Last event: <span>{{ event }}</span></p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Toast stack controls</p>

      <label class="control">
        <span class="control-head"><span>Peek</span><output>{{ peek }}px</output></span>
        <input v-model.number="peek" type="range" min="6" max="24" step="1" aria-label="Tucked peek" />
      </label>

      <label class="control">
        <span class="control-head"><span>Gap</span><output>{{ gap }}px</output></span>
        <input v-model.number="gap" type="range" min="4" max="18" step="1" aria-label="Gap when open" />
      </label>

      <label class="control">
        <span class="control-head"><span>Corner</span><output>{{ corner }}px</output></span>
        <input v-model.number="corner" type="range" min="0" max="28" step="1" aria-label="Toast corner radius" />
      </label>

      <label class="control">
        <span class="control-head"><span>Width</span><output>{{ width }}px</output></span>
        <input v-model.number="width" type="range" min="230" max="360" step="2" aria-label="Stack width" />
      </label>

      <button type="button" class="button secondary toast-reset" @click="reset">Bring back three</button>

      <p class="lab-note">
        Dismiss a toast to watch the next one rise in from the pool. The inline action turns a
        toast into its resolved self in place. Reduced motion settles every spring immediately.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.toast-stage {
  display: flex;
  width: 100%;
  min-height: 340px;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 36px;
  border-radius: 18px;
  background:
    radial-gradient(circle at 60% 26%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 48%),
    linear-gradient(135deg, var(--surface-2), var(--surface-sunken));
}
.toast-note {
  max-width: 430px;
  margin: 0;
  color: var(--muted);
  font: 11px/1.5 var(--font-mono);
  text-align: center;
}
.toast-event {
  display: flex;
  gap: 8px;
  justify-content: center;
  margin: -12px 0 0;
  color: var(--muted);
  font: 11px/1.4 var(--font-mono);
}
.toast-event span { color: var(--text); }
.toast-reset { width: 100%; }
</style>
