#!/usr/bin/env node
/**
 * One-off headless verification for the Text Stream rename and its two
 * effects: plain (ghost ink + caret, no churn) and ascii (churn glyphs).
 * Drives Edge headless over CDP — rAF actually runs there, unlike a hidden
 * preview pane. Usage: node tools/verify-text-stream.mjs [url]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const EDGE = process.env.EDGE_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = (process.argv[2] || 'http://127.0.0.1:5194/').replace(/\/$/, '')
const PORT = Number(process.env.CDP_PORT || 9337)
const OUT_DIR = resolve('verification')

mkdirSync(OUT_DIR, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'familiar-vue-ts-verify-'))
const edge = spawn(EDGE, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--remote-debugging-address=127.0.0.1',
  `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--hide-scrollbars', '--window-size=1440,1000', 'about:blank',
], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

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
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data)
  if (msg.id && pending.has(msg.id)) {
    const entry = pending.get(msg.id)
    pending.delete(msg.id)
    msg.error ? entry.reject(new Error(msg.error.message)) : entry.resolve(msg.result)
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
    expression, awaitPromise: true, returnByValue: true, userGesture: true,
  })
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text)
  }
  return result.result.value
}

async function screenshot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  const path = join(OUT_DIR, name)
  writeFileSync(path, Buffer.from(data, 'base64'))
  return path
}

try {
  await send('Page.enable')
  await send('Page.navigate', { url: `${BASE}/#/components/text-stream` })
  await sleep(2500)

  // ── the code prompt, so the answer also carries a fenced code block ──
  await evaluate(`[...document.querySelectorAll('.asx-prompt')]
    .find((b) => b.textContent.includes('Show me the code'))?.click()`)
  await sleep(300)

  // ── plain effect (default): ghost cells, no churn ─────────────────────
  await evaluate(`document.querySelector('.asx-send').click()`)
  let plainHadGhost = false
  let plainNoChurn = true
  let sawCaret = false
  for (let i = 0; i < 40; i++) {
    const s = await evaluate(`(() => {
      const a = document.querySelector('.asx-answer')
      return {
        ghosts: a.querySelectorAll('.fv-text-stream__cell.is-ghost').length,
        churns: a.querySelectorAll('.fv-text-stream__cell.is-churn').length,
        caret: !!a.querySelector('.fv-text-stream__caret'),
      }
    })()`)
    if (s.ghosts > 0) plainHadGhost = true
    if (s.churns > 0) plainNoChurn = false
    if (s.caret) sawCaret = true
    if (i === 8) await screenshot('text-stream-plain.png')
    await sleep(120)
  }
  console.log(`plain: ghostCells=${plainHadGhost} noChurn=${plainNoChurn} caret=${sawCaret}`)
  await screenshot('text-stream-plain-settled.png')

  // ── ascii effect: churn glyphs, no ghosts ─────────────────────────────
  await evaluate(`(() => {
    const sel = document.querySelector('select[aria-label="Which reveal the sweep performs"]')
    sel.value = 'ascii'
    sel.dispatchEvent(new Event('change'))
  })()`)
  await sleep(200)
  await evaluate(`document.querySelector('.asx-send').click()`)
  let sawGhost = false
  let asciiChurn = false
  let asciiNoGhost = true
  for (let i = 0; i < 40; i++) {
    const s = await evaluate(`(() => {
      const a = document.querySelector('.asx-answer')
      return {
        ghosts: a.querySelectorAll('.fv-text-stream__cell.is-ghost').length,
        churns: a.querySelectorAll('.fv-text-stream__cell.is-churn').length,
      }
    })()`)
    if (s.ghosts > 0) asciiNoGhost = false
    if (s.churns > 0) asciiChurn = true
    if (i === 8) await screenshot('text-stream-ascii.png')
    await sleep(120)
  }
  console.log(`ascii: churnCells=${asciiChurn} noGhost=${asciiNoGhost}`)
  await sleep(2500)

  // ── settle state + the nested copy-field code card ────────────────────
  const final = await evaluate(`(() => {
    const a = document.querySelector('.asx-answer')
    const slab = a.querySelector('.fv-cpy-code')
    return {
      status: document.querySelector('.asx-foot span')?.textContent,
      proseLens: [...a.querySelectorAll('.fv-text-stream__settled')].map((s) => s.textContent.length),
      codeLines: slab ? slab.querySelectorAll('.fv-cpy-ln').length : 0,
      highlighted: slab ? slab.querySelectorAll('[data-tok="k"], [data-tok="f"], [data-tok="s"]').length : 0,
      cardRight: slab ? Math.round(slab.getBoundingClientRect().right) : 0,
      panelRight: Math.round(document.querySelector('.asx-panel').getBoundingClientRect().right),
    }
  })()`)
  console.log('final:', JSON.stringify(final))
  await screenshot('text-stream-final.png')

  const pass =
    plainHadGhost && sawCaret && plainNoChurn &&
    asciiChurn && asciiNoGhost && sawGhost === false &&
    final.status === 'Settled' &&
    final.codeLines === 7 && final.highlighted > 0 &&
    final.cardRight <= final.panelRight
  console.log(JSON.stringify({ sawGhost, sawCaret, plainNoChurn, asciiChurn, asciiNoGhost, status: final.status, codeLines: final.codeLines, highlighted: final.highlighted, fits: final.cardRight <= final.panelRight }))
  console.log(pass ? 'ALL PASS' : 'CHECK FAILED')
} finally {
  ws.close()
  edge.kill()
  try { rmSync(profile, { recursive: true, force: true }) } catch { /* Edge may linger on the profile */ }
}
