#!/usr/bin/env node
/**
 * Browser verification for the ResizablePanels assistant-workspace case.
 *
 * Drives Edge headless over CDP against a built docs preview: the three
 * panes, the live pane slots, the avatar-only sidebar floor, the Details
 * fold and corner button, the composer, both palettes and the narrow-board
 * sheet. Writes screenshots and a pass/fail report under verification/.
 *
 * Usage: npm run preview   # 127.0.0.1:5183
 *        node tools/verify-panels-case.mjs [url]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const EDGE = process.env.EDGE_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = (process.argv[2] || 'http://127.0.0.1:5183/').replace(/\/$/, '')
const PORT = 9340
const OUT = resolve('verification')
const ROUTE = '/#/components/resizable-panels'
mkdirSync(OUT, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'fvr-panels-verify-'))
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

async function waitReady() {
  for (let i = 0; i < 150; i++) {
    try {
      if (await evaluate('document.readyState') === 'complete') return
    } catch { /* navigation */ }
    await sleep(100)
  }
}

async function open() {
  await send('Page.navigate', { url: `${BASE}${ROUTE}` })
  await waitReady()
  await sleep(2400)
}

async function waitFor(selector, timeout = 8000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    try {
      if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return true
    } catch { /* navigation */ }
    await sleep(200)
  }
  return false
}

async function shot(name) {
  const rect = await evaluate(`(() => {
    const el = document.querySelector('.botcase');
    if (!el) return null;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    return { x: Math.max(0, r.left + scrollX - 14), y: Math.max(0, r.top + scrollY - 14),
             width: r.width + 28, height: r.height + 28 };
  })()`)
  await sleep(450)
  await evaluate('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))')
  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    ...(rect ? { clip: { ...rect, scale: 1 } } : {}),
  })
  const path = join(OUT, name)
  writeFileSync(path, Buffer.from(data, 'base64'))
  return path
}

/* Drag the divider at `index` by `delta` logical px. */
async function dragDivider(index, delta) {
  return evaluate(`(async () => {
    const root = document.querySelector('.fvr');
    const divider = document.querySelectorAll('.fvr-div')[${index}];
    const pane = document.querySelectorAll('.fvr-pane')[${index}];
    if (!root || !divider || !pane) return { error: 'missing' };
    const rr = root.getBoundingClientRect();
    const dr = divider.getBoundingClientRect();
    const scale = rr.width / parseFloat(root.style.width);
    const x0 = dr.left + dr.width / 2;
    const y0 = dr.top + dr.height / 2;
    const fire = (type, x) => (type === 'pointerdown' ? divider : root).dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y0,
      pointerId: 11, pointerType: 'mouse', isPrimary: true, button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
    }));
    fire('pointerdown', x0);
    const target = x0 + ${delta} * scale;
    for (let step = 1; step <= 8; step++) {
      fire('pointermove', x0 + ((target - x0) * step) / 8);
      await new Promise((r) => setTimeout(r, 30));
    }
    fire('pointerup', target);
    await new Promise((r) => setTimeout(r, 650));
    return { paneWidths: [...document.querySelectorAll('.fvr-pane')].map((p) => Math.round(p.getBoundingClientRect().width)) };
  })()`)
}

await send('Runtime.enable')
await send('Page.enable')
await send('Log.enable')
await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
await open()

check('case mounts', await waitFor('.fvr'), true)
check('three pane slots render (no skeleton)', await evaluate(
  `document.querySelectorAll('.fvr-pane .fvr-slot').length === 3 && document.querySelectorAll('.fvr-pane .fvr-in').length === 0`,
), await evaluate(`({ slots: document.querySelectorAll('.fvr-pane .fvr-slot').length, skeletons: document.querySelectorAll('.fvr-pane .fvr-in').length })`))

await evaluate(`(() => {
  if (document.documentElement.dataset.theme !== 'dark') document.querySelector('.theme-button')?.click();
})()`)
await sleep(400)

const initial = await evaluate(`(() => {
  const root = document.querySelector('.fvr');
  const panes = [...document.querySelectorAll('.fvr-pane')];
  const list = document.querySelector('.fv-botlist');
  const details = document.querySelector('.fvr-slot .details');
  return {
    theme: document.documentElement.dataset.theme,
    slab: Math.round(root?.getBoundingClientRect().width),
    paneWidths: panes.map((p) => Math.round(p.getBoundingClientRect().width)),
    rail: Math.round(document.querySelector('.rail')?.getBoundingClientRect().width),
    listWidth: list ? Math.round(list.getBoundingClientRect().width) : null,
    compact: list?.getAttribute('data-compact'),
    rows: document.querySelectorAll('.fv-botlist-row').length,
    names: [...document.querySelectorAll('.fv-botlist-name')].map((n) => n.textContent.trim()),
    head: document.querySelector('.rail-head')?.textContent?.replace(/\\s+/g, ' ').trim(),
    newButton: !!document.querySelector('.rail-new'),
    chatName: document.querySelector('.chat-name')?.textContent?.trim(),
    chatState: document.querySelector('.chat-state')?.textContent?.trim(),
    chatWidth: Math.round(document.querySelector('.chat').getBoundingClientRect().width),
    messages: document.querySelectorAll('.msg').length,
    composer: document.querySelector('.chat-form input')?.placeholder,
    detailsWidth: Math.round(details.getBoundingClientRect().width),
    detailsRail: details.getAttribute('data-rail'),
    detailsTitle: details.querySelector('.det-title')?.textContent?.trim(),
    detailsKind: details.querySelector('.det-kind')?.textContent?.trim(),
    detailsName: details.querySelector('.det-name')?.textContent?.trim(),
    styles: [...details.querySelectorAll('.det-seg button')].map((b) => b.textContent.trim()),
    toggles: details.querySelectorAll('.det-toggle').length,
    chips: [...details.querySelectorAll('.det-chips span')].map((s) => s.textContent.trim()),
    files: [...details.querySelectorAll('.det-file span')].map((s) => s.textContent.trim()),
    detailsCanvases: details.querySelectorAll('canvas').length,
    accent: getComputedStyle(root).getPropertyValue('--fvr-accent').trim(),
    slabToken: getComputedStyle(root).getPropertyValue('--fvr-slab').trim(),
    status: document.querySelector('.botcase-status')?.textContent?.trim(),
  };
})()`)
check('initial expanded rail: list above compact threshold', initial.listWidth > 170 && initial.compact === null, initial)
check('five assistants, header and new button visible', initial.rows === 5 && initial.names.join(',') === 'Nova,Atlas,Muse,Pixel,Sage' && /Assistants/.test(initial.head || '') && initial.newButton === true, initial)
check('three panes: Sidebar ~217, conversation ~323, Details ~217', initial.slab === 760 && initial.paneWidths[0] > 200 && initial.paneWidths[1] > 300 && initial.paneWidths[2] > 200, initial)
check('conversation shows Nova thread and composer', initial.chatName === 'Nova' && initial.chatState === 'Working' && initial.messages === 3 && /Nova…$/.test(initial.composer || ''), initial)
check('Details pane shows live settings', initial.detailsKind === 'Assistant' && initial.detailsName === 'Nova' && initial.styles.join(',') === 'Concise,Balanced,Deep' && initial.toggles === 2 && initial.chips.join(',') === 'Code,Search,Files' && initial.files.length === 2, initial)
check('no duplicate bot avatar inside Details', initial.detailsCanvases === 0, initial.detailsCanvases)
check('dark palette applied', initial.theme === 'dark' && initial.slabToken.toLowerCase() === '#202024' && initial.accent.toLowerCase() === '#b8e986', initial)
check('status starts with the drag hint', /Drag the first divider/.test(initial.status || ''), initial)
await shot('15-panels-case-inbox-dark.png')

/* the content corner button folds Details away and restores it */
const toggled = await evaluate(`(async () => {
  const read = () => ({
    pressed: document.querySelector('.chat-details-toggle').getAttribute('aria-pressed'),
    label: document.querySelector('.chat-details-toggle').getAttribute('aria-label'),
    widths: [...document.querySelectorAll('.fvr-pane')].map((p) => Math.round(p.getBoundingClientRect().width)),
    chatWidth: Math.round(document.querySelector('.chat').getBoundingClientRect().width),
    status: document.querySelector('.botcase-status')?.textContent?.trim(),
  });
  const button = document.querySelector('.chat-details-toggle');
  const before = read();
  button.click();
  await new Promise((r) => setTimeout(r, 650));
  const hidden = read();
  button.click();
  await new Promise((r) => setTimeout(r, 650));
  const restored = read();
  button.click();
  await new Promise((r) => setTimeout(r, 500));
  document.querySelector('.panels-reset').click();
  await new Promise((r) => setTimeout(r, 650));
  const resetShown = read();
  return { before, hidden, restored, resetShown };
})()`)
check('corner button folds Details away', toggled.before.pressed === 'true' && toggled.hidden.pressed === 'false' && toggled.hidden.widths[2] === 0 && toggled.hidden.chatWidth > 500 && /Details 0 px/.test(toggled.hidden.status || ''), toggled)
check('corner button restores the remembered Details width', toggled.restored.pressed === 'true' && toggled.restored.widths[2] === 217 && Math.abs(toggled.restored.chatWidth - initial.chatWidth) <= 2 && toggled.restored.label === 'Hide details', toggled)
check('reset after hiding brings Details back', toggled.resetShown.pressed === 'true' && toggled.resetShown.widths[2] > 200 && Math.abs(toggled.resetShown.chatWidth - initial.chatWidth) <= 2, toggled.resetShown)

/* sidebar divider to the 88px floor */
const dragged = await dragDivider(0, 88 - initial.paneWidths[0])
const collapsed = await evaluate(`(() => {
  const list = document.querySelector('.fv-botlist');
  const chat = document.querySelector('.chat');
  const details = document.querySelector('.fvr-slot .details');
  return {
    paneWidths: [...document.querySelectorAll('.fvr-pane')].map((p) => Math.round(p.getBoundingClientRect().width)),
    rail: Math.round(document.querySelector('.rail').getBoundingClientRect().width),
    listWidth: Math.round(list.getBoundingClientRect().width),
    compact: list.getAttribute('data-compact'),
    copyDisplay: getComputedStyle(list.querySelector('.fv-botlist-copy')).display,
    sideDisplay: getComputedStyle(list.querySelector('.fv-botlist-side')).display,
    rowBoxes: [...document.querySelectorAll('.fv-botlist-row')].map((r) => {
      const b = r.getBoundingClientRect();
      return { w: Math.round(b.width), h: Math.round(b.height) };
    }),
    dots: document.querySelectorAll('.fv-botlist-dot').length,
    rowLabels: [...document.querySelectorAll('.fv-botlist-row')].map((r) => r.getAttribute('aria-label')),
    headGone: !document.querySelector('.rail-head'),
    newGone: !document.querySelector('.rail-new'),
    chatName: document.querySelector('.chat-name')?.textContent?.trim(),
    chatWidth: Math.round(chat.getBoundingClientRect().width),
    messages: document.querySelectorAll('.msg').length,
    composerVisible: !!document.querySelector('.chat-form input')?.offsetParent,
    detailsWidth: Math.round(details.getBoundingClientRect().width),
    detailsRail: details.getAttribute('data-rail'),
    status: document.querySelector('.botcase-status')?.textContent?.trim(),
  };
})()`)
check('drag lands the Sidebar on its 88px floor', collapsed.paneWidths?.[0] === 88 && collapsed.rail === 88, { dragged, collapsed })
check('BotList folds to avatars at the floor', collapsed.compact === 'true' && collapsed.copyDisplay === 'none' && collapsed.sideDisplay === 'none' && collapsed.headGone && collapsed.newGone, collapsed)
check('rows are square avatar chips', collapsed.rowBoxes?.every((b) => b.w <= 64 && b.w === b.h), collapsed.rowBoxes)
check('unread dot survives compact mode; names stay accessible', collapsed.dots === 1 && collapsed.rowLabels?.join(',') === 'Nova,Atlas,Muse,Pixel,Sage', collapsed)
check('conversation and Details keep their layout', collapsed.chatName === 'Nova' && collapsed.chatWidth > 400 && collapsed.messages === 3 && collapsed.composerVisible === true && collapsed.detailsWidth > 200 && collapsed.detailsRail === null, collapsed)
check('change event reports all three widths', /Sidebar 88 px · Conversation \d+ px · Details 217 px/.test(collapsed.status || ''), collapsed.status)
await shot('16-panels-case-compact-dark.png')

/* switch bot while compact, then send a message */
const switched = await evaluate(`(async () => {
  const row = [...document.querySelectorAll('.fv-botlist-row')].find((r) => r.getAttribute('aria-label') === 'Atlas');
  row?.click();
  await new Promise((r) => setTimeout(r, 500));
  return {
    chatName: document.querySelector('.chat-name')?.textContent?.trim(),
    state: document.querySelector('.chat-state')?.textContent?.trim(),
    messages: document.querySelectorAll('.msg').length,
    first: document.querySelector('.fv-rxn-text')?.textContent?.trim(),
    detailsName: document.querySelector('.fvr-slot .details .det-name')?.textContent?.trim(),
  };
})()`)
check('clicking a compact avatar switches conversation and details', switched.chatName === 'Atlas' && switched.state === 'Thinking' && switched.messages === 2 && /payments service/.test(switched.first || '') && switched.detailsName === 'Atlas', switched)

const sent = await evaluate(`(async () => {
  const input = document.querySelector('.chat-form input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, 'Check the rollback flag first.');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 60));
  document.querySelector('.chat-form').requestSubmit();
  await new Promise((r) => setTimeout(r, 1100));
  const bubbles = [...document.querySelectorAll('.fv-rxn-text')];
  return {
    messages: bubbles.length,
    last: bubbles[bubbles.length - 1]?.textContent?.trim(),
    mine: bubbles[bubbles.length - 2]?.textContent?.trim(),
    value: input.value,
  };
})()`)
check('composer sends and the bot replies', sent.messages === 4 && sent.mine === 'Check the rollback flag first.' && /Atlas is on it/.test(sent.last || '') && sent.value === '', sent)

/* details interactions, then fold Details to its icon rail */
const detailsOps = await evaluate(`(async () => {
  const details = document.querySelector('.fvr-slot .details');
  const deep = [...details.querySelectorAll('.det-seg button')].find((b) => b.textContent.trim() === 'Deep');
  deep.click();
  const auto = details.querySelectorAll('.det-toggle')[0];
  auto.click();
  await new Promise((r) => setTimeout(r, 120));
  return {
    deepChecked: deep.getAttribute('aria-checked'),
    others: [...details.querySelectorAll('.det-seg button')].map((b) => b.getAttribute('aria-checked')),
    autoPressed: auto.getAttribute('aria-pressed'),
  };
})()`)
check('Details controls respond', detailsOps.deepChecked === 'true' && detailsOps.others.filter((v) => v === 'true').length === 1 && detailsOps.autoPressed === 'false', detailsOps)

const folded = await dragDivider(1, collapsed.detailsWidth - 120)
const rail = await evaluate(`(() => {
  const details = document.querySelector('.fvr-slot .details');
  return {
    paneWidths: [...document.querySelectorAll('.fvr-pane')].map((p) => Math.round(p.getBoundingClientRect().width)),
    rail: details.getAttribute('data-rail'),
    headerGone: !details.querySelector('.det-head'),
    segments: [...details.querySelectorAll('.det-seg button')].map((b) => b.textContent.trim()),
    toggleCopyGone: details.querySelectorAll('.det-toggle-copy').length === 0,
    chipsGone: !details.querySelector('.det-chips'),
    state: document.querySelector('.chat-state')?.textContent?.trim(),
    status: document.querySelector('.botcase-status')?.textContent?.trim(),
  };
})()`)
check('Details folds to an icon rail with its live width', rail.rail === 'true' && rail.headerGone && rail.segments.join(',') === 'S,B,D' && rail.toggleCopyGone && rail.chipsGone && rail.state === 'Thinking', rail)
check('the second divider commits the Details width', /Details 120 px/.test(rail.status || ''), rail.status)
await shot('17-panels-case-details-rail-dark.png')

/* reset restores the natural three-pane split */
await evaluate(`document.querySelector('.panels-reset')?.click()`)
await sleep(700)
const reset = await evaluate(`(() => {
  const list = document.querySelector('.fv-botlist');
  const details = document.querySelector('.fvr-slot .details');
  return {
    paneWidths: [...document.querySelectorAll('.fvr-pane')].map((p) => Math.round(p.getBoundingClientRect().width)),
    compact: list.getAttribute('data-compact'),
    head: document.querySelector('.rail-head')?.textContent?.replace(/\\s+/g, ' ').trim(),
    detailsRail: details.getAttribute('data-rail'),
    detailsName: details.querySelector('.det-name')?.textContent?.trim(),
    copyDisplay: getComputedStyle(list.querySelector('.fv-botlist-copy')).display,
  };
})()`)
check('reset restores the expanded roster and full Details', reset.paneWidths[0] > 200 && reset.paneWidths[2] > 200 && reset.compact === null && /Assistants/.test(reset.head || '') && reset.detailsRail === null && reset.detailsName === 'Atlas' && reset.copyDisplay !== 'none', reset)

/* light theme */
await evaluate(`document.querySelector('.theme-button')?.click()`)
await sleep(500)
const light = await evaluate(`(() => {
  const root = document.querySelector('.fvr');
  const list = document.querySelector('.fv-botlist');
  const details = document.querySelector('.fvr-slot .details');
  return {
    theme: document.documentElement.dataset.theme,
    slab: getComputedStyle(root).getPropertyValue('--fvr-slab').trim(),
    accent: getComputedStyle(root).getPropertyValue('--fvr-accent').trim(),
    compact: list.getAttribute('data-compact'),
    detailsName: details.querySelector('.det-name')?.textContent?.trim(),
    chatName: document.querySelector('.chat-name')?.textContent?.trim(),
  };
})()`)
check('light palette repaints slab, list and Details', light.theme === 'light' && light.slab.toLowerCase() === '#ffffff' && light.accent.toLowerCase() === '#3f7226' && light.compact === null && light.detailsName === 'Atlas' && light.chatName === 'Atlas', light)
await shot('18-panels-case-light.png')

/* ── Message Actions in the conversation ─────────────────────────────── */
const rxn = await evaluate(`(() => {
  return {
    roots: document.querySelectorAll('.msg .fv-rxn').length,
    chips: [...document.querySelectorAll('.msg-bot .fv-rxn-chip')].map((c) => c.textContent.replace(/\\s+/g, '').trim()),
    textHidden: !!document.querySelector('.msg .fv-rxn-text.is-hidden'),
  };
})()`)
check('every message renders a MessageActions pill', rxn.roots >= 2 && rxn.textHidden === false, rxn)
check('seeded reaction chips render', rxn.chips.some((c) => c.startsWith('👀')), rxn.chips)

const menu = await evaluate(`(async () => {
  const morph = document.querySelector('.msg-bot .fv-rxn-morph');
  const box = morph.getBoundingClientRect();
  morph.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: box.left + 20, clientY: box.top + 10 }));
  await new Promise((r) => setTimeout(r, 250));
  const items = [...document.querySelectorAll('.fv-rxn-menu button')].map((b) => b.textContent.trim());
  const copy = [...document.querySelectorAll('.fv-rxn-menu button')].find((b) => /Copy text/.test(b.textContent));
  copy?.click();
  await new Promise((r) => setTimeout(r, 250));
  return {
    items,
    closed: !document.querySelector('.fv-rxn-menu'),
    status: document.querySelector('.botcase-status')?.textContent?.trim(),
  };
})()`)
check('right-click menu opens, Copy text works and closes', menu.items.length === 3 && menu.closed && /copied/i.test(menu.status || ''), menu)

const picked = await evaluate(`(async () => {
  const root = document.querySelector('.msg-bot .fv-rxn');
  root.querySelector('.fv-rxn-add')?.click();
  await new Promise((r) => setTimeout(r, 350));
  const emos = [...root.querySelectorAll('.fv-rxn-emo')];
  emos[0]?.click();
  await new Promise((r) => setTimeout(r, 700));
  return {
    emos: emos.length,
    textBack: !!root.querySelector('.fv-rxn-text:not(.is-hidden)'),
    mine: root.querySelectorAll('.fv-rxn-chip[data-mine]').length,
  };
})()`)
check('emoji picker opens and a pick lands its own chip', picked.emos >= 5 && picked.textBack && picked.mine >= 1, picked)

const persist = await evaluate(`(async () => {
  const pick = (name) => [...document.querySelectorAll('.fv-botlist-row')].find((r) => r.getAttribute('aria-label') === name)?.click();
  pick('Nova');
  await new Promise((r) => setTimeout(r, 500));
  pick('Atlas');
  await new Promise((r) => setTimeout(r, 500));
  return {
    mine: document.querySelectorAll('.msg .fv-rxn-chip[data-mine]').length,
    chips: [...document.querySelectorAll('.msg-bot .fv-rxn-chip')].map((c) => c.textContent.replace(/\\s+/g, '').trim()),
  };
})()`)
check('reactions persist across thread switches', persist.mine >= 1 && persist.chips.some((c) => c.includes('👍')), persist)

/* a narrow slab in a wide browser still uses the two-pane drawer mode */
const narrowSlab = await evaluate(`(async () => {
  const slider = document.querySelector('input[aria-label="Maximum slab width"]');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  const setWidth = async (value) => {
    setter.call(slider, String(value));
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 900));
  };
  const read = () => {
    const root = document.querySelector('.fvr');
    const toggle = document.querySelector('.chat-details-toggle');
    return {
      browser: innerWidth,
      slab: Math.round(root.getBoundingClientRect().width),
      panes: document.querySelectorAll('.fvr-pane').length,
      paneWidths: [...document.querySelectorAll('.fvr-pane')].map((p) => Math.round(p.getBoundingClientRect().width)),
      drawer: !!document.querySelector('.chat-drawer'),
      expanded: toggle.getAttribute('aria-expanded'),
      pressed: toggle.getAttribute('aria-pressed'),
    };
  };
  await setWidth(500);
  const narrow = read();
  document.querySelector('.chat-details-toggle').click();
  await new Promise((r) => setTimeout(r, 400));
  const open = {
    ...read(),
    title: document.querySelector('.chat-drawer-head span')?.textContent?.trim(),
    drawerWidth: Math.round(document.querySelector('.chat-drawer')?.getBoundingClientRect().width ?? 0),
    name: document.querySelector('.chat-drawer .det-name')?.textContent?.trim(),
    styles: [...(document.querySelectorAll('.chat-drawer .det-seg button') ?? [])].map((b) => b.textContent.trim()),
  };
  return { narrow, open };
})()`)
check('pane mode follows the slab width, not the browser', narrowSlab.narrow.browser === 1440 && narrowSlab.narrow.slab === 500 && narrowSlab.narrow.panes === 2 && narrowSlab.narrow.pressed === null && narrowSlab.narrow.expanded === 'false', narrowSlab.narrow)
check('narrow slab opens Details sized to the slab', narrowSlab.open.drawer === true && narrowSlab.open.drawerWidth === 500 && narrowSlab.open.title === 'Details' && narrowSlab.open.name === 'Atlas' && narrowSlab.open.styles.join(',') === 'Concise,Balanced,Deep', narrowSlab.open)
await shot('19-panels-case-narrow-slab.png')

const restoredSlab = await evaluate(`(async () => {
  document.querySelector('.chat-drawer-close')?.click();
  await new Promise((r) => setTimeout(r, 250));
  const slider = document.querySelector('input[aria-label="Maximum slab width"]');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(slider, '760');
  slider.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 900));
  const root = document.querySelector('.fvr');
  return {
    slab: Math.round(root.getBoundingClientRect().width),
    panes: document.querySelectorAll('.fvr-pane').length,
    drawer: !!document.querySelector('.chat-drawer'),
  };
})()`)
check('widening the slab restores three panes', restoredSlab.slab === 760 && restoredSlab.panes === 3 && restoredSlab.drawer === false, restoredSlab)

/* mobile: two panes, Details in a drawer */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
await send('Page.reload', { ignoreCache: true })
await waitReady()
await sleep(2600)
check('mobile mounts the case', await waitFor('.fvr'), true)
const mobile = await evaluate(`(() => {
  const list = document.querySelector('.fv-botlist');
  const chat = document.querySelector('.chat');
  const root = document.querySelector('.fvr');
  const board = document.querySelector('.botcase-board');
  const toggle = document.querySelector('.chat-details-toggle');
  return {
    viewport: [innerWidth, innerHeight],
    overflow: document.documentElement.scrollWidth - innerWidth,
    panes: document.querySelectorAll('.fvr-pane').length,
    slab: Math.round(root.getBoundingClientRect().width),
    board: Math.round(board.getBoundingClientRect().width),
    paneWidths: [...document.querySelectorAll('.fvr-pane')].map((p) => Math.round(p.getBoundingClientRect().width)),
    rail: Math.round(document.querySelector('.rail').getBoundingClientRect().width),
    listWidth: Math.round(list.getBoundingClientRect().width),
    compact: list.getAttribute('data-compact'),
    rows: document.querySelectorAll('.fv-botlist-row').length,
    dots: document.querySelectorAll('.fv-botlist-dot').length,
    chatWidth: Math.round(chat.getBoundingClientRect().width),
    narrow: chat.getAttribute('data-narrow'),
    name: document.querySelector('.chat-name')?.textContent?.trim(),
    messages: document.querySelectorAll('.msg').length,
    composer: !!document.querySelector('.chat-form input')?.offsetParent,
    toggleVisible: !!toggle?.offsetParent,
    hintDisplay: getComputedStyle(document.querySelector('.botcase-hint')).display,
    slabHeight: Math.round(root.getBoundingClientRect().height),
  };
})()`)
check('mobile: two panes, no overflow, slab fills the board', mobile.panes === 2 && mobile.overflow <= 0 && mobile.slab <= mobile.board && mobile.slab > 280, mobile)
check('mobile: rail starts at its 88px floor, avatars only', mobile.compact === 'true' && Math.abs(mobile.rail - 88) <= 1 && mobile.listWidth < 130 && mobile.rows === 5 && mobile.chatWidth > 180 && mobile.narrow === 'true' && mobile.composer === true, mobile)
check('mobile: Details toggle is reachable, footer hint hidden', mobile.toggleVisible === true && mobile.hintDisplay === 'none' && mobile.messages === 3 && mobile.name === 'Nova', mobile)
await shot('20-panels-case-mobile.png')

const drawer = await evaluate(`(async () => {
  document.querySelector('.chat-details-toggle').click();
  await new Promise((r) => setTimeout(r, 350));
  const el = document.querySelector('.chat-drawer');
  return {
    open: !!el,
    title: el?.querySelector('.chat-drawer-head span')?.textContent?.trim(),
    rail: !!el?.querySelector('.details[data-rail="true"]'),
    name: el?.querySelector('.det-name')?.textContent?.trim(),
    styles: [...(el?.querySelectorAll('.det-seg button') ?? [])].map((b) => b.textContent.trim()),
    toggles: el?.querySelectorAll('.det-toggle').length,
    chips: el?.querySelectorAll('.det-chips span').length,
    width: Math.round(el?.getBoundingClientRect().width ?? 0),
    expanded: document.querySelector('.chat-details-toggle').getAttribute('aria-expanded'),
  };
})()`)
check('mobile: Details opens as a sheet over the slab', drawer.open && drawer.title === 'Details' && drawer.rail === false && drawer.name === 'Nova' && drawer.styles.join(',') === 'Concise,Balanced,Deep' && drawer.toggles === 2 && drawer.chips === 3 && drawer.width > 280 && drawer.expanded === 'true', drawer)
await shot('21-panels-case-mobile-details.png')

const closed = await evaluate(`(async () => {
  document.querySelector('.chat-drawer-close').click();
  await new Promise((r) => setTimeout(r, 250));
  return { open: !!document.querySelector('.chat-drawer'), expanded: document.querySelector('.chat-details-toggle').getAttribute('aria-expanded') };
})()`)
check('mobile: the drawer closes', !closed.open && closed.expanded === 'false', closed)

check('no uncaught exceptions', exceptions.length === 0, exceptions.slice(0, 3))
const relevantErrors = consoleErrors.filter((t) => !/favicon|DevTools/i.test(t))
check('no console errors', relevantErrors.length === 0, relevantErrors.slice(0, 5))

writeFileSync(join(OUT, 'panels-case-report.json'), JSON.stringify({ checks, initial, collapsed, switched, sent, detailsOps, rail, reset, light, mobile, drawer, closed, exceptions, consoleErrors }, null, 2))
const failures = checks.filter((c) => !c.pass)
console.log(`\n${checks.length - failures.length}/${checks.length} passed`)
ws.close()
edge.kill()
await sleep(300)
try { rmSync(profile, { recursive: true, force: true }) } catch { /* locked */ }
process.exit(failures.length ? 1 : 0)
