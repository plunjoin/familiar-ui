<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  shallowRef,
  useId,
  watch,
  type CSSProperties,
} from 'vue'
import { gooeyKey } from './context'
import {
  BINARIZE,
  gooIntercept,
  insetBandIn,
  insetBlurIn,
  insetOffsetIn,
  outerBlurIn,
  outerFinalIn,
  outerOffsetIn,
} from './engine/filter'
import { ObserveEngine } from './engine/observer'
import { parseShadow } from './engine/shadow'
import { createImageMeltRegistry } from '../../internal/melt/engine'
import ImageMeltLayer from './ImageMeltLayer.vue'
import type { LiquidProps } from './types'

defineOptions({ name: 'Liquid' })

const props = withDefaults(defineProps<LiquidProps>(), {
  blur: 6,
  contrast: 18,
  fill: '#fff',
  filterPadding: 24,
  waviness: 0,
  wavinessFreq: 0.018,
})

const groupEl = ref<HTMLDivElement | null>(null)
/** Plain-DOM portal targets; items append SVG nodes to these directly. */
const portal = shallowRef<SVGGElement | null>(null)
const meltPortal = shallowRef<SVGGElement | null>(null)
const size = ref({ w: 0, h: 0 })

const filterId = `gooey-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

// One engine per group; it owns the shared observed-item loop and sleeps when
// nothing moves. Items register/unregister themselves.
const engine = new ObserveEngine(() => groupEl.value)
engine.gooBlur = props.blur
watch(
  () => props.blur,
  blur => {
    engine.gooBlur = blur
  },
)

// Pairwise image-melt items (effect="melt") register here; ImageMeltLayer
// consumes the registry and paints the pair.
const imageMelt = createImageMeltRegistry()

provide(gooeyKey, {
  portal,
  meltPortal,
  getGroup: () => groupEl.value,
  engine,
  imageMelt,
})

let ro: ResizeObserver | null = null
onMounted(() => {
  const el = groupEl.value
  if (!el) return
  const measure = () => {
    const w = el.offsetWidth
    const h = el.offsetHeight
    if (w !== size.value.w || h !== size.value.h) size.value = { w, h }
  }
  measure()
  ro = new ResizeObserver(measure)
  ro.observe(el)
})

onBeforeUnmount(() => {
  ro?.disconnect()
  ro = null
  engine.dispose()
})

const shadows = computed(() => parseShadow(props.shadow))

// The heavy blurred outer shadows use CSS drop-shadow() on the SVG element
// (GPU-composited); spread rings and inset layers stay as SVG passes because
// CSS cannot express them. Identical split to upstream.
const svgShadows = computed(() => shadows.value.filter(s => s.inset || s.spread !== 0))

const cssShadowFilter = computed(() =>
  shadows.value
    .filter(s => !s.inset && s.spread === 0)
    .map(s => `drop-shadow(${s.x}px ${s.y}px ${s.blur}px ${s.color})`)
    .join(' '),
)

const shadowExtent = computed(() =>
  svgShadows.value.reduce(
    (m, s) =>
      Math.max(m, Math.max(Math.abs(s.x), Math.abs(s.y)) + s.blur * 1.5 + Math.max(0, s.spread)),
    0,
  ),
)

const pad = computed(() =>
  Math.ceil(props.blur * 3 + shadowExtent.value + props.filterPadding),
)

const outerShadows = computed(() =>
  svgShadows.value
    .map((s, i) => ({ s, i }))
    .filter(entry => !entry.s.inset)
    .reverse(),
)

const insetShadows = computed(() =>
  svgShadows.value.map((s, i) => ({ s, i })).filter(entry => entry.s.inset),
)

const needsBin = computed(() => svgShadows.value.some(s => s.inset || s.spread !== 0))
const wavy = computed(() => props.waviness > 0)
const intercept = computed(() => gooIntercept(props.contrast))
const customFilter = computed(() => props.filter)

const svgStyle = computed<CSSProperties>(() => ({
  position: 'absolute',
  inset: '0',
  width: '100%',
  height: '100%',
  overflow: 'visible',
  pointerEvents: 'none',
  zIndex: -1,
  filter: cssShadowFilter.value || undefined,
  willChange: 'filter, transform',
}))

const overlayStyle = {
  position: 'absolute',
  inset: '0',
  width: '100%',
  height: '100%',
  overflow: 'visible',
  pointerEvents: 'none',
  zIndex: 9999,
} as const
</script>

<template>
  <div ref="groupEl" style="position: relative; isolation: isolate">
    <!-- Silhouette layer: the goo filter + shadow chain run on SVG content,
         never as a CSS url() filter on HTML, so WebKit renders it correctly.
         zIndex -1 inside the isolated group paints it above the group's own
         background but below every child. -->
    <svg aria-hidden="true" focusable="false" data-gooey-svg="" :style="svgStyle">
      <defs>
        <filter
          v-if="customFilter"
          :id="filterId"
          filterUnits="userSpaceOnUse"
          :x="-pad"
          :y="-pad"
          :width="size.w + pad * 2"
          :height="size.h + pad * 2"
          color-interpolation-filters="sRGB"
          v-html="customFilter"
        />
        <filter
          v-else
          :id="filterId"
          filterUnits="userSpaceOnUse"
          :x="-pad"
          :y="-pad"
          :width="size.w + pad * 2"
          :height="size.h + pad * 2"
          color-interpolation-filters="sRGB"
        >
          <feGaussianBlur in="SourceGraphic" :stdDeviation="blur" result="blur" />
          <feColorMatrix
            in="blur"
            type="matrix"
            :values="`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${contrast} ${intercept}`"
            result="goo"
          />
          <feComposite
            in="SourceGraphic"
            in2="goo"
            operator="atop"
            :result="wavy ? 'shape-raw' : 'shape'"
          />
          <!-- The liquid boundary itself undulates; shadows consume the
               displaced `shape`, so they hug the wavy edge exactly. -->
          <template v-if="wavy">
            <feTurbulence
              type="fractalNoise"
              :baseFrequency="wavinessFreq"
              numOctaves="2"
              seed="7"
              result="wave-noise"
            />
            <feDisplacementMap
              in="shape-raw"
              in2="wave-noise"
              :scale="waviness * 2"
              xChannelSelector="R"
              yChannelSelector="G"
              result="shape"
            />
          </template>
          <!-- Binarized silhouette, computed once and shared by every pass
               that needs it (spread and inset). -->
          <feColorMatrix v-if="needsBin" in="shape" type="matrix" :values="BINARIZE" result="bin" />

          <template v-for="(s, i) in svgShadows" :key="i">
            <template v-if="s.inset">
              <feMorphology
                v-if="s.spread !== 0"
                in="bin"
                :operator="s.spread > 0 ? 'erode' : 'dilate'"
                :radius="Math.abs(s.spread)"
                :result="`s${i}-er`"
              />
              <feOffset
                v-if="s.x !== 0 || s.y !== 0"
                :in="insetOffsetIn(i, s)"
                :dx="s.x"
                :dy="s.y"
                :result="`s${i}-o`"
              />
              <feGaussianBlur
                v-if="s.blur > 0"
                :in="insetBlurIn(i, s)"
                :stdDeviation="s.blur / 2"
                :result="`s${i}-b`"
              />
              <feComposite
                in="bin"
                :in2="insetBandIn(i, s)"
                operator="out"
                :result="`s${i}-band`"
              />
              <feFlood :flood-color="s.color" :result="`s${i}-c`" />
              <feComposite
                :in="`s${i}-c`"
                :in2="`s${i}-band`"
                operator="in"
                :result="`s${i}`"
              />
            </template>
            <template v-else>
              <feMorphology
                v-if="s.spread !== 0"
                in="bin"
                :operator="s.spread > 0 ? 'dilate' : 'erode'"
                :radius="Math.abs(s.spread)"
                :result="`s${i}-sp`"
              />
              <feGaussianBlur
                v-if="s.blur > 0"
                :in="outerBlurIn(i, s)"
                :stdDeviation="s.blur / 2"
                :result="`s${i}-b`"
              />
              <feOffset
                v-if="s.x !== 0 || s.y !== 0"
                :in="outerOffsetIn(i, s)"
                :dx="s.x"
                :dy="s.y"
                :result="`s${i}-o`"
              />
              <feFlood :flood-color="s.color" :result="`s${i}-c`" />
              <feComposite
                :in="`s${i}-c`"
                :in2="outerFinalIn(i, s)"
                operator="in"
                :result="`s${i}`"
              />
            </template>
          </template>

          <feMerge v-if="svgShadows.length > 0">
            <!-- CSS paints the first outer shadow on top; inset passes paint
                 ABOVE the shape, inside the liquid edge. -->
            <feMergeNode v-for="entry in outerShadows" :key="`o${entry.i}`" :in="`s${entry.i}`" />
            <feMergeNode in="shape" />
            <feMergeNode v-for="entry in insetShadows" :key="`i${entry.i}`" :in="`s${entry.i}`" />
          </feMerge>
        </filter>
      </defs>
      <g
        :id="`${filterId}-sil`"
        ref="portal"
        :filter="`url(#${filterId})`"
        :style="{ fill }"
      />
    </svg>

    <!-- Melt overlay (dissolve): warped-image copies render ABOVE the content
         layer, clipped to the merged liquid via a luminance mask. -->
    <svg aria-hidden="true" focusable="false" data-gooey-overlay="" :style="overlayStyle">
      <defs>
        <mask
          :id="`${filterId}-meltmask`"
          maskUnits="userSpaceOnUse"
          :x="-pad"
          :y="-pad"
          :width="size.w + pad * 2"
          :height="size.h + pad * 2"
        >
          <use :href="`#${filterId}-sil`" />
        </mask>
      </defs>
      <g :mask="`url(#${filterId}-meltmask)`">
        <g ref="meltPortal" />
      </g>
    </svg>

    <slot />
    <ImageMeltLayer />
  </div>
</template>
