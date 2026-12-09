<script setup lang="ts">
import { computed, ref } from 'vue'
import LabSection from '../components/LabSection.vue'
import {
  ChatMessage,
  DialogFooter,
  MasonryGrid,
  PillGroup,
  SafeImage,
  SkeletonGrid,
} from 'familiar-vue/layout'
import type { MasonryBreakpoint, MasonryItem } from 'familiar-vue/layout'

const columns = ref(3)
const loading = ref(false)
const loaded = ref(6)
const broken = ref(false)

const ratios = ['4 / 5', '1 / 1', '3 / 4', '4 / 3', '1 / 2', '16 / 10']
const tiles = ['#e8e2d6', '#dfe6e2', '#e6e0ea', '#efe3d6', '#dde4ec', '#e8dede']

const breakpoints = computed<MasonryBreakpoint[]>(() => [
  { max: 900, columns: 2 },
  { max: 560, columns: 1, gap: 12 },
])

interface DemoTile extends MasonryItem {
  tint: string
}

/* The wall is built once and then grows. Appending a card must never move
   the cards already on screen — that is the whole point of the layout. */
const items = computed<DemoTile[]>(() =>
  Array.from({ length: loaded.value }, (_, index) => ({
    id: `tile-${index}`,
    ratio: ratios[index % ratios.length],
    tint: tiles[index % tiles.length],
  })),
)

function loadMore() {
  if (loaded.value >= 12) return
  loaded.value += 3
}

/* The slot hands back the generic item type, so the demo reads its own
   fields through small helpers rather than casting in the template. */
function tintOf(item: MasonryItem): string {
  return typeof item.tint === 'string' ? item.tint : '#e8e2d6'
}

function labelOf(item: MasonryItem): string {
  return String(item.id).slice(-2)
}
</script>

<template>
  <LabSection
    id="layout"
    index="19"
    title="Layout primitives"
    package-name="layout"
    description="The pieces a page is built from: a waterfall that keeps its cards where they are when more arrive, the loading twin that shares its shape, centred tag pills, a chat row that knows whose turn it is, an image that fails gracefully, and a dialog footer that keeps the corner."
    source-url="https://github.com"
  >
    <template #stage>
      <div class="layout-stage">
        <div class="layout-wall">
          <SkeletonGrid
            v-if="loading"
            :columns="columns"
            :count="6"
            :breakpoints="breakpoints"
            class-name="layout-masonry"
          />
          <MasonryGrid
            v-else
            :items="items"
            :columns="columns"
            :breakpoints="breakpoints"
            class-name="layout-masonry"
          >
            <template #card="{ item }">
              <figure class="layout-card">
                <div class="layout-card-media" :style="{ background: tintOf(item) }">
                  <SafeImage
                    :src="broken ? '/missing-cover.png' : undefined"
                    fallback="music"
                    alt="Cover art"
                    class-name="layout-card-safe"
                  />
                </div>
                <figcaption class="layout-card-caption">Card {{ labelOf(item) }}</figcaption>
              </figure>
            </template>
          </MasonryGrid>
        </div>

        <div class="layout-side">
          <div class="layout-block">
            <p class="layout-label">PillGroup</p>
            <PillGroup align="center" class-name="layout-pills" label="Work tags">
              <span class="layout-pill">#poster</span>
              <span class="layout-pill">#ink</span>
            </PillGroup>
          </div>

          <div class="layout-block">
            <p class="layout-label">ChatMessage</p>
            <div class="layout-chat">
              <ChatMessage role="assistant" name="小o" detail="Creative partner">
                <p>Here is a first idea for the cover.</p>
              </ChatMessage>
              <ChatMessage role="user" name="You">
                <p>Warmer, and please keep it quiet.</p>
              </ChatMessage>
            </div>
          </div>

          <div class="layout-block">
            <p class="layout-label">DialogFooter</p>
            <div class="layout-dialog">
              <div class="layout-dialog-body">
                <strong>Edit work details</strong>
                <p>The footer keeps the dialog's bottom corner.</p>
              </div>
              <DialogFooter class-name="layout-footer">
                <button type="button">Cancel</button>
                <button type="button" class="is-primary">Save</button>
              </DialogFooter>
            </div>
          </div>
        </div>
      </div>
    </template>

    <template #controls>
      <p class="panel-label">Layout controls</p>

      <label class="layout-control">
        <span>Columns</span>
        <input v-model.number="columns" type="range" min="2" max="4" step="1" aria-label="Masonry column count" />
        <output>{{ columns }}</output>
      </label>

      <div class="layout-switch">
        <span>Loading state</span>
        <input v-model="loading" type="checkbox" aria-label="Show the loading state" />
      </div>

      <div class="layout-switch">
        <span>Broken cover art</span>
        <input v-model="broken" type="checkbox" aria-label="Show a cover that fails to load" />
      </div>

      <button type="button" class="layout-more" @click="loadMore">Load three more</button>

      <p class="layout-note">
        The wall is filled once and then grown. Loading more appends cards to the
        shortest column; the cards already on screen keep their position, because
        the placement is remembered rather than recomputed.
      </p>
      <p class="layout-note">
        <strong>SafeImage</strong> never shows a broken glyph: a missing source
        falls back to a drawn placeholder. <strong>DialogFooter</strong> rounds
        its own bottom corners, so a tinted footer never squares off a rounded
        modal.
      </p>
    </template>
  </LabSection>
</template>

<style scoped>
.layout-stage {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 20px;
  width: 100%;
}
.layout-wall { min-width: 0; }
.layout-masonry { --fv-layout-gap: 12px; }

.layout-card {
  margin: 0;
  overflow: hidden;
  border-radius: 14px;
  background: #faf9f6;
  box-shadow: 0 10px 30px -26px rgba(24, 21, 16, 0.8);
}
.layout-card-media {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
}
.layout-card-safe { position: absolute; inset: 0; }
.layout-card-caption {
  padding: 9px 11px;
  color: #6f675d;
  font-size: 11.5px;
}

.layout-side { display: grid; gap: 18px; align-content: start; }
.layout-block { display: grid; gap: 9px; }
.layout-label {
  margin: 0;
  color: #8c857a;
  font-size: 10.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.layout-pills { gap: 6px; }
.layout-pill {
  padding: 3px 10px;
  border-radius: 999px;
  background: #efe9df;
  color: #4f473c;
  font-size: 11.5px;
}

.layout-chat { display: grid; gap: 12px; }
.layout-chat p { margin: 0; font-size: 12.5px; line-height: 1.6; }

.layout-dialog {
  overflow: hidden;
  border: 1px solid #e6e0d6;
  border-radius: 16px;
  background: #fff;
}
.layout-dialog-body { padding: 14px 16px; }
.layout-dialog-body strong { font-size: 13px; }
.layout-dialog-body p { margin: 6px 0 0; color: #857d72; font-size: 11.5px; }
.layout-footer {
  --fv-dialog-footer-bg: #fcfdff;
  --fv-dialog-footer-line: #e8e3da;
  --fv-dialog-footer-padding: 12px 16px;
  --fv-dialog-footer-radius: 0 0 16px 16px;
  justify-content: flex-end;
}
.layout-footer button {
  border: 1px solid #e4dfd6;
  border-radius: 999px;
  padding: 6px 14px;
  background: #fff;
  color: #1e1c19;
  font-size: 12px;
  cursor: pointer;
}
.layout-footer button.is-primary {
  border-color: transparent;
  background: #1e1c19;
  color: #fff;
}

.layout-control,
.layout-switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--muted);
  font-size: 12px;
}
.layout-control input { flex: 1; }
.layout-more {
  border: 1px solid #e4dfd6;
  border-radius: 999px;
  padding: 7px 15px;
  background: #fff;
  color: #1e1c19;
  font-size: 12px;
  cursor: pointer;
}
.layout-note {
  margin: 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
}

@media (max-width: 860px) {
  .layout-stage { grid-template-columns: 1fr; }
}
</style>
