#!/usr/bin/env node
/**
 * Browser verification for the Cloud Loading family.
 *
 * Drives Edge headless over CDP against the docs dev server: the plain
 * spinner row, the inline CloudLoading cycle over the stage card (gather
 * pixel coverage, hold label, dissipate teardown, dissipated timestamp)
 * and the fullscreen pass over the whole page. Writes screenshots and
 * prints a pass/fail report.
 *
 * Usage: npm run dev       # 127.0.0.1:5182
 *        node tools/verify-loading.mjs [url]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const EDGE = process.env.EDGE_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = (process.argv[2] || 'http://127.0.0.1:5182/').replace(/\/$/, '')
const PORT = 9341
const OUT = resolve('verification')
const ROUTE = '/#/components/loading'
mkdirSync(OUT, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'fvr-loading-verify-'))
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

async function waitReady() {
  for (let i = 0; i < 150; i++) {
    try {
      if (await evaluate('document.readyState') === 'complete') return
    } catch { /* navigation */ }
    await sleep(100)
  }
}

async function shot(name, selector) {
  const rect = await evaluate(`(() => {
    const el = ${selector ? `document.querySelector(${JSON.stringify(selector)})` : 'document.body'};
    if (!el) return null;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    return { x: Math.max(0, r.left + scrollX - 14), y: Math.max(0, r.top + scrollY - 14),
             width: Math.min(r.width + 28, innerWidth), height: Math.min(r.height + 28, innerHeight) };
  })()`)
  await sleep(250)
  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    ...(rect ? { clip: { ...rect, scale: 1 } } : {}),
  })
  const path = join(OUT, name)
  writeFileSync(path, Buffer.from(data, 'base64'))
  return path
}

/* Average alpha of the WebGL canvas inside the overlay, 0..1. The drawing
 * buffer is only valid within the frame that drew it, so the read is issued
 * from a rAF callback ordered after the engine's own (registered earlier),
 * while the pixels are still live. */
function readCoverage() {
  return evaluate(`new Promise((resolve) => requestAnimationFrame(() => {
    const canvas = document.querySelector('.fv-cloud-loading canvas')
    if (!canvas) return resolve(null)
    const gl = canvas.getContext('webgl')
    if (!gl) return resolve(null)
    const px = new Uint8Array(4)
    let sum = 0
    for (let i = 0; i < 25; i++) {
      const x = Math.floor((i % 5 + 0.5) / 5 * canvas.width)
      const y = Math.floor((Math.floor(i / 5) + 0.5) / 5 * canvas.height)
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
      sum += px[3]
    }
    resolve(sum / (25 * 255))
  }))`)
}

await send('Page.enable')
await send('Runtime.enable')
await send('Page.navigate', { url: `${BASE}${ROUTE}` })
await waitReady()

// The demo is an async chunk; wait for the view and its spinner row.
let ready = false
for (let i = 0; i < 50 && !ready; i++) {
  ready = await evaluate(`document.querySelectorAll('.fv-loading').length >= 4`)
    && await evaluate(`document.querySelector('h1,h2')?.textContent?.trim() === 'Cloud Loading'`)
  if (!ready) await sleep(200)
}

check('page renders the Cloud Loading view', ready)

/* Poll until `expression` is true; keeps states from racing fixed sleeps. */
async function poll(expression, timeout = 10000, interval = 200) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    try {
      if (await evaluate(expression) === true) return true
    } catch { /* mid-reload */ }
    await sleep(interval)
  }
  return false
}

const spinnerSizes = await evaluate(`document.querySelectorAll('.fv-loading').length >= 4`)
const spinnerIndeterminate = await evaluate(`!!document.querySelector('.fv-loading__arc.is-indeterminate')`)
const spinnerDeterminate = await evaluate(`[...document.querySelectorAll('.fv-loading__label')]
  .some(l => /Uploading/.test(l.textContent) && /\\d+%/.test(l.textContent))`)
check('plain spinner row shows three sizes + determinate',
  spinnerSizes && spinnerIndeterminate && spinnerDeterminate,
  { spinnerSizes, spinnerIndeterminate, spinnerDeterminate })

/* ── Inline cycle over the stage card ─────────────────────────────────── */
const dissipatedBefore = await evaluate(`document.querySelector('.cl-state')?.textContent?.trim()`)

// Click and sample canvas alpha every 60ms from inside the page, so the
// gather's coverage curve is measured without CDP round-trip jitter.
const gatherStats = await evaluate(`new Promise((resolve) => {
  const samples = []
  const read = () => {
    const canvas = document.querySelector('.fv-cloud-loading canvas')
    if (!canvas) return null
    const gl = canvas.getContext('webgl')
    if (!gl) return null
    const px = new Uint8Array(4)
    let sum = 0
    for (let i = 0; i < 25; i++) {
      const x = Math.floor((i % 5 + 0.5) / 5 * canvas.width)
      const y = Math.floor((Math.floor(i / 5) + 0.5) / 5 * canvas.height)
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
      sum += px[3]
    }
    return sum / (25 * 255)
  }
  ;[...document.querySelectorAll('button')].find(b => b.textContent.includes('Deploy again'))?.click()
  const t0 = performance.now()
  const timer = setInterval(() => {
    const cov = read()
    if (cov != null) samples.push(cov)
    const holding = document.querySelector('.fv-cloud-loading')?.classList.contains('is-holding')
    if (holding || performance.now() - t0 > 9000) {
      clearInterval(timer)
      resolve({
        count: samples.length,
        first: samples[0] ?? null,
        min: samples.length ? Math.min(...samples) : null,
        max: samples.length ? Math.max(...samples) : null,
      })
    }
  }, 60)
})`)

check('overlay mounts with canvas while gathering', (gatherStats?.count ?? 0) >= 3, gatherStats)
check('gather starts from an open sky (first sample < 0.4)', gatherStats.first != null && gatherStats.first < 0.4, gatherStats)
check('gather covers progressively (max sample > 0.5)', gatherStats.max != null && gatherStats.max > 0.5, gatherStats)
await shot('loading-inline-gathering.png', '.fv-cloud-loading')

const holdingSeen = await poll(`document.querySelector('.fv-cloud-loading')?.classList.contains('is-holding') === true`, 8000)
check('reaches holding phase after gather', holdingSeen)
const holdCoverage = await readCoverage()
check('hold: screen fully covered (alpha > 0.9)', holdCoverage > 0.9, { holdCoverage })
check('hold: label surfaces with live percentage',
  await evaluate(`/Deploying · \\d+%/.test(document.querySelector('.fv-cloud-loading .fv-cloud-label')?.textContent ?? '')`))
await shot('loading-inline-holding.png', '.fv-cloud-loading')

// Deploy window is ~5.9s, dissipate 1.2s; poll past both.
const goneSeen = await poll(`!document.querySelector('.fv-cloud-loading')`, 16000)
const dissipatedAfter = await evaluate(`document.querySelector('.cl-state')?.textContent?.trim()`)
check('overlay unmounts after dissipate', goneSeen)
check('dissipated event updated the stage note', dissipatedBefore !== dissipatedAfter, { dissipatedBefore, dissipatedAfter })

/* ── Fullscreen pass ──────────────────────────────────────────────────── */
const clicked = await evaluate(`(() => {
  const btn = [...document.querySelectorAll('button')].find(b => b.textContent.includes('Cover the whole page'))
  if (!btn) return 'no-button'
  btn.click()
  return 'clicked'
})()`)
const fsSeen = await poll(`!!document.querySelector('body > .fv-cloud-loading')`, 5000)
check('fullscreen overlay teleports to body', fsSeen === true, { clicked })
await poll(`document.querySelector('body > .fv-cloud-loading')?.classList.contains('is-holding') === true`, 6000)
const fsMounted = await evaluate(`(() => {
  const el = document.querySelector('body > .fv-cloud-loading')
  if (!el) return null
  const r = el.getBoundingClientRect()
  return { fullscreen: el.dataset.fullscreen !== undefined, covers: r.width >= innerWidth - 2 && r.height >= innerHeight - 2, position: getComputedStyle(el).position }
})()`)
check('fullscreen overlay covers the viewport', !!fsMounted && fsMounted.fullscreen && fsMounted.covers && fsMounted.position === 'fixed', fsMounted)
const fsCoverage = await readCoverage()
check('fullscreen hold: fully covered (alpha > 0.9)', fsCoverage > 0.9, { fsCoverage })
await shot('loading-fullscreen-holding.png')

const fsGone = await poll(`!document.querySelector('.fv-cloud-loading')`, 12000)
check('fullscreen overlay unmounts after dissipate', fsGone)

check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 3))
check('no page exceptions', exceptions.length === 0, exceptions.slice(0, 3))

const failed = checks.filter((c) => !c.pass)
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`)
writeFileSync(join(OUT, 'loading-report.json'), JSON.stringify({ checks, consoleErrors, exceptions }, null, 2))

ws.close()
edge.kill()
try { rmSync(profile, { recursive: true, force: true }) } catch { /* Edge may linger briefly */ }
process.exit(failed.length ? 1 : 0)
