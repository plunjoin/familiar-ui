<script setup lang="ts">
/* JellySurface.vue — a Vue port of the reference <jelly-button> 3D acrylic
 * material. The geometry, backing/rim textures, PMREM studio environment,
 * MeshPhysicalMaterial settings, spring and overlay layout follow the
 * workbench; the shared WebGL canvas is mirrored into a local canvas so the
 * material obeys the component's own stacking and clipping context. */

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { colorFromCss, cssToSrgbTuple, linearToHex } from './engine/color'
import { createFrostedMaterial, type FrostedMaterial } from './engine/frosted'
import { getParametricJellyGeometry } from './engine/geometry'
import { getPresetIconSvg } from './engine/icons'
import { getJellyEngine, type JellyRenderInstance } from './engine/renderer'
import { jellySound } from './engine/sound'
import { createParametricBackingTexture, createParametricRimTexture } from './engine/textures'
import type { JellySurfaceProps } from './types'

defineOptions({ name: 'JellySurface' })

const props = withDefaults(defineProps<JellySurfaceProps>(), {
  width: 108,
  height: 108,
  radius: 0.45,
  color: '#ff6700',
  gradient: '',
  crystal: false,
  textColor: '',
  icon: 'none',
  label: '',
  ior: 1.52,
  thickness: 1.45,
  roughness: 0.03,
  finish: 'clear',
  interactive: true,
  disabled: false,
  sound: true,
  ariaLabel: '',
})

const emit = defineEmits<{ press: []; release: [] }>()

const rootEl = ref<HTMLElement | null>(null)
const buttonEl = ref<HTMLButtonElement | null>(null)
const overlayEl = ref<HTMLElement | null>(null)
const mirrorEl = ref<HTMLCanvasElement | null>(null)

const unsupported = ref(false)
const styleVars = ref<Record<string, string>>({})

const live = computed(() => props.interactive && !props.disabled)
const hasIcon = computed(() => props.icon !== 'none' && getPresetIconSvg(props.icon) !== '')
const iconSvg = computed(() => (hasIcon.value ? getPresetIconSvg(props.icon) : ''))
const resolvedAria = computed(() => props.ariaLabel || props.label || 'Jelly surface')

const sizeStyle = computed(() => ({
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
}))

const spring = {
  press: 0,
  pressVel: 0,
  targetPress: 0,
  rotX: 0,
  rotY: 0,
  targetRotX: 0,
  targetRotY: 0,
}

let isHovered = false
let isPressed = false
let prefersReduced = false
let reducedQuery: MediaQueryList | null = null

let engine: ReturnType<typeof getJellyEngine> = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let rootGroup: THREE.Group | null = null
let backingMesh: THREE.Mesh | null = null
let shellMesh: THREE.Mesh | null = null
let rimMesh: THREE.Mesh | null = null
let backingMat: THREE.MeshBasicMaterial | null = null
let shellMat: THREE.MeshPhysicalMaterial | null = null
let rimMat: THREE.MeshBasicMaterial | null = null
let frostedMat: FrostedMaterial | null = null
let frostedMesh: THREE.Mesh | null = null
let pointerLight: THREE.PointLight | null = null
let pointerX = 0
let pointerY = 0
let mirrorCtx: CanvasRenderingContext2D | null = null
let renderInstance: JellyRenderInstance | null = null
let resizeObserver: ResizeObserver | null = null
let syncFrame = 0

function cssNumber(value: number | string, fallback: number): number {
  const n = typeof value === 'number' ? value : Number.parseFloat(value)
  return Number.isFinite(n) ? n : fallback
}

const FROSTED_GRADIENT_FALLBACK: Array<[number, number, number]> = [
  [0.38, 0.08, 0.91],
  [0.88, 0.19, 0.42],
  [0.99, 0.49, 0.08],
  [1.0, 0.78, 0.0],
]

function syncFrosted(
  aspectW: number,
  aspectH: number,
  radiusRatio: number,
  colorHex: string,
  gradientStr: string,
  isCrystal: boolean
): void {
  if (!frostedMat || !frostedMesh) return

  const frosted = props.finish === 'frosted'
  frostedMesh.visible = frosted
  if (rootGroup) rootGroup.visible = !frosted
  if (!frosted) return

  const u = frostedMat.uniforms
  u.u_halfSize.value.set(aspectW, aspectH)
  u.u_radius.value = radiusRatio
  u.u_ior.value = Number.isFinite(props.ior) ? props.ior : 1.52
  u.u_thickness.value = Number.isFinite(props.thickness) ? props.thickness : 1.45
  u.u_isCrystal.value = isCrystal ? 1 : 0

  const base = cssToSrgbTuple(colorHex)
  u.u_baseColor.value.set(base[0], base[1], base[2])

  // The analytic shader holds four stops; extra stops are ignored and the
  // last one repeats, exactly as the reference's attribute parser does.
  const stops = gradientStr
    ? gradientStr.split(',').map((s) => s.trim()).filter(Boolean)
    : []
  u.u_hasGradient.value = stops.length > 0 ? 1 : 0

  const gradUniforms = [u.u_grad0, u.u_grad1, u.u_grad2, u.u_grad3]
  for (let i = 0; i < gradUniforms.length; i++) {
    const rgb = stops.length
      ? cssToSrgbTuple(stops[Math.min(stops.length - 1, i)])
      : FROSTED_GRADIENT_FALLBACK[i]
    gradUniforms[i].value.set(rgb[0], rgb[1], rgb[2])
  }
}

function syncScene(): void {
  const root = rootEl.value
  if (!root) return

  const measuredW = root.clientWidth
  const measuredH = root.clientHeight
  const w = Math.max(32, measuredW || cssNumber(props.width, 108))
  const h = Math.max(32, measuredH || cssNumber(props.height, 108))
  const radiusRatio = THREE.MathUtils.clamp(props.radius, 0.06, 1.0)
  const minSide = Math.min(w, h)

  const isCrystal = props.crystal
  const gradientStr = props.gradient.trim()
  const colorHex = props.color || '#ff6700'
  const baseColor = colorFromCss(colorHex)
  const darkerAttenuation = baseColor.clone().offsetHSL(0, 0.08, -0.12)
  const brighterRim = baseColor.clone().offsetHSL(0, 0.1, 0.24)

  const explicitText = props.textColor.trim()
  const textColor = explicitText && explicitText !== 'auto' ? explicitText : isCrystal ? '#0f172a' : '#ffffff'

  const isWide = w >= h * 1.35
  const hasLabel = Boolean(props.label)
  let iconBoxPx = Math.round(minSide * 0.54)
  if (hasIcon.value && hasLabel) {
    iconBoxPx = Math.round(minSide * (isWide ? 0.38 : 0.42))
  }
  const fontSizePx = Math.max(11, Math.min(18, Math.round(minSide * (isWide ? 0.22 : 0.14))))

  const causticColor = isCrystal
    ? 'rgba(148, 163, 184, 0.35)'
    : `rgba(${Math.round(baseColor.r * 255)}, ${Math.round(baseColor.g * 255)}, ${Math.round(baseColor.b * 255)}, 0.54)`

  const fallbackBg = isCrystal
    ? 'linear-gradient(180deg, #ffffff, #f1f5f9 65%, #cbd5e1)'
    : gradientStr
      ? `linear-gradient(to top right, ${gradientStr})`
      : `radial-gradient(circle at 50% 40%, ${linearToHex(baseColor.clone().offsetHSL(0, 0.04, 0.09))}, ${linearToHex(baseColor)} 75%, ${linearToHex(baseColor.clone().offsetHSL(0, 0.06, -0.05))})`

  styleVars.value = {
    '--jb-css-radius': `${Math.round(radiusRatio * (minSide / 2))}px`,
    '--jb-layout-dir': isWide ? 'row' : 'column',
    '--jb-gap': isWide ? '8px' : '3px',
    '--jb-icon-box': `${iconBoxPx}px`,
    '--jb-font-size': `${fontSizePx}px`,
    '--jb-fg-color': textColor,
    '--jb-fg-shadow': isCrystal ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.25)',
    '--jb-eye-color': isCrystal ? '#ffffff' : colorHex,
    '--jb-caustic': causticColor,
    '--jb-fallback-bg': fallbackBg,
  }

  if (!scene || !camera || !shellMesh || !backingMesh || !rimMesh) return
  if (!shellMat || !backingMat || !rimMat) return

  const aspectW = w / minSide
  const aspectH = h / minSide

  // Narrow 22° FOV: fitting the vertical frustum for a 1.44× padded viewport
  // keeps every capsule width 1:1 with no perspective stretching.
  const fovRad = THREE.MathUtils.degToRad(camera.fov)
  const targetHalfWorldH = aspectH * 1.06 * 1.44
  camera.position.z = targetHalfWorldH / Math.tan(fovRad * 0.5)

  shellMesh.geometry = getParametricJellyGeometry(aspectW, aspectH, radiusRatio)
  backingMesh.scale.set(aspectW * 2.22, aspectH * 2.22, 1)
  rimMesh.scale.set(aspectW * 2.15, aspectH * 2.15, 1)

  backingMat.map = createParametricBackingTexture(
    aspectW,
    aspectH,
    radiusRatio,
    colorHex,
    gradientStr,
    isCrystal
  )
  backingMat.needsUpdate = true

  shellMat.color.copy(
    isCrystal
      ? colorFromCss('#f8fbff')
      : gradientStr
        ? colorFromCss('#ffffff')
        : baseColor
  )
  shellMat.attenuationColor.copy(isCrystal ? colorFromCss('#cbd5e1') : darkerAttenuation)
  shellMat.attenuationDistance = isCrystal ? 2.6 : gradientStr ? 1.75 : 1.15
  shellMat.ior = Number.isFinite(props.ior) ? props.ior : 1.52
  shellMat.thickness = Number.isFinite(props.thickness) ? props.thickness : 1.45
  shellMat.roughness = Number.isFinite(props.roughness) ? props.roughness : 0.03
  shellMat.needsUpdate = true

  const rimRgba = isCrystal
    ? 'rgba(255, 255, 255, 0.90)'
    : `rgba(${Math.round(brighterRim.r * 255)}, ${Math.round(brighterRim.g * 255)}, ${Math.round(brighterRim.b * 255)}, 0.84)`
  rimMat.map = createParametricRimTexture(aspectW, aspectH, radiusRatio, rimRgba)
  rimMat.needsUpdate = true

  syncFrosted(aspectW, aspectH, radiusRatio, colorHex, gradientStr, isCrystal)
}

function scheduleSync(): void {
  if (syncFrame) return
  syncFrame = requestAnimationFrame(() => {
    syncFrame = 0
    syncScene()
  })
}

function initScene(): void {
  engine = getJellyEngine()
  if (!engine) {
    unsupported.value = true
    return
  }

  scene = new THREE.Scene()
  scene.environment = engine.envMap

  camera = new THREE.PerspectiveCamera(22, 1, 0.1, 60)
  camera.position.set(0, 0, 8.8)

  scene.add(new THREE.AmbientLight('#ffffff', 1.38))

  const keyLight = new THREE.DirectionalLight('#ffffff', 2.4)
  keyLight.position.set(2.5, 5, 6)
  scene.add(keyLight)

  pointerLight = new THREE.PointLight('#ffffff', 1.85, 10)
  pointerLight.position.set(0, 1.2, 2.6)
  scene.add(pointerLight)

  rootGroup = new THREE.Group()
  scene.add(rootGroup)

  backingMat = new THREE.MeshBasicMaterial({ transparent: false, alphaTest: 0.08 })
  backingMesh = new THREE.Mesh(engine.unitPlaneGeo, backingMat)
  backingMesh.position.z = -0.35
  rootGroup.add(backingMesh)

  shellMat = new THREE.MeshPhysicalMaterial({
    color: colorFromCss('#ff6700'),
    transmission: 0.94,
    opacity: 1.0,
    transparent: true,
    ior: 1.52,
    attenuationColor: colorFromCss('#ff4500'),
    attenuationDistance: 1.15,
    roughness: 0.03,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    specularIntensity: 1.0,
    specularColor: colorFromCss('#ffffff'),
    envMapIntensity: 1.85,
  })
  // @types/three 0.149 misses thickness in MeshPhysicalMaterialParameters,
  // although the runtime material has it.
  shellMat.thickness = 1.45
  shellMesh = new THREE.Mesh(getParametricJellyGeometry(1, 1, 0.45), shellMat)
  rootGroup.add(shellMesh)

  rimMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false })
  rimMesh = new THREE.Mesh(engine.unitPlaneGeo, rimMat)
  rimMesh.position.z = 0.34
  rootGroup.add(rimMesh)

  // Frosted finish: one fullscreen quad; its shader writes clip space itself,
  // so it shares the scissor viewport and the unit plane with the physical path.
  frostedMat = createFrostedMaterial()
  frostedMesh = new THREE.Mesh(engine.unitPlaneGeo, frostedMat)
  frostedMesh.frustumCulled = false
  frostedMesh.visible = false
  scene.add(frostedMesh)
}

function stepPhysics(dt: number): void {
  if (!rootGroup) return

  if (!live.value || prefersReduced) {
    spring.targetPress = 0
    spring.press = 0
    spring.pressVel = 0
    spring.targetRotX = 0
    spring.targetRotY = 0
  }

  const stiffness = 340
  const damping = 17
  const force = -stiffness * (spring.press - spring.targetPress)
  const damper = -damping * spring.pressVel
  spring.pressVel += (force + damper) * dt
  spring.press += spring.pressVel * dt

  const hoverScale = isHovered && live.value && !prefersReduced ? 1.04 : 1.0
  spring.rotX = THREE.MathUtils.lerp(spring.rotX, spring.targetRotX, 0.16)
  spring.rotY = THREE.MathUtils.lerp(spring.rotY, spring.targetRotY, 0.16)

  const p = spring.press

  if (props.finish === 'frosted') {
    // The analytic shader bends and squashes the slab itself, from uniforms;
    // the scene graph stays at identity.
    rootGroup.rotation.set(0, 0, 0)
    rootGroup.scale.set(1, 1, 1)
    rootGroup.position.z = 0

    if (frostedMat) {
      const u = frostedMat.uniforms
      const pointerLive = live.value && !prefersReduced
      u.u_tilt.value.set(spring.rotY, spring.rotX)
      u.u_scale.value = hoverScale * (1.0 - p * 0.045)
      u.u_press.value = p
      u.u_pointer.value.set(pointerLive ? pointerX : 0, pointerLive ? pointerY : 0)
    }
  } else {
    rootGroup.rotation.x = spring.rotX
    rootGroup.rotation.y = spring.rotY

    const scaleXY = hoverScale * (1.0 + p * 0.068)
    const scaleZ = hoverScale * Math.max(0.48, 1.0 - p * 0.34)
    rootGroup.scale.set(scaleXY, scaleXY, scaleZ)
    rootGroup.position.z = -p * 0.3
  }

  if (overlayEl.value) {
    const shiftX = spring.rotY * 14
    const shiftY = spring.rotX * 14
    const overlayScale = hoverScale * (1.0 - p * 0.045)
    overlayEl.value.style.transform = `translate3d(${shiftX.toFixed(2)}px, ${shiftY.toFixed(2)}px, 0px) scale(${overlayScale.toFixed(3)})`
  }
}

function present(source: HTMLCanvasElement, sx: number, sy: number, sw: number, sh: number): void {
  const canvas = mirrorEl.value
  if (!canvas) return

  const cw = Math.max(1, Math.round(sw))
  const ch = Math.max(1, Math.round(sh))
  if (canvas.width !== cw) canvas.width = cw
  if (canvas.height !== ch) canvas.height = ch

  const ctx = mirrorCtx ?? (mirrorCtx = canvas.getContext('2d'))
  if (!ctx) return

  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, cw, ch)

  const x0 = Math.max(0, Math.floor(sx))
  const y0 = Math.max(0, Math.floor(sy))
  const x1 = Math.min(source.width, Math.ceil(sx + sw))
  const y1 = Math.min(source.height, Math.ceil(sy + sh))
  if (x1 <= x0 || y1 <= y0) return

  ctx.drawImage(source, x0, y0, x1 - x0, y1 - y0, x0 - sx, y0 - sy, x1 - x0, y1 - y0)
}

function clearComposite(): void {
  const canvas = mirrorEl.value
  if (!canvas) return
  const ctx = mirrorCtx ?? (mirrorCtx = canvas.getContext('2d'))
  if (!ctx) return
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
}

function pulse(): void {
  spring.press = 0.85
  spring.targetPress = 0
  spring.pressVel = -18.0
  if (props.sound) jellySound.playUp()
}

function onEnter(): void {
  if (!live.value) return
  isHovered = true
}

function onMove(event: PointerEvent): void {
  if (!live.value || prefersReduced) return
  const rect = rootEl.value?.getBoundingClientRect()
  if (!rect || rect.width <= 0 || rect.height <= 0) return
  const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
  const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1

  spring.targetRotY = nx * 0.24
  spring.targetRotX = ny * 0.24
  pointerX = nx
  pointerY = ny
  pointerLight?.position.set(nx * 2.6, -ny * 2.4, 2.8)
}

function endPress(): void {
  window.removeEventListener('pointerup', onUp)
  window.removeEventListener('pointercancel', onUp)
  if (!isPressed) return
  isPressed = false
  spring.targetPress = 0
  spring.pressVel = -16.5
  if (props.sound) jellySound.playUp()
  emit('release')
}

function onDown(event: PointerEvent): void {
  if (!live.value || event.button !== 0) return
  isPressed = true
  spring.targetPress = 1
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  if (props.sound) jellySound.playDown()
  emit('press')
}

function onUp(): void {
  endPress()
}

function onLeave(): void {
  isHovered = false
  if (isPressed) endPress()
  spring.targetRotX = 0
  spring.targetRotY = 0
  spring.targetPress = 0
  pointerX = 0
  pointerY = 0
}

function onKeydown(event: KeyboardEvent): void {
  if (event.repeat || !live.value) return
  if (event.key !== ' ' && event.key !== 'Enter') return
  isPressed = true
  spring.targetPress = 1
  if (props.sound) jellySound.playDown()
  emit('press')
}

function onKeyup(event: KeyboardEvent): void {
  if (event.key !== ' ' && event.key !== 'Enter') return
  endPress()
}

function onReducedChange(event: MediaQueryListEvent): void {
  prefersReduced = event.matches
}

watch(
  () => [
    props.width,
    props.height,
    props.radius,
    props.color,
    props.gradient,
    props.crystal,
    props.textColor,
    props.icon,
    props.label,
    props.ior,
    props.thickness,
    props.roughness,
    props.finish,
  ],
  syncScene,
  { flush: 'post' }
)

defineExpose({ pulse })

onMounted(() => {
  reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  prefersReduced = reducedQuery.matches
  reducedQuery.addEventListener?.('change', onReducedChange)

  initScene()
  syncScene()

  const root = rootEl.value
  if (root && typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(scheduleSync)
    resizeObserver.observe(root)
  }

  if (engine && scene && camera) {
    renderInstance = {
      el: root as HTMLElement,
      scene,
      camera,
      stepPhysics,
      present,
      clearComposite,
    }
    engine.register(renderInstance)
  }
})

onBeforeUnmount(() => {
  if (engine && renderInstance) engine.unregister(renderInstance)
  renderInstance = null
  resizeObserver?.disconnect()
  resizeObserver = null
  reducedQuery?.removeEventListener?.('change', onReducedChange)
  window.removeEventListener('pointerup', onUp)
  window.removeEventListener('pointercancel', onUp)
  if (syncFrame) cancelAnimationFrame(syncFrame)
  syncFrame = 0

  shellMat?.dispose()
  backingMat?.dispose()
  rimMat?.dispose()
  frostedMat?.dispose()
  scene?.clear()
  scene = null
  camera = null
  rootGroup = null
  backingMesh = null
  shellMesh = null
  rimMesh = null
  backingMat = null
  shellMat = null
  rimMat = null
  frostedMat = null
  frostedMesh = null
  pointerLight = null
  pointerX = 0
  pointerY = 0
  mirrorCtx = null
})
</script>

<template>
  <div
    ref="rootEl"
    class="jelly-surface"
    :class="{ 'is-disabled': disabled, 'is-fallback': unsupported }"
    :style="[sizeStyle, styleVars]"
  >
    <span class="jelly-contact-shadow" aria-hidden="true" />
    <span class="jelly-caustic" aria-hidden="true" />
    <canvas v-show="!unsupported" ref="mirrorEl" class="jelly-composite" aria-hidden="true" />

    <button
      ref="buttonEl"
      class="jelly-native"
      type="button"
      :disabled="disabled"
      :aria-label="resolvedAria"
      @pointerenter="onEnter"
      @pointermove="onMove"
      @pointerleave="onLeave"
      @pointerdown="onDown"
      @pointerup="onUp"
      @pointercancel="onUp"
      @keydown="onKeydown"
      @keyup="onKeyup"
      @blur="onUp"
    >
      <span ref="overlayEl" class="jelly-overlay">
        <span v-if="hasIcon" class="jelly-icon" aria-hidden="true" v-html="iconSvg" />
        <span v-if="label" class="jelly-label">{{ label }}</span>
        <slot />
      </span>
    </button>
  </div>
</template>

<style>
.jelly-surface {
  position: relative;
  display: inline-block;
  vertical-align: middle;
  isolation: isolate;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.jelly-surface.is-disabled {
  opacity: 0.55;
  pointer-events: none;
}

/* Under the mirror canvas, so the caustic glows through its transparent
   padding. All three sit inside the component's own stacking context. */
.jelly-contact-shadow {
  position: absolute;
  inset: 13%;
  border-radius: var(--jb-css-radius, 28px);
  background: rgba(15, 23, 42, 0.22);
  filter: blur(9px);
  transform: translateY(10%) scale(0.95);
  pointer-events: none;
  z-index: 0;
}

.jelly-caustic {
  position: absolute;
  inset: 8%;
  border-radius: var(--jb-css-radius, 28px);
  background: var(--jb-caustic, rgba(255, 100, 0, 0.45));
  filter: blur(15px);
  transform: translateY(12%) scale(0.95);
  opacity: 0.82;
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
  pointer-events: none;
  z-index: 0;
}

/* 22% padding on every side, exactly the viewport padding the engine uses.
   Percentages keep the mirror aligned under any ancestor transform. */
.jelly-composite {
  position: absolute;
  left: -22%;
  top: -22%;
  width: 144%;
  height: 144%;
  display: block;
  pointer-events: none;
  z-index: 1;
}

.jelly-native {
  all: unset;
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: var(--jb-css-radius, 28px);
  cursor: pointer;
  outline: none;
  box-sizing: border-box;
}

.jelly-native:focus-visible {
  outline: 2px solid var(--jb-fg-color, #ffffff);
  outline-offset: 4px;
}

.jelly-overlay {
  position: relative;
  z-index: 3;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: var(--jb-layout-dir, column);
  align-items: center;
  justify-content: center;
  gap: var(--jb-gap, 6px);
  color: var(--jb-fg-color, #ffffff);
  filter: drop-shadow(0 2px 5px var(--jb-fg-shadow, rgba(0, 0, 0, 0.35)));
  will-change: transform;
  pointer-events: none;
  text-align: center;
  padding: 6% 10%;
  box-sizing: border-box;
}

.jelly-icon {
  width: var(--jb-icon-box, 54%);
  height: var(--jb-icon-box, 54%);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--jb-fg-color, #ffffff);
}

.jelly-icon svg {
  display: block;
  width: 100%;
  height: 100%;
}

.jelly-label {
  display: inline-block;
  font-size: var(--jb-font-size, 14px);
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: 0.02em;
  white-space: nowrap;
  color: var(--jb-fg-color, #ffffff);
  text-shadow: 0 1px 4px var(--jb-fg-shadow, rgba(0, 0, 0, 0.35));
}

/* Graceful, static stand-in when WebGL is unavailable. */
.jelly-surface.is-fallback .jelly-native {
  background: var(--jb-fallback-bg, #ff6700);
  box-shadow:
    inset 0 2px 3px rgba(255, 255, 255, 0.55),
    inset 0 -10px 18px rgba(15, 23, 42, 0.2),
    0 12px 24px -8px rgba(15, 23, 42, 0.3);
}

@media (prefers-reduced-motion: reduce) {
  .jelly-caustic {
    transition: none;
  }
}
</style>
