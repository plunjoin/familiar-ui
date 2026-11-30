#!/usr/bin/env node
/**
 * Browser verification for the merged <InputField> family.
 *
 * Drives headless Edge over CDP with a visible page (so rAF actually runs),
 * opens the input-field demo, exercises all nine variants and writes
 * screenshots plus a pass/fail report under verification/inputs/.
 *
 * Usage: node tools/verify-inputs.mjs [url]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const EDGE = process.env.EDGE_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = (process.argv[2] || 'http://127.0.0.1:5192/').replace(/\/$/, '')
const PORT = Number(process.env.CDP_PORT || 9336)
const OUT_DIR = resolve('verification/inputs')
const VIEW = { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }

mkdirSync(OUT_DIR, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'familiar-vue-inputs-'))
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
    exceptionEvents.push({ text: d.text, description: d.exception?.description ?? '', url: d.url, line: d.lineNumber })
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
  // Bring the stage into frame; the demo sits below the page header.
  await evaluate(`(() => {
    const stage = document.querySelector('.input-stage');
    if (stage) stage.scrollIntoView({ block: 'center' });
    return true;
  })()`).catch(() => {})
  await sleep(350)
  const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  writeFileSync(join(OUT_DIR, name), Buffer.from(data, 'base64'))
}

/** Capture the frame as it stands — for a moving body, waiting for the
 *  stage to settle defeats the point. */
async function screenshotNow(name) {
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

async function open(path, settle = 1600) {
  await send('Page.navigate', { url: `${BASE}${path}` })
  await waitReady()
  await sleep(settle)
}

function variant(name) {
  return evaluate(`(async () => {
    const button = [...document.querySelectorAll('.segmented button')]
      .find((node) => node.textContent.trim() === ${JSON.stringify(name)});
    if (!button) return false;
    button.click();
    await new Promise((r) => setTimeout(r, 420));
    return document.querySelector('.fv-inp')?.dataset.variant ?? null;
  })()`)
}

function setValue(selector, value) {
  return evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`)
}

function pressKey(selector, key) {
  return evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    el.focus();
    el.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)}, bubbles: true, cancelable: true }));
    return true;
  })()`)
}

function pointerDown(selector) {
  return evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    return true;
  })()`)
}

await send('Runtime.enable')
await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', VIEW)

/* ── mount ────────────────────────────────────────────────────────────── */
await open('/#/components/input-field', 2200)
await evaluate(`window.__inputRejections = []; window.addEventListener('unhandledrejection', (e) => {
  window.__inputRejections.push(String(e.reason && (e.reason.stack || e.reason.message || e.reason)));
})`)
const mounted = await evaluate(`({
  hidden: document.hidden,
  title: document.title,
  h1: document.querySelector('h1')?.textContent?.trim(),
  variant: document.querySelector('.fv-inp')?.dataset.variant,
  label: document.querySelector('.fv-inp-lbi-label')?.textContent?.trim(),
  field: !!document.querySelector('.fv-inp-lbi-field'),
  install: document.querySelector('.install-card')?.textContent?.replace(/\\s+/g, ' ').trim()
})`)
check('the input demo mounts on its route', mounted.hidden === false && mounted.h1 === 'Input Field', mounted)
check('the label variant is the default', mounted.variant === 'label' && mounted.field && mounted.label === 'Email', mounted)
check('the install card marks the component internal', /^Internal/.test(mounted.install || '') && /Not part of the published package/.test(mounted.install || ''), mounted.install)
await screenshot('00-label.png')

/* ── password ─────────────────────────────────────────────────────────── */
check('the variant switch selects password', await variant('Password') === 'password')
await setValue('.fv-inp-pws-input', 'Abcdef12!')
await sleep(250)
const password = await evaluate(`({
  segments: [...document.querySelectorAll('.fv-inp-pws-seg i')].filter((i) => i.hasAttribute('data-on')).length,
  rules: [...document.querySelectorAll('.fv-inp-pws-rules li')].filter((li) => li.hasAttribute('data-met')).length,
  word: document.querySelector('.fv-inp-pws-word')?.textContent?.trim()
})`)
check('password fills the meter and every rule', password.segments === 4 && password.rules === 4 && password.word === 'Strong', password)
await screenshot('01-password.png')

/* ── code ─────────────────────────────────────────────────────────────── */
check('the variant switch selects code', await variant('Code') === 'code')
await setValue('.fv-inp-otp-field', '123456')
await sleep(1400)
const code = await evaluate(`(() => {
  const otp = document.querySelector('.fv-inp-otp');
  const cells = [...document.querySelectorAll('.fv-inp-otp-cell')];
  return {
    phase: otp?.dataset.phase,
    digits: [...document.querySelectorAll('.fv-inp-otp-digit')].map((d) => d.textContent).join(''),
    capsule: cells.length > 6 ? Math.round(cells.at(-1).getBoundingClientRect().width) : 0,
    okOpacity: Number(getComputedStyle(document.querySelector('.fv-inp-otp-ok')).opacity)
  };
})()`)
check('a full code verifies and fuses into a capsule', code.phase === 'ok' && code.digits === '123456' && code.capsule > 100 && code.okOpacity > 0.9, code)
await screenshot('02-code.png')

/* ── tags ─────────────────────────────────────────────────────────────── */
check('the variant switch selects tags', await variant('Tags') === 'tags')
const tagsBefore = await evaluate(`[...document.querySelectorAll('.fv-inp-tgi-chip')].map((c) => c.textContent.trim())`)
await evaluate(`document.querySelector('.fv-inp-tgi-input').focus()`)
await setValue('.fv-inp-tgi-input', 'WebGL')
await pressKey('.fv-inp-tgi-input', 'Enter')
await sleep(300)
const tagsAfter = await evaluate(`[...document.querySelectorAll('.fv-inp-tgi-chip')].map((c) => c.textContent.trim())`)
check('a tag lands on Enter', tagsBefore.length === 3 && tagsAfter.length === 4 && tagsAfter[3] === 'WebGL', { tagsBefore, tagsAfter })
await screenshot('03-tags.png')

/* ── autocomplete ─────────────────────────────────────────────────────── */
check('the variant switch selects autocomplete', await variant('Autocomplete') === 'autocomplete')
const ghostsBefore = await evaluate(`document.querySelectorAll('.fv-inp-aac-ghost').length`)
await pressKey('.fv-inp-aac-field', 'Tab')
await sleep(300)
const accepted = await evaluate(`({
  ghosts: document.querySelectorAll('.fv-inp-aac-ghost').length,
  taken: [...document.querySelectorAll('.fv-inp-aac-in')].map((w) => w.textContent).join('').trim(),
  text: document.querySelector('.fv-inp-aac-text')?.textContent?.trim()
})`)
check('Tab accepts the whole grey ending', ghostsBefore === 7 && accepted.ghosts === 0 && /review\.$/.test(accepted.text || ''), { ghostsBefore, accepted })
await screenshot('04-autocomplete.png')

/* ── chat ─────────────────────────────────────────────────────────────── */
check('the variant switch selects chat', await variant('Chat') === 'chat')
await evaluate(`document.querySelector('.fv-inp-aci-box').click()`)
await sleep(650)
const chatOpen = await evaluate(`(() => {
  const box = document.querySelector('.fv-inp-aci-box');
  return { open: box.hasAttribute('data-open'), width: Math.round(box.getBoundingClientRect().width) };
})()`)
check('the prompt pill stretches open', chatOpen.open && chatOpen.width >= 330, chatOpen)
await setValue('.fv-inp-aci-field', 'Draft a reply')
await sleep(200)
const chatFull = await evaluate(`({
  full: document.querySelector('.fv-inp-aci-go')?.hasAttribute('data-full'),
  label: document.querySelector('.fv-inp-aci-go')?.getAttribute('aria-label')
})`)
check('the mic becomes a send arrow once there is text', chatFull.full && chatFull.label === 'Send', chatFull)
await screenshot('05-chat.png')

/* ── command ──────────────────────────────────────────────────────────── */
check('the variant switch selects command', await variant('Command') === 'command')
const liquid = await evaluate(`({
  svg: document.querySelectorAll('.fv-inp-cmd-goo svg').length,
  has: document.querySelector('.fv-inp-cmd')?.getAttribute('data-has')
})`)
await pointerDown('.fv-inp-cmd')
await sleep(800)
const commandOpen = await evaluate(`({
  has: document.querySelector('.fv-inp-cmd')?.getAttribute('data-has'),
  width: Math.round(document.querySelector('.fv-inp-cmd').getBoundingClientRect().width)
})`)
check('the command bar renders the liquid group', liquid.svg > 0, liquid)
check('pressing the bar opens it and yields width to the button', commandOpen.has === 'true' && commandOpen.width < 274, commandOpen)
await screenshot('06-command.png')

/* ── error ────────────────────────────────────────────────────────────── */
check('the variant switch selects error', await variant('Error') === 'error')
await evaluate(`document.querySelector('.fv-inp-fer-go').click()`)
await sleep(500)
const errBad = await evaluate(`({
  error: document.querySelector('.fv-inp-fer')?.hasAttribute('data-error'),
  message: document.querySelector('.fv-inp-fer-msg')?.textContent?.trim(),
  opacity: Number(getComputedStyle(document.querySelector('.fv-inp-fer-msg')).opacity)
})`)
check('a bad address unfolds the reason', errBad.error && /valid email/.test(errBad.message || '') && errBad.opacity > 0.9, errBad)
await setValue('.fv-inp-fer-input', 'sam@studio.com')
await evaluate(`document.querySelector('.fv-inp-fer-go').click()`)
await sleep(300)
const errGood = await evaluate(`({
  error: document.querySelector('.fv-inp-fer')?.hasAttribute('data-error'),
  sent: [...document.querySelectorAll('.fv-inp-fer-word')].some((w) => w.hasAttribute('data-on') && w.textContent.includes('✓'))
})`)
check('a good address clears the error and flips the mark', !errGood.error && errGood.sent, errGood)
await screenshot('07-error.png')

/* ── invite ───────────────────────────────────────────────────────────── */
check('the variant switch selects invite', await variant('Invite') === 'invite')
const inviteBefore = await evaluate(`({
  chips: document.querySelectorAll('.fv-inp-inv-chip').length,
  faces: document.querySelectorAll('.fv-inp-inv-face').length
})`)
await evaluate(`document.querySelector('.fv-inp-inv-go').click()`)
await sleep(900)
const inviteAfter = await evaluate(`({
  sent: document.querySelector('.fv-inp-inv-go')?.hasAttribute('data-sent'),
  chips: document.querySelectorAll('.fv-inp-inv-chip').length,
  faces: document.querySelectorAll('.fv-inp-inv-face').length,
  undo: !!document.querySelector('.fv-inp-inv-undo'),
  label: document.querySelector('.fv-inp-inv-go')?.textContent?.trim()
})`)
check('Invite flies the chips into the member faces', inviteBefore.chips === 2 && inviteBefore.faces === 5 && inviteAfter.sent && inviteAfter.chips === 0 && inviteAfter.faces === 5 && inviteAfter.undo && inviteAfter.label === 'Invited', { inviteBefore, inviteAfter })
await evaluate(`document.querySelector('.fv-inp-inv-undo').click()`)
await sleep(300)
const inviteUndo = await evaluate(`({ chips: document.querySelectorAll('.fv-inp-inv-chip').length, sent: document.querySelector('.fv-inp-inv-go')?.hasAttribute('data-sent') })`)
check('Undo sends the chips back down', inviteUndo.chips === 2 && !inviteUndo.sent, inviteUndo)
await screenshot('08-invite.png')

/* ── counter ──────────────────────────────────────────────────────────── */
check('the variant switch selects counter', await variant('Counter') === 'counter')
await sleep(350)
const counterBefore = await evaluate(`({
  now: Number(document.querySelector('.fv-inp-rct-num')?.getAttribute('aria-valuenow')),
  columns: document.querySelectorAll('.fv-inp-rct-col[data-on]').length,
  transform: document.querySelectorAll('.fv-inp-rct-strip')[0]?.style.transform
})`)
await evaluate(`(() => {
  const more = document.querySelectorAll('.fv-inp-rct-btn')[1];
  more.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 }));
  more.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 1 }));
  return true;
})()`)
await sleep(500)
const counterStepped = await evaluate(`Number(document.querySelector('.fv-inp-rct-num')?.getAttribute('aria-valuenow'))`)
check('the counter starts at 95 and a key rolls it to 96', counterBefore.now === 95 && counterBefore.columns === 2 && counterStepped === 96, { counterBefore, counterStepped })
await evaluate(`document.querySelector('.fv-inp-rct-num').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 }))`)
await sleep(180)
const counterEditing = await evaluate(`({
  editing: !!document.querySelector('.fv-inp-rct-edit'),
  value: document.querySelector('.fv-inp-rct-edit')?.value,
  focused: document.activeElement === document.querySelector('.fv-inp-rct-edit')
})`)
await setValue('.fv-inp-rct-edit', '1,284')
await pressKey('.fv-inp-rct-edit', 'Enter')
await sleep(800)
const counterTyped = await evaluate(`({
  now: Number(document.querySelector('.fv-inp-rct-num')?.getAttribute('aria-valuenow')),
  text: document.querySelector('.fv-inp-rct-num')?.textContent?.replace(/\\s+/g, '').trim(),
  editing: !!document.querySelector('.fv-inp-rct-edit'),
  columns: document.querySelectorAll('.fv-inp-rct-col[data-on]').length,
  separator: document.querySelector('.fv-inp-rct-sep')?.hasAttribute('data-on')
})`)
check('double-clicking the number takes a typed value', counterEditing.editing && counterEditing.value === '96' && counterEditing.focused && counterTyped.now === 1284 && counterTyped.columns === 4 && counterTyped.separator && !counterTyped.editing, { counterEditing, counterTyped })
await screenshot('09-counter.png')
await evaluate(`document.querySelector('.fv-inp-rct-num').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, detail: 2 }))`)
await sleep(120)
await setValue('.fv-inp-rct-edit', '999999')
await pressKey('.fv-inp-rct-edit', 'Enter')
await sleep(900)
const counterClamp = await evaluate(`Number(document.querySelector('.fv-inp-rct-num')?.getAttribute('aria-valuenow'))`)
check('a pasted value is read as a number and kept in range', counterClamp === 99999, { counterClamp })

/* ── search ───────────────────────────────────────────────────────────── */
check('the variant switch selects search', await variant('Search') === 'search')
await sleep(400)
const searchClosed = await evaluate(`({
  width: Math.round(document.querySelector('.fv-inp-sek-skin').getBoundingClientRect().width),
  open: document.querySelector('.fv-inp-sek')?.hasAttribute('data-open'),
  hit: !!document.querySelector('.fv-inp-sek-hit')
})`)
await evaluate(`(() => {
  const frame = document.querySelector('.fv-inp-sek');
  const r = frame.getBoundingClientRect();
  window.dispatchEvent(new PointerEvent('pointermove', {
    clientX: r.left + r.width / 2 + 44,
    clientY: r.top + r.height / 2 + 8,
    bubbles: true,
  }));
  return true;
})()`)
await sleep(200)
const leanOn = await evaluate(`Number.parseFloat(getComputedStyle(document.querySelector('.fv-inp-sek')).getPropertyValue('--fi-sek-lx'))`)
check('the shut lens follows the cursor', leanOn > 1, { leanOn })
await evaluate(`document.querySelector('input[aria-label="Follow cursor"]').click()`)
await sleep(200)
const leanOff = await evaluate(`Number.parseFloat(getComputedStyle(document.querySelector('.fv-inp-sek')).getPropertyValue('--fi-sek-lx'))`)
check('Follow off releases the lean', leanOff === 0, { leanOff })
await evaluate(`document.querySelector('input[aria-label="Follow cursor"]').click()`)
await sleep(150)
await evaluate(`window.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 0, bubbles: true }))`)
await sleep(160)

/* ── search: the drag ball ────────────────────────────────────────────── */
await evaluate(`document.querySelector('input[aria-label="Drag ball"]').click()`)
await sleep(300)
const ballOn = await evaluate(`({
  on: document.querySelector('.fv-inp-sek')?.hasAttribute('data-ball'),
  goo: !!document.querySelector('.fv-inp-sek-goo'),
  blobs: document.querySelectorAll('.fv-inp-sek-blob').length,
  opacity: Number(getComputedStyle(document.querySelector('.fv-inp-sek-goo')).opacity)
})`)
check(
  'Ball turns the shut lens into a goo ball',
  ballOn.on && ballOn.goo && ballOn.blobs === 2 && ballOn.opacity > 0.9,
  ballOn,
)
await screenshot('10-search-ball-rest.png')

await evaluate(`(() => {
  const hit = document.querySelector('.fv-inp-sek-hit');
  const r = hit.getBoundingClientRect();
  hit.dispatchEvent(new PointerEvent('pointerdown', {
    bubbles: true, cancelable: true, pointerId: 7, button: 0,
    clientX: r.left + r.width / 2, clientY: r.top + r.height / 2,
  }));
  return true;
})()`)
await sleep(80)
const ballGrab = await evaluate(`({
  live: document.querySelector('.fv-inp-sek')?.hasAttribute('data-ball-live'),
  bx: Number.parseFloat(getComputedStyle(document.querySelector('.fv-inp-sek')).getPropertyValue('--fi-sek-bx')) || 0
})`)
check('the goo ball is live under the hand', ballGrab.live && Math.abs(ballGrab.bx) < 0.5, ballGrab)

await evaluate(`(() => {
  const hit = document.querySelector('.fv-inp-sek-hit');
  const r = hit.getBoundingClientRect();
  hit.dispatchEvent(new PointerEvent('pointermove', {
    bubbles: true, pointerId: 7,
    clientX: r.left + r.width / 2 + 84, clientY: r.top + r.height / 2,
  }));
  return true;
})()`)
await sleep(55)
const ballDrag = await evaluate(`(() => {
  const frame = document.querySelector('.fv-inp-sek');
  const blobs = [...document.querySelectorAll('.fv-inp-sek-blob')];
  const x = (el) => { const m = /translate\\(([-\\d.]+)px/.exec(el.style.transform); return m ? Number(m[1]) : 0; };
  return {
    bx: Number.parseFloat(getComputedStyle(frame).getPropertyValue('--fi-sek-bx')) || 0,
    ball: x(blobs[1]),
    tail: x(blobs[0]),
  };
})()`)
check(
  'the ball is pinned to the hand while the tail trails behind',
  Math.abs(ballDrag.ball - 84) < 2 && Math.abs(ballDrag.bx - 84) < 2 && ballDrag.tail < ballDrag.ball - 4,
  ballDrag,
)
/* another push right before the shot: a still hand lets the tail catch up
   in about the time a screenshot takes */
await evaluate(`(() => {
  const hit = document.querySelector('.fv-inp-sek-hit');
  const r = hit.getBoundingClientRect();
  hit.dispatchEvent(new PointerEvent('pointermove', {
    bubbles: true, pointerId: 7,
    clientX: r.left + r.width / 2 + 112, clientY: r.top + r.height / 2 - 6,
  }));
  return true;
})()`)
await sleep(30)
await screenshotNow('10-search-ball-drag.png')

await evaluate(`(() => {
  const hit = document.querySelector('.fv-inp-sek-hit');
  hit.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 }));
  return true;
})()`)
await sleep(40)
/* the click a browser fires right after the release */
await evaluate(`document.querySelector('.fv-inp-sek-hit').click()`)
await sleep(250)
const dragSwallowed = await evaluate(`!document.querySelector('.fv-inp-sek')?.hasAttribute('data-open')`)
check('a drag release does not open the field', dragSwallowed, { dragSwallowed })

await sleep(1100)
const ballHome = await evaluate(`(() => {
  const frame = document.querySelector('.fv-inp-sek');
  const blobs = [...document.querySelectorAll('.fv-inp-sek-blob')];
  const x = (el) => { const m = /translate\\(([-\\d.]+)px/.exec(el.style.transform); return m ? Number(m[1]) : 0; };
  return {
    live: frame.hasAttribute('data-ball-live'),
    bx: Number.parseFloat(getComputedStyle(frame).getPropertyValue('--fi-sek-bx')) || 0,
    tail: x(blobs[0]),
  };
})()`)
check(
  'released, the ball and its tail spring home',
  !ballHome.live && Math.abs(ballHome.bx) < 0.5 && Math.abs(ballHome.tail) < 0.5,
  ballHome,
)
await evaluate(`document.querySelector('input[aria-label="Drag ball"]').click()`)
await sleep(300)

await screenshot('10-search-closed.png')
await evaluate(`document.querySelector('.fv-inp-sek-hit').click()`)
await sleep(900)
const searchOpen = await evaluate(`({
  width: Math.round(document.querySelector('.fv-inp-sek-skin').getBoundingClientRect().width),
  open: document.querySelector('.fv-inp-sek')?.hasAttribute('data-open'),
  focused: document.activeElement === document.querySelector('.fv-inp-sek-field'),
  opacity: Number(getComputedStyle(document.querySelector('.fv-inp-sek-field')).opacity)
})`)
check('the search lens opens into its field as one object', searchClosed.width === 64 && !searchClosed.open && searchClosed.hit && searchOpen.width >= 250 && searchOpen.open && searchOpen.focused && searchOpen.opacity > 0.9, { searchClosed, searchOpen })
await setValue('.fv-inp-sek-field', 'motion')
await sleep(250)
const searchTyped = await evaluate(`({
  value: document.querySelector('.fv-inp-sek-field')?.value,
  busy: document.querySelector('.fv-inp-sek')?.hasAttribute('data-busy')
})`)
check('typing lands in the search field', searchTyped.value === 'motion' && searchTyped.busy, searchTyped)
await screenshot('10-search.png')
await pressKey('.fv-inp-sek-field', 'Escape')
await sleep(800)
const searchAway = await evaluate(`({
  width: Math.round(document.querySelector('.fv-inp-sek-skin').getBoundingClientRect().width),
  open: document.querySelector('.fv-inp-sek')?.hasAttribute('data-open'),
  value: document.querySelector('.fv-inp-sek-field')?.value
})`)
check('Escape folds the field back into the lens', searchAway.width === 64 && !searchAway.open && searchAway.value === '', searchAway)

/* ── theme ────────────────────────────────────────────────────────────── */
const themeFlow = await evaluate(`(async () => {
  const button = document.querySelector('.theme-button');
  const before = document.querySelector('.fv-inp')?.dataset.theme;
  button.click();
  await new Promise((r) => setTimeout(r, 500));
  return { before, after: document.querySelector('.fv-inp')?.dataset.theme };
})()`)
check('the component follows the document theme', themeFlow.before !== themeFlow.after, themeFlow)
await evaluate(`document.querySelector('input[aria-label="Drag ball"]').click()`)
await sleep(450)
await screenshot('10-search-ball-dark.png')

/* ── console hygiene ──────────────────────────────────────────────────── */
const errors = consoleEvents.filter((e) => e.type === 'error')
const rejections = await evaluate('window.__inputRejections || []')
check('no uncaught exceptions', exceptionEvents.length === 0 && rejections.length === 0, { exceptionEvents, rejections })
check('no console errors', errors.length === 0, errors)

const passed = checks.filter((c) => c.pass).length
const report = {
  url: BASE,
  ranAt: new Date().toISOString(),
  passed,
  total: checks.length,
  checks,
  consoleErrors: errors,
  exceptions: exceptionEvents,
}
writeFileSync(join(OUT_DIR, 'report.json'), JSON.stringify(report, null, 2))
console.log(`\n${passed}/${checks.length} checks passed. Report: ${join(OUT_DIR, 'report.json')}`)

ws.close()
edge.kill()
await sleep(400)
try {
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 })
} catch { /* Edge may still hold a lock on Windows */ }
process.exit(passed === checks.length ? 0 : 1)
