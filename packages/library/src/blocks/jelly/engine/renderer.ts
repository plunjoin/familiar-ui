/* One shared WebGL renderer for every JellySurface.
 *
 * The reference workbench attaches a fixed full-screen WebGL canvas to the
 * page and scissor-renders every instance into it. That relies on a global
 * stacking context, which a component cannot assume: an ancestor with
 * `isolation: isolate` or `overflow: hidden` would break it. Instead this
 * engine keeps the same one-context / one-scissor architecture but leaves
 * the WebGL canvas out of the DOM, and each instance copies its own padded
 * region into a local 2D canvas. The material, cameras, scenes and
 * transmission passes are unchanged; only the final blit is per-instance.
 */

import * as THREE from 'three'
import { createStudioEnvironment } from './environment'

export interface JellyRenderInstance {
  /** The component root whose box drives the viewport. */
  readonly el: HTMLElement
  readonly scene: THREE.Scene
  readonly camera: THREE.PerspectiveCamera
  /** Advance the press/tilt spring by `dt` seconds. */
  stepPhysics(dt: number): void
  /**
   * Copy this instance's region out of the shared WebGL drawing buffer.
   * Coordinates are in device pixels, top-left origin.
   */
  present(source: HTMLCanvasElement, sx: number, sy: number, sw: number, sh: number): void
  /** Blank the local canvas when the instance is offscreen. */
  clearComposite(): void
}

const MAX_PIXEL_RATIO = 2

class JellySharedRenderEngine {
  readonly unitPlaneGeo: THREE.PlaneGeometry
  readonly envMap: THREE.Texture

  private readonly renderer: THREE.WebGLRenderer
  private readonly glCanvas: HTMLCanvasElement
  private readonly instances = new Set<JellyRenderInstance>()

  private running = false
  private raf = 0
  private lastFrameTime = 0
  private frameWidth = 0
  private frameHeight = 0
  private readonly onResize = () => this.resize()

  constructor() {
    this.glCanvas = document.createElement('canvas')
    this.glCanvas.id = 'jelly-shared-gl-canvas'

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.glCanvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO))
    this.renderer.setSize(window.innerWidth, window.innerHeight, false)

    // r149 defaults to legacy lighting (light intensities scaled by PI) and
    // linear output. The reference runs on r160, where lighting is physical
    // by default and the output/texture spaces are sRGB.
    this.renderer.physicallyCorrectLights = true
    this.renderer.outputEncoding = THREE.sRGBEncoding
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08
    this.renderer.setScissorTest(true)
    this.renderer.setClearColor(0x000000, 0)

    this.envMap = createStudioEnvironment(this.renderer)
    this.unitPlaneGeo = new THREE.PlaneGeometry(1, 1)

    this.frameWidth = window.innerWidth
    this.frameHeight = window.innerHeight
    window.addEventListener('resize', this.onResize)
  }

  register(instance: JellyRenderInstance): void {
    this.instances.add(instance)
    if (!this.running) this.start()
  }

  unregister(instance: JellyRenderInstance): void {
    this.instances.delete(instance)
    if (this.instances.size === 0) this.stop()
  }

  private resize(): void {
    this.frameWidth = window.innerWidth
    this.frameHeight = window.innerHeight
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO))
    this.renderer.setSize(this.frameWidth, this.frameHeight, false)
  }

  private start(): void {
    if (this.running) return
    this.running = true
    this.lastFrameTime = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  private stop(): void {
    this.running = false
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  private readonly frame = (now: number): void => {
    if (!this.running) return
    this.raf = requestAnimationFrame(this.frame)

    const dt = Math.min(0.05, Math.max(0, (now - this.lastFrameTime) / 1000))
    this.lastFrameTime = now

    const width = window.innerWidth
    const height = window.innerHeight
    if (width !== this.frameWidth || height !== this.frameHeight) this.resize()

    const dpr = this.renderer.getPixelRatio()

    // Clear the whole buffer once; each instance's viewport is then drawn
    // (and auto-cleared) through the scissor.
    this.renderer.setViewport(0, 0, width, height)
    this.renderer.setScissor(0, 0, width, height)
    this.renderer.clear()

    for (const instance of this.instances) {
      if (!instance.el.isConnected) continue

      const rect = instance.el.getBoundingClientRect()
      if (
        rect.width <= 0 ||
        rect.height <= 0 ||
        rect.bottom < -80 ||
        rect.top > height + 80 ||
        rect.right < -80 ||
        rect.left > width + 80
      ) {
        instance.clearComposite()
        continue
      }

      instance.stepPhysics(dt)

      // Proportional padding so the soft shadow and the tilted slab have room.
      const padX = rect.width * 0.22
      const padY = rect.height * 0.22
      const vpWidth = rect.width + padX * 2
      const vpHeight = rect.height + padY * 2
      const vpLeft = rect.left - padX
      const vpBottom = height - (rect.bottom + padY)

      instance.camera.aspect = vpWidth / vpHeight
      instance.camera.updateProjectionMatrix()

      this.renderer.setViewport(vpLeft, vpBottom, vpWidth, vpHeight)
      this.renderer.setScissor(vpLeft, vpBottom, vpWidth, vpHeight)
      this.renderer.render(instance.scene, instance.camera)

      // The local canvas mirrors the padded rect: left/top -22%, 144% wide.
      // Read straight back in the same task, before the browser can swap the
      // drawing buffer.
      instance.present(
        this.glCanvas,
        Math.floor(vpLeft * dpr),
        Math.floor((rect.top - padY) * dpr),
        Math.round(vpWidth * dpr),
        Math.round(vpHeight * dpr)
      )
    }
  }
}

let shared: JellySharedRenderEngine | null | undefined

/** The process-wide jelly renderer, or `null` when WebGL is unavailable. */
export function getJellyEngine(): JellySharedRenderEngine | null {
  if (shared === undefined) {
    try {
      shared = new JellySharedRenderEngine()
    } catch (error) {
      console.warn('[familiar-vue/jelly] WebGL is unavailable; falling back to CSS.', error)
      shared = null
    }
  }
  return shared
}
