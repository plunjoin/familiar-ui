<script setup lang="ts">
/* The painted melt: two image cards, the molten goo where they touch, the
 * marbled zone and the two crisp faces that dissolve back from the seam.
 * Pure presentation — the host measures the rects and eases `prox`; this
 * component only turns them into the SVG. Shared by Liquid Gooey's
 * effect="melt" and Image Studio's melt form. */
import { computed, useId } from 'vue'
import {
  computeMeltPair,
  type CardGeom,
  type ImageMeltOptions,
} from './engine'

defineOptions({ name: 'MeltSurface' })

const props = defineProps<{
  /** The left / first card's rect, relative to the host. */
  a: CardGeom
  /** The right / second card's rect, relative to the host. */
  b: CardGeom
  srcA: string
  srcB: string
  opts: Required<ImageMeltOptions>
  /** Eased contact, 0..1. */
  prox: number
  width: number
  height: number
}>()

const uid = `fv-melt-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

const geom = computed(() => computeMeltPair(props.a, props.b, props.opts, props.prox))
</script>

<template>
  <svg
    aria-hidden="true"
    focusable="false"
    data-melt-surface=""
    :width="width"
    :height="height"
    :viewBox="`0 0 ${width} ${height}`"
    style="position: absolute; inset: 0; overflow: visible; pointer-events: none"
  >
    <defs>
      <!-- No x/y: the rects referencing these patterns already sit inside a
           translated <g>, and userSpaceOnUse resolves in that transformed
           space — an origin here shifted the tile a second time, so the image
           repeated instead of filling the card once. -->
      <pattern :id="`${uid}-pa`" patternUnits="userSpaceOnUse" :width="a.w" :height="a.h">
        <image :href="srcA" :width="a.w" :height="a.h" preserveAspectRatio="xMidYMid slice" />
      </pattern>
      <pattern :id="`${uid}-pb`" patternUnits="userSpaceOnUse" :width="b.w" :height="b.h">
        <image :href="srcB" :width="b.w" :height="b.h" preserveAspectRatio="xMidYMid slice" />
      </pattern>

      <!-- Goo on colour: blur mixes both images, contrast re-solidifies only
           alpha; colours come from a wider blur clipped into that shape. -->
      <filter :id="`${uid}-goo`" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceGraphic" :stdDeviation="geom.blurEff" result="b" />
        <feColorMatrix
          in="b"
          type="matrix"
          :values="`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${opts.contrast} ${geom.intercept}`"
          result="goo"
        />
        <feGaussianBlur in="SourceGraphic" :stdDeviation="geom.colorBlur" result="bc" />
        <feComposite in="bc" in2="goo" operator="in" result="mix" />
        <feTurbulence
          type="fractalNoise"
          :baseFrequency="(2 + opts.waviness * 1.2) / 1000"
          numOctaves="2"
          seed="4"
          result="wn"
        />
        <feDisplacementMap in="mix" in2="wn" :scale="geom.warpEff" xChannelSelector="R" yChannelSelector="G" result="warped" />
        <!-- Solidify by self-compositing (premultiplied-safe), then restore
             the anti-aliased edge with a sub-pixel blur. -->
        <feComposite in="warped" in2="warped" operator="over" result="s1" />
        <feComposite in="s1" in2="s1" operator="over" result="s2" />
        <feComposite in="s2" in2="s2" operator="over" result="solid" />
        <feGaussianBlur in="solid" stdDeviation="0.6" />
      </filter>

      <filter :id="`${uid}-soft`" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur :stdDeviation="opts.fade" />
      </filter>

      <!-- Marbling: nested large-scale displacements fold the molten colours
           into streaks, clipped to the goo silhouette. -->
      <template v-if="geom.mixAmt > 0.01">
        <filter :id="`${uid}-marble`" x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" :stdDeviation="opts.mixBlur" result="c" />
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="2" seed="5" result="n1" />
          <feDisplacementMap in="c" in2="n1" :scale="geom.mixAmt * 90" xChannelSelector="R" yChannelSelector="G" result="d1" />
          <feTurbulence type="fractalNoise" baseFrequency="0.019" numOctaves="2" seed="11" result="n2" />
          <feDisplacementMap in="d1" in2="n2" :scale="geom.mixAmt * 50" xChannelSelector="R" yChannelSelector="G" result="d2" />
          <feComposite in="d2" in2="d2" operator="over" result="m1" />
          <feComposite in="m1" in2="m1" operator="over" result="m2" />
          <feGaussianBlur in="m2" stdDeviation="0.6" result="marble" />
          <feGaussianBlur in="SourceGraphic" :stdDeviation="geom.blurEff" result="mb" />
          <feColorMatrix
            in="mb"
            type="matrix"
            :values="`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${opts.contrast} ${geom.intercept}`"
            result="mg"
          />
          <feTurbulence
            type="fractalNoise"
            :baseFrequency="(2 + opts.waviness * 1.2) / 1000"
            numOctaves="2"
            seed="4"
            result="mwn"
          />
          <feDisplacementMap in="mg" in2="mwn" :scale="geom.warpEff" xChannelSelector="R" yChannelSelector="G" result="mshape" />
          <feComposite in="marble" in2="mshape" operator="in" />
        </filter>

        <mask :id="`${uid}-marblemask`" maskUnits="userSpaceOnUse" x="0" y="0" :width="width" :height="height">
          <g :filter="`url(#${uid}-soft)`">
            <ellipse
              :cx="geom.seam.x"
              :cy="geom.seam.y"
              :rx="(geom.rA + geom.rB) / 2 + geom.tanHalf"
              :ry="((geom.rA + geom.rB) / 2) * opts.gravity"
              :transform="`rotate(${geom.seamDeg}, ${geom.seam.x}, ${geom.seam.y})`"
              fill="#fff"
            />
          </g>
        </mask>
      </template>

      <filter :id="`${uid}-edge`" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur :stdDeviation="geom.edgeSoft" />
      </filter>

      <!-- Crisp faces: each is its plain card minus a blurred seam-spanning
           erase ellipse — apart, a card is exactly a card. -->
      <mask :id="`${uid}-ma`" maskUnits="userSpaceOnUse" x="0" y="0" :width="width" :height="height">
        <g :filter="`url(#${uid}-edge)`">
          <g :transform="geom.gA">
            <rect :width="a.w" :height="a.h" :rx="a.r" fill="#fff" />
          </g>
        </g>
        <g :filter="`url(#${uid}-soft)`">
          <ellipse
            :cx="geom.seam.x"
            :cy="geom.seam.y"
            :rx="geom.rB + geom.tanHalf"
            :ry="geom.rB"
            :transform="`rotate(${geom.seamDeg}, ${geom.seam.x}, ${geom.seam.y})`"
            fill="#000"
          />
        </g>
      </mask>
      <mask :id="`${uid}-mb`" maskUnits="userSpaceOnUse" x="0" y="0" :width="width" :height="height">
        <g :filter="`url(#${uid}-edge)`">
          <g :transform="geom.gB">
            <rect :width="b.w" :height="b.h" :rx="b.r" fill="#fff" />
          </g>
        </g>
        <g :filter="`url(#${uid}-soft)`">
          <ellipse
            :cx="geom.seam.x"
            :cy="geom.seam.y"
            :rx="geom.rA + geom.tanHalf"
            :ry="geom.rA"
            :transform="`rotate(${geom.seamDeg}, ${geom.seam.x}, ${geom.seam.y})`"
            fill="#000"
          />
        </g>
      </mask>
    </defs>

    <!-- MOLTEN layer -->
    <g :filter="`url(#${uid}-goo)`">
      <g :transform="geom.gA"><rect :width="a.w" :height="a.h" :rx="a.r" :fill="`url(#${uid}-pa)`" /></g>
      <g :transform="geom.gB"><rect :width="b.w" :height="b.h" :rx="b.r" :fill="`url(#${uid}-pb)`" /></g>
    </g>

    <!-- MARBLE layer -->
    <g v-if="geom.mixAmt > 0.01" :mask="`url(#${uid}-marblemask)`">
      <g :filter="`url(#${uid}-marble)`">
        <g :transform="geom.gA"><rect :width="a.w" :height="a.h" :rx="a.r" :fill="`url(#${uid}-pa)`" /></g>
        <g :transform="geom.gB"><rect :width="b.w" :height="b.h" :rx="b.r" :fill="`url(#${uid}-pb)`" /></g>
      </g>
    </g>

    <!-- CRISP layer -->
    <g :mask="`url(#${uid}-ma)`">
      <g :transform="geom.gA"><rect :width="a.w" :height="a.h" :rx="a.r" :fill="`url(#${uid}-pa)`" /></g>
    </g>
    <g :mask="`url(#${uid}-mb)`">
      <g :transform="geom.gB"><rect :width="b.w" :height="b.h" :rx="b.r" :fill="`url(#${uid}-pb)`" /></g>
    </g>
  </svg>
</template>
