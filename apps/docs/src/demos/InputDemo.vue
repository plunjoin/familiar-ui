<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import LabSection from '../components/LabSection.vue'
import { InputField } from 'familiar-vue/inputs'
import type { InputPalette, InputVariant } from 'familiar-vue/inputs'
import { theme } from '../composables/theme'

const VARIANTS: Array<{ id: InputVariant; label: string; note: string }> = [
  { id: 'label', label: 'Label', note: 'Focus lifts the label into the top edge; the top line parts under it.' },
  { id: 'password', label: 'Password', note: 'A clean field. Turn on Rules to fill the bar and tick off four checks as you type.' },
  { id: 'code', label: 'Code', note: 'Paste, autofill and backspace all work; a right code fuses the cells.' },
  { id: 'tags', label: 'Tags', note: 'Type, arrow the suggestions, Enter or comma lands a springy chip.' },
  { id: 'autocomplete', label: 'Autocomplete', note: 'The ending waits in grey. Tab takes it all, → one word, or press a word.' },
  { id: 'chat', label: 'Chat', note: 'Press the pill: it stretches into a box with attach, model and effort.' },
  { id: 'command', label: 'Command', note: 'The bar fuses with its button through the liquid goo, then slides back.' },
  { id: 'error', label: 'Error', note: 'A bad address turns the edge red, shakes once and unfolds the reason.' },
  { id: 'invite', label: 'Invite', note: 'Emails become chips; Invite flies them up into the member faces.' },
  { id: 'counter', label: 'Counter', note: 'Tap or hold the keys, drag and fling the digits — or double-click the number to type one.' },
  { id: 'search', label: 'Search', note: 'The lens never moves: the box grows around it into the field, then folds back when empty.' },
]

const variant = ref<InputVariant>('label')
const ball = ref(false)
const note = computed(() => {
  if (variant.value === 'search' && ball.value) {
    return 'The lens is a goo ball: drag it anywhere in the frame and the tail stretches behind; let go and it springs home.'
  }
  return VARIANTS.find((item) => item.id === variant.value)?.note ?? ''
})

const palette = computed<InputPalette>(() => (theme.value === 'light'
  ? { ink: '#1c1c1e', slab: '#fbfaf7', ground: '#f1f0ec', accent: '#3f7226' }
  : { ink: '#f2f2ef', slab: '#242529', ground: '#161619', accent: '#b8e986' }))

const text = ref<string | null>(null)
const list = ref<string[] | null>(null)
const model = computed<string | string[] | undefined>({
  // `null` leaves a variant uncontrolled, so its own defaults show (the
  // autocomplete draft, the tag and invite chips); once the user touches
  // it the value takes over.
  get: () => (variant.value === 'tags' || variant.value === 'invite'
    ? (list.value ?? undefined)
    : (text.value ?? undefined)),
  set: (value) => {
    if (Array.isArray(value)) list.value = value
    else if (typeof value === 'string') text.value = value
  },
})

watch(variant, () => {
  text.value = null
  list.value = null
})

/* ── per-variant knobs ─────────────────────────────────────────────── */
const corner = ref(20)
const minLength = ref(8)
const showRules = ref(false)
const codeLength = ref<4 | 6>(6)
const answer = ref<'Accept' | 'Reject'>('Accept')
const maxTags = ref(6)
const suggest = ref(true)
const delay = ref(500)
const stream = ref(45)
const attach = ref(true)
const modelMenu = ref(true)
const effort = ref(true)
const bridge = ref(3)
const edge = ref(22)
const bounce = ref(40)
const stagger = ref(70)
const follow = ref(true)
const give = ref(50)
const searchWidth = ref(270)

const secret = ref(false)
const showcase = ref(true)
</script>

<template>
  <LabSection
    id="inputs"
    index="08"
    title="Input Field"
    package-name="input-field"
    description="Eleven inputs from the block wall — the floating label, the password meter, the one-time code, tags, AI autocomplete, the prompt bar, the command bar, the form error, the invite card, the rolling counter and the search lens — merged into one component with one v-model and a variant switch."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="input-stage">
        <InputField
          v-model="model"
          class="input-demo"
          :variant="variant"
          :palette="palette"
          :corner="corner"
          :min-length="minLength"
          :show-rules="showRules"
          :length="codeLength"
          :answer="answer"
          :max-tags="maxTags"
          :suggest="suggest"
          :delay="delay"
          :stream="stream"
          :attach="attach"
          :model-menu="modelMenu"
          :effort="effort"
          :bridge="bridge"
          :edge="edge"
          :bounce="bounce"
          :stagger="stagger"
          :follow="follow"
          :give="give"
          :search-width="searchWidth"
          :ball="ball"
          :secret="secret"
          :showcase="showcase"
        />
        <p class="input-note">{{ note }}</p>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Input variant</p>

      <div class="control">
        <div class="control-head"><span>Variant</span><output>{{ variant }}</output></div>
        <div class="segmented" role="group" aria-label="Input variant">
          <button
            v-for="option in VARIANTS"
            :key="option.id"
            type="button"
            :aria-pressed="variant === option.id"
            @click="variant = option.id"
          >
            {{ option.label }}
          </button>
        </div>
      </div>

      <label v-if="variant !== 'invite' && variant !== 'search'" class="control">
        <span class="control-head"><span>Corner</span><output>{{ corner }}px</output></span>
        <input v-model.number="corner" type="range" min="0" max="28" step="1" aria-label="Corner radius" />
      </label>

      <template v-if="variant === 'label'">
        <label class="control">
          <span class="control-head"><span>Secret</span><output>{{ secret ? 'on' : 'off' }}</output></span>
          <input v-model="secret" type="checkbox" aria-label="Password field" />
        </label>
        <label class="control">
          <span class="control-head"><span>Showcase</span><output>{{ showcase ? 'on' : 'off' }}</output></span>
          <input v-model="showcase" type="checkbox" aria-label="Showcase mode" />
        </label>
      </template>

      <template v-else-if="variant === 'password'">
        <label class="control">
          <span class="control-head"><span>Show rules</span><output>{{ showRules ? 'on' : 'off' }}</output></span>
          <input v-model="showRules" type="checkbox" aria-label="Show password rules" />
        </label>
        <label v-if="showRules" class="control">
          <span class="control-head"><span>Length</span><output>{{ minLength }}</output></span>
          <input v-model.number="minLength" type="range" min="6" max="16" step="1" aria-label="Minimum length" />
        </label>
      </template>

      <template v-else-if="variant === 'code'">
        <label class="control">
          <span class="control-head"><span>Digits</span><output>{{ codeLength }}</output></span>
          <input v-model.number="codeLength" type="range" min="4" max="6" step="2" aria-label="Code length" />
        </label>
        <div class="control">
          <div class="control-head"><span>Full row</span><output>{{ answer }}</output></div>
          <div class="segmented" role="group" aria-label="Code answer">
            <button type="button" :aria-pressed="answer === 'Accept'" @click="answer = 'Accept'">Accept</button>
            <button type="button" :aria-pressed="answer === 'Reject'" @click="answer = 'Reject'">Reject</button>
          </div>
        </div>
      </template>

      <template v-else-if="variant === 'tags'">
        <label class="control">
          <span class="control-head"><span>Max</span><output>{{ maxTags }}</output></span>
          <input v-model.number="maxTags" type="range" min="3" max="10" step="1" aria-label="Maximum tags" />
        </label>
        <label class="control">
          <span class="control-head"><span>Suggest</span><output>{{ suggest ? 'on' : 'off' }}</output></span>
          <input v-model="suggest" type="checkbox" aria-label="Show suggestions" />
        </label>
      </template>

      <template v-else-if="variant === 'autocomplete'">
        <label class="control">
          <span class="control-head"><span>Pause</span><output>{{ delay }}ms</output></span>
          <input v-model.number="delay" type="range" min="150" max="1500" step="50" aria-label="Suggestion pause" />
        </label>
        <label class="control">
          <span class="control-head"><span>Stream</span><output>{{ stream }}ms</output></span>
          <input v-model.number="stream" type="range" min="0" max="150" step="5" aria-label="Word stream gap" />
        </label>
      </template>

      <template v-else-if="variant === 'chat'">
        <label class="control">
          <span class="control-head"><span>Attach</span><output>{{ attach ? 'on' : 'off' }}</output></span>
          <input v-model="attach" type="checkbox" aria-label="Attach button" />
        </label>
        <label class="control">
          <span class="control-head"><span>Model menu</span><output>{{ modelMenu ? 'on' : 'off' }}</output></span>
          <input v-model="modelMenu" type="checkbox" aria-label="Model menu" />
        </label>
        <label class="control">
          <span class="control-head"><span>Effort</span><output>{{ effort ? 'on' : 'off' }}</output></span>
          <input v-model="effort" type="checkbox" aria-label="Effort step" />
        </label>
      </template>

      <template v-else-if="variant === 'command'">
        <label class="control">
          <span class="control-head"><span>Bridge</span><output>{{ bridge }}px</output></span>
          <input v-model.number="bridge" type="range" min="1" max="12" step="1" aria-label="Goo bridge" />
        </label>
        <label class="control">
          <span class="control-head"><span>Edge</span><output>{{ edge }}</output></span>
          <input v-model.number="edge" type="range" min="12" max="30" step="1" aria-label="Goo edge" />
        </label>
      </template>

      <template v-else-if="variant === 'invite'">
        <label class="control">
          <span class="control-head"><span>Bounce</span><output>{{ bounce }}</output></span>
          <input v-model.number="bounce" type="range" min="0" max="100" step="5" aria-label="Chip bounce" />
        </label>
        <label class="control">
          <span class="control-head"><span>Stagger</span><output>{{ stagger }}ms</output></span>
          <input v-model.number="stagger" type="range" min="0" max="200" step="10" aria-label="Chip stagger" />
        </label>
      </template>

      <template v-else-if="variant === 'counter'">
        <label class="control">
          <span class="control-head"><span>Bounce</span><output>{{ bounce }}</output></span>
          <input v-model.number="bounce" type="range" min="0" max="100" step="5" aria-label="Digit spring" />
        </label>
        <label class="control">
          <span class="control-head"><span>Stagger</span><output>{{ stagger }}ms</output></span>
          <input v-model.number="stagger" type="range" min="0" max="120" step="5" aria-label="Digit stagger" />
        </label>
      </template>

      <template v-else-if="variant === 'search'">
        <label class="control">
          <span class="control-head"><span>Drag ball</span><output>{{ ball ? 'on' : 'off' }}</output></span>
          <input v-model="ball" type="checkbox" aria-label="Drag ball" />
        </label>
        <template v-if="!ball">
          <label class="control">
            <span class="control-head"><span>Follow cursor</span><output>{{ follow ? 'on' : 'off' }}</output></span>
            <input v-model="follow" type="checkbox" aria-label="Follow cursor" />
          </label>
          <label class="control">
            <span class="control-head"><span>Give</span><output>{{ give }}</output></span>
            <input v-model.number="give" type="range" min="0" max="100" step="5" aria-label="Magnetic lean" />
          </label>
        </template>
        <label class="control">
          <span class="control-head"><span>Width</span><output>{{ searchWidth }}px</output></span>
          <input v-model.number="searchWidth" type="range" min="200" max="360" step="10" aria-label="Open width" />
        </label>
      </template>

      <p class="lab-note">
        One component and one v-model drive all eleven variants. Text variants emit a
        string; Tags and Invite emit a string array. Autocomplete answers to Tab and
        →, the code field accepts paste and autofill, the counter takes a typed
        number on a double-click, and reduced motion settles every spring
        immediately.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.input-stage {
  display: flex;
  min-width: 320px;
  flex-direction: column;
  align-items: center;
  gap: 28px;
}

.input-demo {
  max-width: 100%;
}

.input-note {
  max-width: 460px;
  margin: 0;
  color: var(--muted);
  font: 11px/1.5 var(--font-mono);
  text-align: center;
}
</style>
