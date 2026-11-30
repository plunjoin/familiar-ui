#!/usr/bin/env node
/**
 * Browser verification for the BreathingRing light band.
 *
 * Drives Edge headless over CDP against the docs dev server: checks the
 * three wrapped controls render, the conic band is masked to a ring, the
 * lap and breath animations actually advance, the ring follows each
 * child's radius, colour and rhythm reach the CSS variables, the pause
 * control turns the band off, and reduced motion holds it still.
 * Writes screenshots and prints a pass/fail report.
 *
 * Usage: npm run dev -- --port 5196    # from familiar-vue/
 *        node tools/verify-breathing.mjs [url]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const EDGE = process.env.EDGE_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = (process.argv[2] || 'http://127.0.0.1:5196/').replace(/\/$/, '')
const PORT = 9342
const OUT = resolve('verification')
const ROUTE = '/#/components/loading'
mkdirSync(OUT, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'fv-breathing-verify-'))
const edge = spawn(EDGE, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--hide-scrollbars',
  '--enable-unsafe-swiftshader',
  '--use-angle=swiftshader',
  '--window-size=1440,1000',
  'about:blank',
], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const checks = []
function check(name, pass, detail) {
  checks.push({ name, pass: Boolean(pass), detail })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${pass ? '' : `  ${JSON.stringify(detail)}`}`)
}

async function waitForTarget() {
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`)
      if (res.ok) {
        const page = (await res.json()).find((t) => t.type === 'page' && t.webSocketDebuggerUrl)
        if (page) return page
      }
    } catch { /* starting */ }
    await sleep(150)
  }
  throw new Error('no Edge target')
}

const target = await waitForTarget()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res, rej) => {
  ws.addEventListener('open', res, { once: true })
  ws.addEventListener('error', rej, { once: true })
})

let nextId = 0
const pending = new Map()
const consoleErrors = []
const exceptions = []
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data)
  if (msg.id) {
    const entry = pending.get(msg.id)
    if (!entry) return
    pending.delete(msg.id)
    if (msg.error) entry.reject(new Error(`${msg.error.message} (${msg.error.code})`))
    else entry.resolve(msg.result)
    return
  }
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(' '))
  } else if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails
    exceptions.push(d.exception?.description || d.text)
  }
})

function send(method, params = {}) {
  return new Promise((resolvePromise, reject) => {
    const id = ++nextId
    pending.set(id, { resolve: resolvePromise, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
}

async function clickSelector(selector) {
  const point = await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)})
    if (!el) return null
    const rect = el.getBoundingClientRect()
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, text: el.textContent.trim() }
  })()`)
  if (!point) throw new Error(`no element for ${selector}`)
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1,
  })
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1,
  })
  return point.text
}

async function evaluate(expression) {
  const run = async () => {
    const result = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    })
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text)
    }
    return result.result.value
  }
  // An undefined result means the page was mid-reload (Vite HMR); retry.
  let value = await run()
  if (value === undefined) {
    await sleep(500)
    value = await run()
  }
  return value
}

try {
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false,
  })
  await send('Page.navigate', { url: `${BASE}${ROUTE}` })

  // Wait for the demo chunk and the three wrapped controls.
  let count = 0
  for (let i = 0; i < 80; i++) {
    await sleep(250)
    count = await evaluate(`document.querySelectorAll('.cl-rings .fv-ring').length`).catch(() => 0)
    if (count >= 3) break
  }
  check('three breathing rings render', count === 3, { count })

  await evaluate(`document.querySelector('.cl-rings').scrollIntoView({ block: 'center' })`)
  await sleep(900)

  const rings = await evaluate(`(() => {
    return [...document.querySelectorAll('.cl-rings .fv-ring')].map((el) => {
      const band = el.querySelector('.fv-ring__band')
      const child = [...el.children].find((node) => !node.classList.contains('fv-ring__band'))
      const style = getComputedStyle(el)
      const bandStyle = getComputedStyle(band)
      return {
        tag: child.tagName.toLowerCase(),
        classes: el.className,
        hasBand: Boolean(band),
        color: style.getPropertyValue('--fv-ring-color').trim(),
        radius: style.getPropertyValue('--fv-ring-radius').trim(),
        thickness: style.getPropertyValue('--fv-ring-thickness').trim(),
        speed: style.getPropertyValue('--fv-ring-speed').trim(),
        beat: style.getPropertyValue('--fv-ring-beat').trim(),
        childRadius: getComputedStyle(child).borderRadius,
        background: bandStyle.backgroundImage,
        mask: bandStyle.maskImage || bandStyle.webkitMaskImage,
        animation: bandStyle.animationName,
        animationDuration: bandStyle.animationDuration,
        ariaBusy: el.getAttribute('aria-busy'),
      }
    })
  })()`)

  const tags = rings.map((ring) => ring.tag)
  check('rings wrap button/input/button', JSON.stringify(tags) === JSON.stringify(['button', 'input', 'button']), tags)
  check('every ring has a band', rings.every((ring) => ring.hasBand), rings)
  check('bands are conic gradients', rings.every((ring) => ring.background.includes('conic-gradient')), rings.map((r) => r.background.slice(0, 80)))
  check('bands are masked to the border', rings.every((ring) => ring.mask && ring.mask.includes('linear-gradient')), rings.map((r) => r.mask))
  check('lap and breath both animate', rings.every((ring) => ring.animation.includes('fv-ring-lap') && ring.animation.includes('fv-ring-breathe')), rings.map((r) => r.animation))
  check('default rhythm is 2.6s', rings.every((ring) => ring.speed === '2.6s' && ring.beat === '2.6s' && ring.animationDuration === '2.6s, 2.6s'), rings.map((r) => [r.speed, r.beat, r.animationDuration]))
  check('ring follows the input radius', rings[1].radius === rings[1].childRadius, { radius: rings[1].radius, childRadius: rings[1].childRadius })
  check('explicit radii are honoured', rings[0].radius === '999px' && rings[2].radius === '12px', rings.map((r) => r.radius))
  check('custom colours reach the band', rings[0].color === '#8ab4ff' && rings[1].color === '#8ee6c0' && rings[2].color === '#ffb36b', rings.map((r) => r.color))
  check('wrapper marks itself busy', rings.every((ring) => ring.ariaBusy === 'true'), rings.map((r) => r.ariaBusy))

  // Sample the band twice: the conic angle must turn and the opacity must breathe.
  const motion = await evaluate(`new Promise((done) => {
    const band = document.querySelector('.cl-rings .fv-ring__band')
    const read = () => {
      const cs = getComputedStyle(band)
      return {
        angle: cs.getPropertyValue('--fv-ring-angle').trim(),
        opacity: cs.opacity,
        glow: cs.filter,
      }
    }
    const first = read()
    setTimeout(() => {
      done({
        first,
        second: read(),
        animations: band.getAnimations().map((a) => ({
          name: a.animationName,
          state: a.playState,
          time: Math.round(a.currentTime || 0),
        })),
      })
    }, 650)
  })`)
  check('conic angle turns around the border', motion.first.angle !== motion.second.angle && motion.second.angle !== '', motion)
  check('band opacity breathes', motion.first.opacity !== motion.second.opacity, motion)
  check('both animations are running', motion.animations.length === 2 && motion.animations.every((a) => a.state === 'running'), motion.animations)

  // Pause control removes the animation and fades the band out.
  const pauseLabel = await clickSelector('.cl-ring-controls button')
  await sleep(450)
  const paused = await evaluate(`(() => {
    const el = document.querySelector('.cl-rings .fv-ring')
    const band = el.querySelector('.fv-ring__band')
    const cs = getComputedStyle(band)
    return {
      active: el.classList.contains('fv-ring--active'),
      animation: cs.animationName,
      opacity: cs.opacity,
      button: document.querySelector('.cl-ring-controls button').textContent.trim(),
    }
  })()`)
  check('pause turns the band off', !paused.active && paused.animation === 'none' && Number(paused.opacity) === 0, { pauseLabel, paused })
  await clickSelector('.cl-ring-controls button')
  await sleep(300)
  const resumed = await evaluate(`(() => {
    const el = document.querySelector('.cl-rings .fv-ring')
    const band = el.querySelector('.fv-ring__band')
    return { active: el.classList.contains('fv-ring--active'), animation: getComputedStyle(band).animationName }
  })()`)
  check('resume lights it again', resumed.active && resumed.animation.includes('fv-ring-lap'), resumed)

  // Rhythm control re-times both the lap and the breath.
  await evaluate(`(() => {
    const input = document.querySelector('.cl-ring-controls input[type="range"]')
    input.value = '4.2'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  })()`)
  await sleep(180)
  const retuned = await evaluate(`[...document.querySelectorAll('.cl-rings .fv-ring')].map((el) => {
    const style = getComputedStyle(el)
    return [style.getPropertyValue('--fv-ring-speed').trim(), style.getPropertyValue('--fv-ring-beat').trim()]
  })`)
  check('rhythm control re-times every ring', retuned.every((pair) => pair[0] === '4.2s' && pair[1] === '4.2s'), retuned)

  // Reduced motion: the band holds a steady lit ring.
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  })
  await sleep(250)
  const reduced = await evaluate(`(() => {
    const band = document.querySelector('.cl-rings .fv-ring__band')
    const cs = getComputedStyle(band)
    return { animation: cs.animationName, opacity: cs.opacity }
  })()`)
  check('reduced motion holds the band still', reduced.animation === 'none' && Number(reduced.opacity) === 0.9, reduced)
  await send('Emulation.setEmulatedMedia', { features: [] })
  await sleep(250)
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 4, y: 4 })
  await evaluate(`(() => { document.activeElement?.blur(); return true })()`)

  // Screenshot live, then crop the panel with the band held at the top of a breath.
  const live = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
  writeFileSync(join(OUT, 'breathing-ring.png'), Buffer.from(live.data, 'base64'))
  console.log(`screenshot: ${join(OUT, 'breathing-ring.png')}`)

  await evaluate(`(() => {
    const input = document.querySelector('.cl-ring-controls input[type="range"]')
    input.value = '2.6'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    return true
  })()`)
  await sleep(200)
  const panel = await evaluate(`(() => {
    const el = document.querySelector('.cl-rings')
    const rect = el.getBoundingClientRect()
    return { x: rect.x + window.scrollX, y: rect.y + window.scrollY, width: rect.width, height: rect.height }
  })()`)
  await evaluate(`(() => {
    for (const band of document.querySelectorAll('.cl-rings .fv-ring__band')) {
      for (const anim of band.getAnimations()) {
        anim.pause()
        anim.currentTime = 1300
      }
    }
    return true
  })()`)
  await sleep(160)
  const peak = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: panel.x, y: panel.y, width: panel.width, height: panel.height, scale: 2 },
    captureBeyondViewport: true,
  })
  writeFileSync(join(OUT, 'breathing-ring-peak.png'), Buffer.from(peak.data, 'base64'))
  console.log(`screenshot: ${join(OUT, 'breathing-ring-peak.png')}`)

  const closeup = await evaluate(`(() => {
    const el = [...document.querySelectorAll('.cl-rings .fv-ring')][1]
    const rect = el.getBoundingClientRect()
    return { x: rect.x + window.scrollX - 10, y: rect.y + window.scrollY - 10, width: rect.width + 20, height: rect.height + 20 }
  })()`)
  const close = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: closeup.x, y: closeup.y, width: closeup.width, height: closeup.height, scale: 4 },
    captureBeyondViewport: true,
  })
  writeFileSync(join(OUT, 'breathing-ring-closeup.png'), Buffer.from(close.data, 'base64'))
  console.log(`screenshot: ${join(OUT, 'breathing-ring-closeup.png')}`)

  check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 5))
  check('no uncaught exceptions', exceptions.length === 0, exceptions.slice(0, 5))

  const failed = checks.filter((entry) => !entry.pass)
  writeFileSync(
    join(OUT, 'breathing-ring-report.json'),
    `${JSON.stringify({ url: `${BASE}${ROUTE}`, checks, consoleErrors, exceptions }, null, 2)}\n`,
  )
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`)
  process.exitCode = failed.length === 0 ? 0 : 1
} finally {
  try { ws.close() } catch { /* already closed */ }
  try { edge.kill() } catch { /* already gone */ }
  await sleep(400)
  try { rmSync(profile, { recursive: true, force: true }) } catch { /* windows lock */ }
}
