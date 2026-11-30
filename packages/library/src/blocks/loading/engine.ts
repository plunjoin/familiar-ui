/** Cloud Loading — a full-screen fog of procedural clouds that gathers
 *  over the page while it loads and blows away when it is done.
 *
 *  One fragment shader builds a fractal-noise cloud field and the component
 *  drives it through two phases. Gathering warps the sample coordinates
 *  outward, so every cloud shape streams in from the edges toward the
 *  centre while the coverage threshold climbs — when it ends the screen is
 *  completely fogged. Dissipating runs the field in reverse with an upward
 *  wind bias and a fading alpha, so the fog evaporates off the page instead
 *  of rewinding.
 *
 *  The engine owns its own requestAnimationFrame loop and pauses itself
 *  once the fog has fully gone; while the screen is covered the clouds keep
 *  drifting so the pause never looks frozen.
 */

export interface CloudEngineOptions {
  /** Cloud tint as any CSS color, or `'auto'` to resolve the page
   *  background so the fog melts into it. Default `'auto'`. */
  color?: 'auto' | string
  /** Drift speed multiplier (0 to 5). Default `0.5`. */
  speed?: number
  /** How sharply cloud shapes condense out of the noise field (0 to 16).
   *  Default `2.2`. */
  density?: number
  /** Cloud pattern scale (0.3 to 3). Lower values make bigger clouds.
   *  Default `1`. */
  scale?: number
  /** Peak opacity of the fog once the screen is covered (0 to 1).
   *  Default `0.96`. */
  opacity?: number
  /** Render resolution as a fraction of the overlay's CSS size (0.2 to 1).
   *  Clouds are soft, so lower values look nearly identical. Default `0.66`. */
  quality?: number
}

export interface CloudEngine {
  /** Stream the clouds in from every edge until the screen is fully fogged. */
  show(duration?: number): Promise<void>
  /** Evaporate the fog off the page. Resolves when the last cloud is gone. */
  hide(duration?: number): Promise<void>
  /** Jump straight to a state with no animation (reduced motion). */
  snap(state: 'shown' | 'hidden'): void
  /** Update tuning without rebuilding the pipeline. */
  setOptions(options: CloudEngineOptions): void
  destroy(): void
}

const VERT = `
attribute vec2 aPos;
void main () { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uGather;
uniform float uScatter;
uniform float uDensity;
uniform float uScale;
uniform float uOpacity;
uniform vec3 uTint;

const mat2 M = mat2(1.6, 1.2, -1.2, 1.6);

vec2 hash (vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise (vec2 p) {
  const float K1 = 0.366025404;
  const float K2 = 0.211324865;
  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  vec2 o = (a.x > a.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;
  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h
    * vec3(dot(a, hash(i)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));
  return dot(n, vec3(70.0));
}

float fbm (vec2 p) {
  float total = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 5; i++) {
    total += noise(p) * amp;
    p = M * p;
    amp *= 0.45;
  }
  return total;
}

void main () {
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 p = vec2(gl_FragCoord.x / uRes.x * aspect, gl_FragCoord.y / uRes.y);
  vec2 fromC = p - vec2(aspect * 0.5, 0.5);

  // Gathering samples further out from the centre, so the shapes translate
  // inward from every edge; scattering pushes them back out and up, the way
  // wind lifts a cloud bank off the ground.
  vec2 q = p + fromC * (uGather * 1.7 - uScatter * 2.4) - vec2(0.0, uScatter * 1.3);

  float drift = 0.3 + uGather * 0.45 + uScatter * 1.2;
  float shape = fbm(q * uScale + vec2(uTime * drift, -uTime * drift * 0.35));
  float detail = fbm(q * uScale * 2.3 + shape * 1.4 + vec2(-uTime * drift * 0.6, uTime * 0.1));

  // The sky stays open while the clouds stream in — coverage follows a
  // quadratic ramp so the gather journey is visible before the fog closes.
  float ramp = uGather * uGather;
  float cov = detail * uDensity * 0.5 - 0.4 + ramp * 2.1 - uScatter * 1.8;
  float mist = smoothstep(0.35, 0.8, cov);

  // The flat fog term guarantees complete cover once the gather ends.
  float alpha = max(mist, smoothstep(0.55, 1.0, uGather)) * uOpacity;
  alpha *= 1.0 - smoothstep(0.05, 0.8, uScatter);

  float shade = fbm(q * uScale * 3.1 + detail);
  vec3 col = uTint * (0.9 + shade * 0.22);
  // A breath of blue-grey in the crevices while the sky is still open.
  col = mix(col, col * vec3(0.86, 0.9, 1.02), mist * (1.0 - uGather) * 0.45);

  // The canvas is composited as premultiplied alpha.
  gl_FragColor = vec4(col * alpha, alpha);
}
`

interface Tween {
  param: 'gather' | 'scatter'
  from: number
  to: number
  start: number
  duration: number
  ease: (t: number) => number
  done?: () => void
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeInQuad = (t: number) => t * t
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function parseCssColor(probe: CanvasRenderingContext2D, input: string): [number, number, number] | null {
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = input
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data
  if (a === 0) return null
  return [r / 255, g / 255, b / 255]
}

/** Resolve `'auto'` to the nearest opaque background colour above `el`, so
 *  the fog melts into whatever surface the overlay sits on. */
function resolveAutoColor(el: Element | null, probe: CanvasRenderingContext2D): [number, number, number] {
  let node: Element | null = el
  while (node) {
    const bg = getComputedStyle(node).backgroundColor
    if (bg && bg !== 'transparent') {
      const rgb = parseCssColor(probe, bg)
      if (rgb) return rgb
    }
    node = node.parentElement
  }
  return [1, 1, 1]
}

export function createCloudEngine(
  canvas: HTMLCanvasElement,
  host: Element | null,
  options: CloudEngineOptions = {},
): CloudEngine | null {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    depth: false,
    stencil: false,
    antialias: false,
    premultipliedAlpha: true,
    // Cheap for a soft fog, and it keeps readPixels honest for tests and
    // debugging instead of racing the compositor's buffer clear.
    preserveDrawingBuffer: true,
  })
  if (!gl || gl.isContextLost()) return null

  const config = {
    color: 'auto' as 'auto' | string,
    speed: 0.5,
    density: 2.2,
    scale: 1,
    opacity: 0.96,
    quality: 0.66,
    ...options,
  }

  const probeCanvas = document.createElement('canvas')
  probeCanvas.width = probeCanvas.height = 1
  const probe = probeCanvas.getContext('2d', { willReadFrequently: true })
  if (!probe) return null

  function compile(type: number, source: string): WebGLShader | null {
    const shader = gl!.createShader(type)!
    gl!.shaderSource(shader, source)
    gl!.compileShader(shader)
    if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
      console.error('CloudLoading shader error:', gl!.getShaderInfoLog(shader))
      gl!.deleteShader(shader)
      return null
    }
    return shader
  }

  const vs = compile(gl.VERTEX_SHADER, VERT)
  const fs = compile(gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return null
  const program = gl.createProgram()!
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('CloudLoading program error:', gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)

  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const aPos = gl.getAttribLocation(program, 'aPos')
  gl.enableVertexAttribArray(aPos)
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

  const u = (name: string) => gl!.getUniformLocation(program, name)
  const uniforms = {
    res: u('uRes'),
    time: u('uTime'),
    gather: u('uGather'),
    scatter: u('uScatter'),
    density: u('uDensity'),
    scale: u('uScale'),
    opacity: u('uOpacity'),
    tint: u('uTint'),
  }

  let gather = 0
  let scatter = 0
  let tint: [number, number, number] = [1, 1, 1]
  let time = Math.random() * 64

  function syncTint() {
    tint = config.color === 'auto'
      ? resolveAutoColor(host, probe!)
      : parseCssColor(probe!, config.color) ?? [1, 1, 1]
  }

  function syncSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const quality = Math.min(Math.max(config.quality, 0.2), 1)
    const width = Math.max(2, Math.round(canvas.clientWidth * dpr * quality))
    const height = Math.max(2, Math.round(canvas.clientHeight * dpr * quality))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    gl!.viewport(0, 0, width, height)
  }

  syncTint()
  syncSize()

  let tweens: Tween[] = []
  function tween(param: 'gather' | 'scatter', to: number, duration: number, ease = easeInOutCubic, done?: () => void) {
    const from = param === 'gather' ? gather : scatter
    if (duration <= 0 || from === to) {
      applyParam(param, to)
      done?.()
      return
    }
    tweens = tweens.filter((t) => t.param !== param)
    tweens.push({ param, from, to, start: performance.now(), duration, ease, done })
  }

  function applyParam(param: 'gather' | 'scatter', value: number) {
    if (param === 'gather') gather = value
    else scatter = value
  }

  let raf = 0
  let running = false
  let destroyed = false

  function frame(now: number) {
    if (destroyed) return
    const delta = Math.min((now - lastTick) / 1000, 1 / 20)
    lastTick = now
    time += delta * config.speed * 0.12

    const still = tweens.filter((t) => {
      const raw = Math.min((now - t.start) / t.duration, 1)
      applyParam(t.param, t.from + (t.to - t.from) * t.ease(raw))
      if (raw >= 1) {
        t.done?.()
        return false
      }
      return true
    })
    tweens = still

    gl!.uniform2f(uniforms.res, canvas.width, canvas.height)
    gl!.uniform1f(uniforms.time, time)
    gl!.uniform1f(uniforms.gather, gather)
    gl!.uniform1f(uniforms.scatter, scatter)
    gl!.uniform1f(uniforms.density, Math.max(config.density, 0))
    gl!.uniform1f(uniforms.scale, Math.max(config.scale, 0.05))
    gl!.uniform1f(uniforms.opacity, Math.min(Math.max(config.opacity, 0), 1))
    gl!.uniform3f(uniforms.tint, tint[0], tint[1], tint[2])
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4)

    // Fully hidden and nothing left to animate — stop drawing until the
    // next show(); a covered screen keeps drifting so the pause reads as
    // weather, not a freeze-frame.
    if (gather <= 0 && scatter >= 1 && tweens.length === 0) {
      running = false
      return
    }
    raf = requestAnimationFrame(frame)
  }

  let lastTick = 0
  function startLoop() {
    if (destroyed || running) return
    running = true
    lastTick = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const observer = new ResizeObserver(() => {
    syncSize()
    startLoop()
  })
  observer.observe(canvas)

  return {
    show(duration = 1600) {
      syncTint()
      syncSize()
      const finish = () => startLoop()
      if (prefersReducedMotion()) {
        gather = 1
        scatter = 0
        finish()
        return Promise.resolve()
      }
      return new Promise<void>((resolve) => {
        tween('scatter', 0, Math.min(420, duration * 0.4), easeOutCubic)
        tween('gather', 1, duration, easeInOutCubic, () => {
          finish()
          resolve()
        })
      })
    },
    hide(duration = 1400) {
      const finish = () => {
        gather = 0
        scatter = 1
        startLoop()
        resolve()
      }
      let resolve = () => {}
      const promise = new Promise<void>((r) => { resolve = r })
      if (prefersReducedMotion()) {
        gather = 0
        scatter = 1
        startLoop()
        resolve()
        return promise
      }
      tween('gather', 0, duration, easeInOutCubic)
      tween('scatter', 1, duration * 0.78, easeInQuad, finish)
      return promise
    },
    snap(state) {
      gather = state === 'shown' ? 1 : 0
      scatter = state === 'shown' ? 0 : 1
      tweens = []
      startLoop()
    },
    setOptions(next) {
      Object.assign(config, next)
      syncTint()
      syncSize()
      startLoop()
    },
    destroy() {
      destroyed = true
      cancelAnimationFrame(raf)
      observer.disconnect()
      gl!.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
