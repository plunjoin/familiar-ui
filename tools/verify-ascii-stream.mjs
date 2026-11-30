#!/usr/bin/env node
/**
 * Browser verification for the AsciiStream demo page.
 *
 * Drives Edge headless over CDP (rAF actually runs, unlike a hidden preview
 * pane). Opens the ascii-stream component page, fires a fake SSE stream,
 * and checks that the churn band appears, the settled prefix grows, the
 * stream eventually settles exactly, and skip() ends the sweep instantly.
 * Writes screenshots and a pass/fail report under verification/.
 *
 * Usage: node tools/verify-ascii-stream.mjs [url]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const EDGE = process.env.EDGE_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = (process.argv[2] || 'http://127.0.0.1:5183/').replace(/\/$/, '')
const PORT = Number(process.env.CDP_PORT || 9337)
const OUT_DIR = resolve('verification')

mkdirSync(OUT_DIR, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'familiar-vue-ascii-'))
const edge = spawn(EDGE, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--hide-scrollbars',
  '--window-size=1440,1000',
  'about:blank',
], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const checks = []
function check(name, pass, detail) {
  checks.push({ name, pass: Boolean(pass), detail })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${pass ? '' : `  ${JSON.stringify(detail)}`}`)
  return Boolean(pass)
}

async function waitForTarget() {
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`)
      if (res.ok) {
        const targets = await res.json()
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl)
        if (page) return page
      }
    } catch { /* browser still starting */ }
    await sleep(150)
  }
  throw new Error('Timed out waiting for the Edge DevTools target')
}

const target = await waitForTarget()
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res, rej) => {
  ws.addEventListener('open', res, { once: true })
  ws.addEventListener('error', rej, { once: true })
})

let nextId = 0
const pending = new Map()
const consoleEvents = []
const exceptionEvents = []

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
  if (msg.method === 'Runtime.consoleAPICalled') {
    const { type, args = [] } = msg.params
    consoleEvents.push({ type, text: args.map((a) => a.value ?? a.description ?? a.type).join(' ') })
  } else if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails
    exceptionEvents.push({ text: d.text, description: d.exception?.description ?? '' })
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

async function screenshot(name) {
  await evaluate(
    'document.querySelector(".asx-panel")?.scrollIntoView({ block: "center" })',
  ).catch(() => {})
  await sleep(250)
  const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  writeFileSync(join(OUT_DIR, name), Buffer.from(data, 'base64'))
}

async function waitReady() {
  for (let i = 0; i < 150; i++) {
    try {
      if (await evaluate('document.readyState') === 'complete') return
    } catch { /* navigation in progress */ }
    await sleep(100)
  }
}

/** Poll until `fn` returns truthy or the budget runs out. */
async function waitFor(fn, timeout = 15000, step = 120) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const value = await fn()
    if (value) return value
    await sleep(step)
  }
  return null
}

let fullLength = 0

const stats = () => evaluate(`(() => {
  const settled = document.querySelector('.fv-ascii-stream__settled')
  const cells = document.querySelectorAll('.fv-ascii-stream__cell')
  const caret = document.querySelector('.fv-ascii-stream__caret')
  const status = document.querySelector('.asx-foot span')
  return {
    settledLength: settled ? settled.textContent.length : -1,
    churnCount: document.querySelectorAll('.fv-ascii-stream__cell.is-churn').length,
    cellCount: cells.length,
    hasCaret: Boolean(caret),
    status: status ? status.textContent.trim() : '',
  }
})()`)

// ── Run ────────────────────────────────────────────────────────────────
try {
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: `${BASE}/#/components/ascii-stream` })
  await waitReady()

  const sendButton = await waitFor(() => evaluate(
    'document.querySelector(".asx-send") ? document.querySelector(".asx-send").textContent : null',
  ), 10000)
  check('demo page renders', Boolean(sendButton), { sendButton })

  // Idle state before anything is sent: caret alone, nothing settled.
  const idle = await stats()
  check('idle caret blinks', idle.hasCaret && idle.settledLength === 0, idle)

  // Fire the fake SSE stream.
  await evaluate('document.querySelector(".asx-send").click()')

  // Mid-stream: the band is churning and the settled prefix is growing.
  const mid = await waitFor(async () => {
    const s = await stats()
    return s.churnCount > 0 && s.settledLength > 0 ? s : null
  }, 8000)
  check('churn band sweeps while streaming', Boolean(mid), mid ?? { exceptions: exceptionEvents, consoleErrors: consoleEvents.filter((e) => e.type === 'error') })
  if (mid) {
    await screenshot('09-ascii-stream-sweep.png')
    const again = await stats()
    check('settled prefix grows', again.settledLength >= mid.settledLength, { mid, again })
  }

  // The demo reports Settled only when the fake stream has finished AND the
  // band has cooled. Between chunks the band rests empty for a frame, so
  // cellCount alone is not an end signal.
  const done = await waitFor(async () => {
    const s = await stats()
    return s.status === 'Settled' ? s : null
  }, 25000)
  check('stream settles', Boolean(done), done)
  if (done) {
    await screenshot('10-ascii-stream-settled.png')
    // The settled text must be stable and complete: same length twice in a
    // row, no live cells, at least the bulk of the canned answer.
    const again = await stats()
    check('settled text is stable', again.settledLength === done.settledLength, { done, again })
    check('no live cells after settle', again.cellCount === 0, again)
    check('settled text is complete', again.settledLength >= 100, again)
    fullLength = again.settledLength
  }

  // skip() settles whatever arrived so far, instantly: the fake stream is
  // stopped, so the length is stable and strictly a prefix of the answer.
  await evaluate('document.querySelector(".asx-send").click()')
  await sleep(500)
  await evaluate(`
    [...document.querySelectorAll('button')]
      .find((b) => b.textContent.trim() === 'Skip the sweep')
      ?.click()
  `)
  const skipped = await waitFor(async () => {
    const s = await stats()
    if (s.status !== 'Settled' || s.cellCount !== 0 || s.settledLength === 0) return null
    const again = await stats()
    return again.settledLength === s.settledLength ? s : null
  }, 3000)
  check('skip settles instantly', Boolean(skipped), skipped ?? { fullLength })

  // Clean page: no page errors, no errors in the console.
  const errors = consoleEvents.filter((e) => e.type === 'error')
  check('no console errors', errors.length === 0, errors)
  check('no page exceptions', exceptionEvents.length === 0, exceptionEvents)
} catch (error) {
  check('verification script completed', false, {
    error: String(error),
    exceptions: exceptionEvents,
    consoleErrors: consoleEvents.filter((e) => e.type === 'error'),
  })
}

edge.kill()
const failed = checks.filter((c) => !c.pass)
writeFileSync(
  join(OUT_DIR, 'ascii-stream-report.json'),
  JSON.stringify({ url: BASE, passed: failed.length === 0, checks }, null, 2),
)
console.log(failed.length === 0 ? 'ALL PASS' : `${failed.length} FAIL`)
process.exit(failed.length === 0 ? 0 : 1)


