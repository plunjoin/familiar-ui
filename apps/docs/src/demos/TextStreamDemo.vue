<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { TextStream } from 'familiar-vue/text-stream'
import type { TextStreamCharset } from 'familiar-vue/text-stream'
import { CopyField } from 'familiar-vue/copy-field'

const CHARSETS: Array<{ id: TextStreamCharset; label: string }> = [
  { id: 'ascii', label: 'Ascii' },
  { id: 'blocks', label: 'Blocks' },
  { id: 'binary', label: 'Binary' },
  { id: 'matrix', label: 'Matrix' },
]

const PROMPTS = [
  {
    id: 'agent',
    label: 'How do agents run?',
    answer: `Agents run unattended against a repository, opening their own branches and reporting back when the work is done.

They are spawned per task, scoped to a single repo token, and metered per run — no seat required. Batch and background work suits them best: long jobs you do not want to sit and watch.`,
  },
  {
    id: 'sweep',
    label: 'How does this effect work?',
    answer: `A band of churning glyphs sweeps across the new text at the speed you set. Characters settle into the real answer behind the band, glowing as they cool.

The decode edge is torn apart row by row — each line carries its own fixed offset, so the ragged boundary stays put while the band moves past it.`,
  },
  {
    id: 'sse',
    label: 'What about real streams?',
    answer: `This demo fakes an SSE response on a timer, but the component does not care where chunks come from.

Point the text prop at whatever accumulates your tokens — a fetch reader, a websocket, an SDK callback — and the band sweeps each chunk as it lands.`,
  },
  {
    id: 'code',
    label: 'Show me the code',
    answer: `Point the text prop at whatever accumulates your tokens, and the band sweeps each chunk as it lands.

\`\`\`ts
import { TextStream } from 'familiar-vue/text-stream'

const output = ref('')

function onChunk(token: string) {
  output.value += token
}
\`\`\`

The component does not care where chunks come from — a fetch reader, a websocket, an SDK callback.`,
  },
]

const promptId = ref('agent')
const effect = ref<'plain' | 'ascii'>('plain')
const speed = ref(320)
const band = ref(16)
const turbulence = ref(0.5)
const charset = ref<TextStreamCharset>('ascii')
const glow = ref(2)
const flicker = ref(0.35)

const output = ref('')
const streaming = ref(false)
const decoding = ref(new Set<number>())

/* Each Send remounts the segments: a live band only ever sees its text
   grow, never shrink from the idle preview back to the first chunk. */
const run = ref(0)

/* The answer, cut at the markdown fences: prose rides the band, code
   renders as a copy-field slab. A fence still open mid-stream puts the
   growing tail into the code segment. */
interface Segment {
  kind: 'prose' | 'code'
  text: string
  file?: string
}

function splitSegments(source: string): Segment[] {
  const segments: Segment[] = []
  const opener = /```([a-zA-Z0-9]*)\n?/g
  let cursor = 0
  let match: RegExpExecArray | null
  while ((match = opener.exec(source))) {
    const prose = source.slice(cursor, match.index)
    if (prose) segments.push({ kind: 'prose', text: prose })
    const rest = source.slice(opener.lastIndex)
    const close = rest.indexOf('\n```')
    if (close === -1) {
      segments.push({
        kind: 'code',
        text: rest,
        file: match[1] ? `snippet.${match[1]}` : 'snippet',
      })
      return segments
    }
    segments.push({
      kind: 'code',
      text: rest.slice(0, close),
      file: match[1] ? `snippet.${match[1]}` : 'snippet',
    })
    cursor = opener.lastIndex + close + '\n```'.length
    opener.lastIndex = cursor
  }
  const tail = source.slice(cursor)
  if (tail) segments.push({ kind: 'prose', text: tail })
  return segments
}

const segments = computed<Segment[]>(() =>
  splitSegments(output.value || prompt.value.answer))

/* One band per prose segment; skip() lets every one of them finish. */
type TextStreamHandle = { skip: () => void }
const streams = ref<TextStreamHandle[]>([])

function setStream(el: unknown, index: number) {
  if (el) streams.value[index] = el as TextStreamHandle
}

function skip() {
  stopTimer()
  streaming.value = false
  for (const stream of streams.value) stream.skip()
}

let timer = 0

const prompt = computed(() => PROMPTS.find((item) => item.id === promptId.value) ?? PROMPTS[0]!)

/* Fake an SSE response: token-ish chunks land on an irregular cadence, the
 * way a real streaming API does, until the answer runs out. */
function send() {
  stopTimer()
  run.value += 1
  const answer = prompt.value.answer
  let cursor = 0
  output.value = ''
  decoding.value = new Set()
  streaming.value = true
  const step = () => {
    const take = 2 + Math.floor(Math.random() * 4)
    cursor = Math.min(answer.length, cursor + take)
    output.value = answer.slice(0, cursor)
    if (cursor >= answer.length) {
      stopTimer()
      streaming.value = false
    }
  }
  step()
  timer = window.setInterval(step, 45)
}

function stopTimer() {
  if (timer) window.clearInterval(timer)
  timer = 0
}

onBeforeUnmount(stopTimer)
</script>

<template>
  <LabSection
    id="text-stream"
    index="14"
    title="Text Stream"
    package-name="text-stream"
    description="Streaming text the way a conversation arrives. By default it reads like a normal chat stream — characters wait in a ghost ink, then commit — and the ascii effect swaps in the band of churning glyphs."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="asx-stage">
        <div class="asx-panel">
          <div class="asx-prompt-row">
            <button
              v-for="item in PROMPTS"
              :key="item.id"
              type="button"
              class="asx-prompt"
              :class="{ 'is-active': item.id === promptId }"
              :disabled="streaming"
              @click="promptId = item.id"
            >{{ item.label }}</button>
          </div>

          <p class="asx-question">{{ prompt.label }}</p>

          <div class="asx-answer">
            <template v-for="(seg, si) in segments" :key="`${run}-${si}`">
            <TextStream
              v-if="seg.kind === 'prose'"
              :ref="(el) => setStream(el, si)"
              class="asx-text"
              :text="seg.text"
              :effect="effect"
              :speed="speed"
              :band="band"
              :turbulence="turbulence"
              :charset="charset"
              :glow="glow"
              :flicker="flicker"
              @start="decoding.add(si)"
              @settled="decoding.delete(si)"
            />
            <CopyField
              v-else
              fit
              highlight
              view="code"
              class="asx-code"
              :text="seg.text"
              :file="seg.file"
              :width="480"
            />
          </template>
        </div>

          <div class="asx-foot">
            <span>{{ streaming || decoding.size > 0 ? 'Streaming…' : output ? 'Settled' : 'Idle' }}</span>
            <button type="button" class="asx-send" :disabled="streaming" @click="send">Send</button>
          </div>
        </div>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Stream controls</p>

      <label class="control">
        <span class="control-head"><span>Effect</span><output>{{ effect }}</output></span>
        <select v-model="effect" aria-label="Which reveal the sweep performs">
          <option value="plain">plain</option>
          <option value="ascii">ascii</option>
        </select>
      </label>

      <label class="control">
        <span class="control-head"><span>Speed</span><output>{{ speed }} cps</output></span>
        <input v-model.number="speed" type="range" min="60" max="900" step="20" aria-label="Sweep speed" />
      </label>

      <label class="control">
        <span class="control-head"><span>Band</span><output>{{ band }} chars</output></span>
        <input v-model.number="band" type="range" min="4" max="48" step="1" aria-label="Band width" />
      </label>

      <label class="control" :class="{ 'is-off': effect === 'plain' }">
        <span class="control-head"><span>Turbulence</span><output>{{ turbulence.toFixed(2) }}</output></span>
        <input v-model.number="turbulence" type="range" min="0" max="1" step="0.05" aria-label="Edge turbulence" :disabled="effect === 'plain'" />
      </label>

      <label class="control" :class="{ 'is-off': effect === 'plain' }">
        <span class="control-head"><span>Charset</span><output>{{ charset }}</output></span>
        <select v-model="charset" aria-label="Glyph ramp" :disabled="effect === 'plain'">
          <option v-for="option in CHARSETS" :key="option.id" :value="option.id">{{ option.label }}</option>
        </select>
      </label>

      <label class="control" :class="{ 'is-off': effect === 'plain' }">
        <span class="control-head"><span>Glow</span><output>{{ glow.toFixed(1) }}</output></span>
        <input v-model.number="glow" type="range" min="0" max="2" step="0.1" aria-label="Phosphor glow" :disabled="effect === 'plain'" />
      </label>

      <label class="control" :class="{ 'is-off': effect === 'plain' }">
        <span class="control-head"><span>Flicker</span><output>{{ flicker.toFixed(2) }}</output></span>
        <input v-model.number="flicker" type="range" min="0" max="1" step="0.05" aria-label="Churn flicker" :disabled="effect === 'plain'" />
      </label>

      <button type="button" class="button secondary" @click="skip">Skip the sweep</button>

      <p class="lab-note">
        <strong>Send</strong> fakes an SSE response on a 45&nbsp;ms timer. In the plain effect
        incoming characters wait in a ghost ink before committing; the ascii effect swaps in the
        band of churning glyphs. Text the component mounts with renders as already-decoded
        history, and reduced motion settles every sweep in one frame.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.asx-stage {
  display: flex;
  width: 100%;
  justify-content: center;
}

.asx-panel {
  width: min(560px, 100%);
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 22px;
  border-radius: 22px;
  background: var(--lab-card, #101318);
  color: var(--lab-ink, #e7ecf3);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.3), inset 0 0 0 1px var(--lab-line, rgba(255, 255, 255, 0.09));
}

.asx-prompt-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.asx-prompt {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--lab-line, rgba(255, 255, 255, 0.09));
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}

.asx-prompt.is-active {
  background: rgba(74, 222, 128, 0.12);
  border-color: rgba(74, 222, 128, 0.45);
}

.asx-prompt:disabled {
  opacity: 0.45;
  cursor: default;
}

.asx-question {
  margin: 0;
  font-weight: 600;
}

.asx-answer {
  min-height: 150px;
  border-radius: 14px;
  padding: 14px 16px;
  background: rgba(0, 0, 0, 0.28);
  font-size: 14px;
  line-height: 1.65;
}

.asx-code {
  margin: 10px auto;
}

.control.is-off {
  opacity: 0.4;
}

.asx-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  opacity: 0.7;
}

.asx-send {
  padding: 8px 18px;
  border-radius: 999px;
  border: none;
  background: #4ade80;
  color: #08130b;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.asx-send:disabled {
  opacity: 0.45;
  cursor: default;
}
</style>