<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import { CardDeck } from 'familiar-vue/cards'
import type { CardDeckChange, CardMode } from 'familiar-vue/cards'

const modes: Array<{ id: CardMode; label: string; note: string }> = [
  { id: 'swap', label: 'Swap', note: 'press or fling the front card and it goes to the back' },
  { id: 'stack', label: 'Stack', note: 'the pile fans open when you reach it' },
  { id: 'carousel', label: 'Carousel', note: 'drag the ring; a card sinks under the pointer' },
  { id: 'swipe', label: 'Swipe', note: 'throw the top card and it comes back round behind' },
]

const mode = ref<CardMode>('swap')
const modeNote = computed(() => modes.find((item) => item.id === mode.value)?.note ?? '')
const auto = ref(false)
const every = ref(4)
const spread = ref(85)
const bounce = ref(5)
const scatter = ref(20)
const count = ref(5)
const orbit = ref(138)
const depth = ref(100)
const floatAmt = ref(15)
const sink = ref(50)
const fan = ref(50)
const corner = ref(16)
const front = ref('The bird')

function onChange(change: CardDeckChange) {
  const names = ['The bird', 'The meadow', 'The pool', 'The dune', 'The ridge']
  front.value = names[change.index] ?? front.value
}
</script>

<template>
  <LabSection
    id="cards"
    index="06"
    title="Card Deck"
    package-name="card-deck"
    description="Card swap, card stack, carousel and swipe deck as one component. Pick a mode: the same five pictures restack, fan open, turn on a ring, or get thrown off the top."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="deck-stage">
        <CardDeck
          :mode="mode"
          :auto="auto"
          :every="every"
          :spread="spread"
          :bounce="bounce"
          :scatter="scatter"
          :count="count"
          :orbit="orbit"
          :depth="depth"
          :float="floatAmt"
          :sink="sink"
          :fan="fan"
          :corner="corner"
          @change="onChange"
        />
      </div>
      <p class="deck-front">In front: {{ front }}</p>
    </template>

    <template #controls>
      <p class="panel-label">Deck controls</p>

      <div class="control">
        <div class="control-head"><span>Mode</span><output>{{ mode }}</output></div>
        <div class="segmented" role="group" aria-label="Deck mode">
          <button
            v-for="option in modes"
            :key="option.id"
            type="button"
            :aria-pressed="mode === option.id"
            @click="mode = option.id"
          >
            {{ option.label }}
          </button>
        </div>
        <p class="deck-note">{{ modeNote }}</p>
      </div>

      <template v-if="mode === 'swap'">
        <div class="switch-row">
          <span>Auto</span>
          <input v-model="auto" type="checkbox" aria-label="Swap automatically" />
        </div>
        <label class="control">
          <span class="control-head"><span>Every</span><output>{{ every.toFixed(1) }}s</output></span>
          <input v-model.number="every" type="range" min="1.5" max="8" step="0.5" :disabled="!auto" />
        </label>
      </template>

      <template v-else-if="mode === 'stack'">
        <label class="control">
          <span class="control-head"><span>Spread</span><output>{{ spread }}</output></span>
          <input v-model.number="spread" type="range" min="0" max="100" step="1" />
        </label>
        <label class="control">
          <span class="control-head"><span>Bounce</span><output>{{ bounce }}</output></span>
          <input v-model.number="bounce" type="range" min="0" max="100" step="1" />
        </label>
        <label class="control">
          <span class="control-head"><span>Scatter</span><output>{{ scatter }}</output></span>
          <input v-model.number="scatter" type="range" min="0" max="100" step="1" />
        </label>
        <label class="control">
          <span class="control-head"><span>Cards</span><output>{{ count }}</output></span>
          <input v-model.number="count" type="range" min="3" max="5" step="1" />
        </label>
      </template>

      <template v-else-if="mode === 'carousel'">
        <label class="control">
          <span class="control-head"><span>Orbit</span><output>{{ orbit }}px</output></span>
          <input v-model.number="orbit" type="range" min="80" max="170" step="1" />
        </label>
        <label class="control">
          <span class="control-head"><span>Depth</span><output>{{ depth }}</output></span>
          <input v-model.number="depth" type="range" min="0" max="150" step="1" />
        </label>
        <label class="control">
          <span class="control-head"><span>Float</span><output>{{ floatAmt }}</output></span>
          <input v-model.number="floatAmt" type="range" min="0" max="100" step="1" />
        </label>
        <label class="control">
          <span class="control-head"><span>Sink</span><output>{{ sink }}</output></span>
          <input v-model.number="sink" type="range" min="0" max="100" step="1" />
        </label>
      </template>

      <template v-else>
        <label class="control">
          <span class="control-head"><span>Fan</span><output>{{ fan }}</output></span>
          <input v-model.number="fan" type="range" min="0" max="100" step="1" />
        </label>
      </template>

      <label class="control">
        <span class="control-head"><span>Corner</span><output>{{ corner }}px</output></span>
        <input v-model.number="corner" type="range" min="0" max="40" step="1" />
      </label>
    </template>
  </LabSection>
</template>

<style scoped>
.deck-stage {
  display: flex;
  min-height: 460px;
  align-items: center;
  justify-content: center;
}

.deck-front {
  margin: 8px 0 0;
  color: var(--muted);
  font: 11px/1.4 "SFMono-Regular", Consolas, monospace;
  text-align: center;
}

.deck-note {
  margin: 8px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.45;
}
</style>
