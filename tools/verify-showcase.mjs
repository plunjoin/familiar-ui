#!/usr/bin/env node
/**
 * Browser verification for the Familiar Vue docs/showcase.
 *
 * Drives Edge headless over CDP with a visible page (rAF and WebGL actually
 * run). Exercises catalog search/filters, routing, every demo, theme
 * persistence and the mobile navigation, then writes screenshots and a
 * pass/fail report under verification/.
 *
 * Usage: node tools/verify-showcase.mjs [url]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const EDGE = process.env.EDGE_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = (process.argv[2] || 'http://127.0.0.1:5182/').replace(/\/$/, '')
const PORT = Number(process.env.CDP_PORT || 9335)
const OUT_DIR = resolve('verification')
const DESKTOP = { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }

mkdirSync(OUT_DIR, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'familiar-vue-verify-'))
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
const failedRequests = []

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
  } else if (msg.method === 'Network.loadingFailed') {
    failedRequests.push({ error: msg.params.errorText, type: msg.params.type })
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
  const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true })
  const path = join(OUT_DIR, name)
  writeFileSync(path, Buffer.from(data, 'base64'))
  return path
}

async function waitReady() {
  for (let i = 0; i < 150; i++) {
    try {
      if (await evaluate('document.readyState') === 'complete') return
    } catch { /* navigation in progress */ }
    await sleep(100)
  }
}

async function open(path, settle = 1800) {
  await send('Page.navigate', { url: `${BASE}${path}` })
  await waitReady()
  await sleep(settle)
}

async function waitFor(selector, timeout = 6000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    try {
      if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return true
    } catch { /* navigation in progress */ }
    await sleep(250)
  }
  return false
}

async function clickByText(selector, text) {
  return evaluate(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})]
      .find((node) => node.textContent.trim().toLowerCase() === ${JSON.stringify(text.toLowerCase())});
    if (!el) return false;
    el.click();
    return true;
  })()`)
}

await send('Runtime.enable')
await send('Page.enable')
await send('Log.enable')
await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', DESKTOP)

/* ── Catalog ──────────────────────────────────────────────────────────── */
await open('/', 2200)

const initial = await evaluate(`(() => ({
  hidden: document.hidden,
  title: document.title,
  h1: document.querySelector('h1')?.textContent?.trim(),
  cards: document.querySelectorAll('.component-card').length,
  count: document.querySelector('.result-count')?.textContent?.trim(),
  nav: [...document.querySelectorAll('.nav a')].map((a) => a.textContent.trim()),
  theme: document.documentElement.dataset.theme,
  overflow: document.documentElement.scrollWidth - innerWidth,
  canvases: document.querySelectorAll('canvas').length,
  cardCanvases: document.querySelectorAll('.component-card canvas').length,
  heroCanvases: document.querySelectorAll('.hero-field-canvas').length,
  heroCanvasSized: (() => {
    const c = document.querySelector('.hero-field-canvas');
    return !!c && c.width >= c.clientWidth && c.height >= c.clientHeight;
  })(),
  heroRail: document.querySelectorAll('.hero-rail .rail-item').length,
  heroStage: !!document.querySelector('.hero-stage')
}))()`)
check('catalog loads in a visible headless page', initial.hidden === false, initial)
check('catalog title and hero', initial.title === 'Components · Familiar Vue' && /Expressive interface pieces/.test(initial.h1 || ''), initial)
check('all components listed', initial.cards >= 12 && initial.count === `${initial.cards} of ${initial.cards} shown`, initial)
check('header nav has three entries', initial.nav.join(',') === 'Catalog,Guide,npm', initial.nav)
check('catalog cards mount no canvas/WebGL demos', initial.cardCanvases === 0, initial)
check('hero showreel mounts one sized canvas', initial.heroCanvases === 1 && initial.heroCanvasSized && initial.heroStage, initial)
check('hero rail lists the featured previews', initial.heroRail >= 4, initial)
check('no horizontal overflow at 1440', initial.overflow <= 0, initial.overflow)
await screenshot('00-catalog-system-theme.png')

/* ── Theme toggle + persistence ───────────────────────────────────────── */
const themeFlow = await evaluate(`(async () => {
  const button = document.querySelector('.theme-button');
  const before = document.documentElement.dataset.theme;
  button.click();
  await new Promise((r) => setTimeout(r, 150));
  const after = document.documentElement.dataset.theme;
  const stored = localStorage.getItem('familiar-vue-theme');
  return { before, after, stored, label: button.getAttribute('aria-label') };
})()`)
check('theme button flips the theme', themeFlow.before !== themeFlow.after, themeFlow)
check('theme choice is persisted', themeFlow.stored === themeFlow.after, themeFlow)
await send('Page.reload')
await waitReady()
await sleep(1600)
const themeRestored = await evaluate(`({ theme: document.documentElement.dataset.theme, stored: localStorage.getItem('familiar-vue-theme') })`)
check('theme survives a reload', themeRestored.theme === themeFlow.after, { themeFlow, themeRestored })
// Put the theme back to dark for the remaining screenshots.
await evaluate(`localStorage.setItem('familiar-vue-theme', 'dark'); location.hash = '#/'; location.reload()`)
await waitReady()
await sleep(1800)
await screenshot('01-catalog-dark.png')

/* ── Search and filters ───────────────────────────────────────────────── */
const searchFlow = await evaluate(`(async () => {
  const input = document.querySelector('.search-field input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, 'metal');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 250));
  const filtered = { cards: document.querySelectorAll('.component-card').length, count: document.querySelector('.result-count')?.textContent?.trim(), hash: location.hash };
  setter.call(input, '');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 250));
  return { filtered, restored: document.querySelectorAll('.component-card').length };
})()`)
check('search narrows the catalog and syncs the URL', searchFlow.filtered.cards === 1 && /q=metal/.test(searchFlow.filtered.hash), searchFlow)
check('clearing search restores all cards', searchFlow.restored === initial.cards, searchFlow)

const runtimeFlow = await evaluate(`(async () => {
  const button = [...document.querySelectorAll('.runtime-filters button')].find((b) => b.textContent.trim() === 'WebGL');
  button.click();
  await new Promise((r) => setTimeout(r, 250));
  const state = {
    cards: document.querySelectorAll('.component-card').length,
    pressed: button.getAttribute('aria-pressed'),
    count: document.querySelector('.result-count')?.textContent?.trim(),
    names: [...document.querySelectorAll('.component-card h3')].map((h) => h.textContent.trim())
  };
  [...document.querySelectorAll('.runtime-filters button')].find((b) => b.textContent.trim() === 'All').click();
  await new Promise((r) => setTimeout(r, 200));
  return state;
})()`)
check(
  'runtime filter shows only WebGL components',
  runtimeFlow.cards === 3 && runtimeFlow.names.join(',') === 'Liquid Metal,Loading,Jelly Surface',
  runtimeFlow
)
check('runtime filter exposes aria-pressed', runtimeFlow.pressed === 'true', runtimeFlow)

const categoryFlow = await evaluate(`(async () => {
  const select = document.querySelector('.select-field select');
  select.value = 'Effect';
  select.dispatchEvent(new Event('change', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 250));
  const names = [...document.querySelectorAll('.component-card h3')].map((h) => h.textContent.trim());
  select.value = 'All';
  select.dispatchEvent(new Event('change', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 200));
  return { names, options: [...select.options].map((o) => o.textContent.trim()) };
})()`)
check('category filter matches its option list', categoryFlow.names.join(',') === 'Liquid Gooey' && !categoryFlow.options.includes('Motion'), categoryFlow)

/* ── Hero action ──────────────────────────────────────────────────────── */
const heroAction = await evaluate(`(async () => {
  const button = [...document.querySelectorAll('.hero-actions button')].find((b) => b.textContent.trim() === 'Browse components');
  button.click();
  await new Promise((r) => setTimeout(r, 500));
  return { focused: document.activeElement?.closest('.search-field') !== null, scrollY: Math.round(scrollY) };
})()`)
check('hero action scrolls to the catalog and focuses search', heroAction.focused && heroAction.scrollY > 0, heroAction)

/* ── Hero showreel: motion, reduced motion, theme repaint ─────────────── */
await open('/', 2200)
const showreel = await evaluate(`(async () => {
  const canvas = document.querySelector('.hero-field-canvas');
  const ctx = canvas.getContext('2d');
  const hash = () => {
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i += 64) h = (h * 31 + d[i]) >>> 0;
    return h;
  };
  const first = hash();
  await new Promise((r) => setTimeout(r, 900));
  const second = hash();
  return { first, second, painted: second !== first };
})()`)
check('hero showreel animates', showreel.painted, showreel)

// Hold on the gooey motif so the metaball body can be captured and checked.
const gooeyHeld = await evaluate(`(async () => {
  const rail = [...document.querySelectorAll('.hero-rail .rail-item')];
  for (let i = 0; i < 300; i++) {
    if (rail[1].classList.contains('active')) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  // Let the cross-fade finish so the capture shows one resolved motif.
  await new Promise((r) => setTimeout(r, 1400));
  const canvas = document.querySelector('.hero-field-canvas');
  const ctx = canvas.getContext('2d');
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let solid = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i + 1] > 140) solid++;
  return { label: document.querySelector('.hero-field-caption-name')?.textContent?.trim(), solidPct: (solid / (canvas.width * canvas.height)) * 100 };
})()`)
check('the gooey motif renders a solid body', gooeyHeld.label === 'Liquid Gooey' && gooeyHeld.solidPct > 1, gooeyHeld)
await screenshot('00b-hero-gooey.png')

await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
await open('/', 2200)
const reduced = await evaluate(`(async () => {
  const canvas = document.querySelector('.hero-field-canvas');
  const ctx = canvas.getContext('2d');
  const hash = () => {
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i += 64) h = (h * 31 + d[i]) >>> 0;
    return h;
  };
  // Let the first paint and the resize observer's initial callback settle
  // before sampling: the hero legitimately redraws twice on mount, and a
  // running loop would keep changing after that.
  await new Promise((r) => setTimeout(r, 800));
  const first = hash();
  await new Promise((r) => setTimeout(r, 1200));
  const second = hash();
  await new Promise((r) => setTimeout(r, 1200));
  const third = hash();
  return {
    first, second, third,
    steady: second === third,
    painted: first !== 0,
    matches: matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
})()`)
check('reduced motion holds the hero still', reduced.matches && reduced.steady && reduced.painted, reduced)
await send('Emulation.setEmulatedMedia', { features: [] })
await open('/', 2200)

const repaint = await evaluate(`(async () => {
  const canvas = document.querySelector('.hero-field-canvas');
  const ctx = canvas.getContext('2d');
  const sample = () => {
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 256) sum += d[i + 1];
    return sum;
  };
  const before = sample();
  const beforeTheme = document.documentElement.dataset.theme;
  document.querySelector('.theme-button').click();
  await new Promise((r) => setTimeout(r, 600));
  const after = sample();
  // Read the theme before the restoring click, or it reads back as the
  // original theme and the check compares a value against itself.
  const afterTheme = document.documentElement.dataset.theme;
  document.querySelector('.theme-button').click();
  await new Promise((r) => setTimeout(r, 300));
  return { before, after, beforeTheme, afterTheme, changed: before !== after };
})()`)
check('hero repaints when the theme flips', repaint.changed && repaint.beforeTheme !== repaint.afterTheme, repaint)
await open('/', 2200)

/* ── Component detail: orbs ───────────────────────────────────────────── */
await clickByText('.component-card h3', 'Thinking Orbs')
await sleep(1600)
const orbs = await evaluate(`(() => ({
  hash: location.hash,
  title: document.title,
  h1: document.querySelector('h1')?.textContent?.trim(),
  tabs: [...document.querySelectorAll('[role="tab"]')].map((t) => t.textContent.trim()),
  canvases: document.querySelectorAll('.demo-shell canvas').length,
  mains: document.querySelectorAll('main').length,
  importPath: document.querySelector('.install-card code:last-of-type')?.textContent?.trim()
}))()`)
check('card click opens the component route', orbs.hash === '#/components/thinking-orbs' && orbs.h1 === 'Thinking Orbs', orbs)
check('detail title uses the catalog name', orbs.title === 'Thinking Orbs · Familiar Vue', orbs.title)
check('only one view is mounted', orbs.mains === 1, orbs)
check('orbs demo mounts its canvases', orbs.canvases === 9, orbs)

const hashCanvas = `(el) => {
  const ctx = el.getContext('2d');
  if (!ctx) return null;
  const d = ctx.getImageData(0, 0, el.width, el.height).data;
  let h = 2166136261;
  for (let i = 0; i < d.length; i += 24) h = Math.imul(h ^ d[i], 16777619);
  return (h >>> 0).toString(16);
}`
const orbPaint = await evaluate(`(async () => {
  const hash = ${hashCanvas};
  const canvas = document.querySelector('.demo-shell canvas');
  const before = hash(canvas);
  await new Promise((r) => setTimeout(r, 700));
  return { before, after: hash(canvas) };
})()`)
check('orbs canvas keeps painting', orbPaint.before && orbPaint.before !== orbPaint.after, orbPaint)
await screenshot('02-orbs-detail.png')

const apiTab = await evaluate(`(async () => {
  [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent.trim() === 'Props').click();
  await new Promise((r) => setTimeout(r, 150));
  const rows = document.querySelectorAll('.api-panel tbody tr').length;
  [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent.trim() === 'Usage').click();
  await new Promise((r) => setTimeout(r, 150));
  return { rows, code: document.querySelector('.usage-panel pre')?.textContent?.includes('ThinkingOrb') };
})()`)
check('props and usage tabs render docs', apiTab.rows >= 4 && apiTab.code === true, apiTab)

/* ── Pager keeps exactly one demo mounted ─────────────────────────────── */
await evaluate(`document.querySelector('.pager a:last-of-type')?.click()`)
await sleep(1600)
const paged = await evaluate(`({
  hash: location.hash,
  h1: document.querySelector('h1')?.textContent?.trim(),
  canvases: document.querySelectorAll('.demo-shell canvas').length,
  orbsLeft: document.querySelectorAll('canvas[aria-label*="orb" i]').length
})`)
check('pager opens the next component', paged.hash === '#/components/card-deck' && paged.h1 === 'Card Deck', paged)
check('leaving a demo unmounts its canvas', paged.orbsLeft === 0, paged)
await evaluate(`document.querySelector('.pager a:last-of-type')?.click()`)
await sleep(1600)
const pagedGooey = await evaluate(`({
  hash: location.hash,
  h1: document.querySelector('h1')?.textContent?.trim(),
  canvases: document.querySelectorAll('.demo-shell canvas').length,
  gooeyItems: document.querySelectorAll('.demo-shell .gooey-item').length
})`)
check('pager then opens Liquid Gooey', pagedGooey.hash === '#/components/liquid-gooey' && pagedGooey.h1 === 'Liquid Gooey', pagedGooey)
check('gooey demo mounts its items', pagedGooey.gooeyItems === 4, pagedGooey)
await screenshot('03-gooey-detail.png')

/* ── Deep links: metal, image, bots ───────────────────────────────────── */
await open('/#/components/liquid-metal', 2600)
await waitFor('.demo-shell .metal-fx-root', 8000)
const metal = await evaluate(`(() => {
  const root = document.querySelector('.demo-shell .metal-fx-root');
  const canvas = document.querySelector('.demo-shell canvas');
  return {
    h1: document.querySelector('h1')?.textContent?.trim(),
    roots: document.querySelectorAll('.metal-fx-root').length,
    canvas: Boolean(canvas),
    opacity: root ? getComputedStyle(root).opacity : null,
    visibility: root ? getComputedStyle(root).visibility : null,
    webgl: canvas ? Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl')) : false
  };
})()`)
check('deep link opens the metal route', metal.h1 === 'Liquid Metal' && metal.roots >= 1, metal)
check('metal WebGL renders visibly', metal.canvas && metal.opacity === '1' && metal.visibility === 'visible', metal)
await screenshot('04-metal-detail.png')

await open('/#/components/image-studio', 3000)
await waitFor('.demo-shell .fv-ims', 9000)
await sleep(600)
const image = await evaluate(`(() => {
  const root = document.querySelector('.demo-shell .fv-ims');
  const tile = root?.querySelector('.fv-ims-tile');
  return {
    h1: document.querySelector('h1')?.textContent?.trim(),
    variant: root?.dataset.variant ?? null,
    tile: Boolean(tile),
    size: root ? { w: root.getBoundingClientRect().width, h: root.getBoundingClientRect().height } : null
  };
})()`)
check('image studio mounts its shimmer form', image.h1 === 'Image Studio' && image.variant === 'shimmer' && image.tile && image.size.w > 0, image)
await screenshot('05-image-detail.png')

await open('/#/components/bot-avatars', 2000)
await waitFor('.demo-shell canvas', 6000)
const bots = await evaluate(`(() => {
  const canvases = [...document.querySelectorAll('.demo-shell canvas')];
  return {
    h1: document.querySelector('h1')?.textContent?.trim(),
    canvases: canvases.length,
    labels: canvases.slice(0, 4).map((c) => c.getAttribute('aria-label')),
    dpr: Math.min(2, devicePixelRatio || 1),
    sized: canvases.every((c) => c.width >= c.clientWidth)
  };
})()`)
check('bots demo mounts its characters', bots.h1 === 'Bot Avatars' && bots.canvases >= 3 && bots.labels.every((l) => /bot/i.test(l || '')) && bots.sized, bots)
await screenshot('06-bots-detail.png')

/* ── The chat case uses MessageActions with wrapping bubbles ──────────── */
await open('/#/components/resizable-panels', 1800)
const chatBubbles = await evaluate(`(() => {
  const bubbles = [...document.querySelectorAll('.chat-log .msg')];
  const overflowing = bubbles.filter((bubble) => {
    const pill = bubble.querySelector('.fv-rxn-morph');
    const text = bubble.querySelector('.fv-rxn-text');
    return pill && text && text.getBoundingClientRect().bottom > pill.getBoundingClientRect().bottom + 2;
  });
  const outside = bubbles.filter((bubble) => {
    const log = document.querySelector('.chat-log').getBoundingClientRect();
    const actions = bubble.querySelector('.fv-rxn-actions');
    const box = actions?.getBoundingClientRect();
    return box && (box.left < log.left - 1 || box.right > log.right + 1);
  });
  return { count: bubbles.length, overflowing: overflowing.length, outside: outside.length, first: bubbles[0] && {
    pill: bubbles[0].querySelector('.fv-rxn-morph')?.getBoundingClientRect().height,
    text: bubbles[0].querySelector('.fv-rxn-text')?.getBoundingClientRect().height,
    whiteSpace: getComputedStyle(bubbles[0].querySelector('.fv-rxn-text')).whiteSpace
  } };
})()`)
check('chat bubbles wrap inside their message pills', chatBubbles.count === 3 && chatBubbles.overflowing === 0 && chatBubbles.first.text > 0, chatBubbles)
check('chat quick actions remain inside the conversation', chatBubbles.outside === 0, chatBubbles)
await screenshot('06-panels-chat.png')

/* ── Message actions: quick actions, menu, and the optional emoji picker ── */
await open('/#/components/message-actions', 1800)
const reactionsMounted = await evaluate(`(() => {
  const text = document.querySelector('.demo-shell .fv-rxn-text');
  return {
    h1: document.querySelector('h1')?.textContent?.trim(),
    message: text?.textContent?.trim(),
    pillWidth: document.querySelector('.demo-shell .fv-rxn-morph')?.offsetWidth,
    textWidth: text?.offsetWidth,
    textScrollWidth: text?.scrollWidth,
    chips: document.querySelectorAll('.demo-shell .fv-rxn-chip').length,
    add: Boolean(document.querySelector('.demo-shell .fv-rxn-add')),
    actions: [...document.querySelectorAll('.demo-shell .fv-rxn-action')].map((button) => button.getAttribute('aria-label')),
    overflow: document.documentElement.scrollWidth - innerWidth
  };
})()`)
check('message actions demo mounts bare by default', reactionsMounted.h1 === 'Message Actions' && reactionsMounted.message === 'Shipped the new onboarding flow' && reactionsMounted.chips === 0 && reactionsMounted.add === false && reactionsMounted.actions.join(',') === 'More actions,Reply', reactionsMounted)
check('the message pill fits all of its text', reactionsMounted.pillWidth >= reactionsMounted.textScrollWidth && reactionsMounted.textWidth >= reactionsMounted.textScrollWidth - 1, reactionsMounted)
check('message actions demo does not overflow at 1440', reactionsMounted.overflow <= 0, reactionsMounted.overflow)
await screenshot('06a-message-actions-plain.png')

const reactionsQuickGeometry = await evaluate(`(async () => {
  document.querySelector('.demo-shell .lab-stage')?.scrollIntoView({ block: 'center' });
  await new Promise((r) => setTimeout(r, 400));
  const actions = [...document.querySelectorAll('.demo-shell .fv-rxn-action')];
  const morph = document.querySelector('.demo-shell .fv-rxn-morph').getBoundingClientRect();
  const reply = actions.find((button) => button.getAttribute('aria-label') === 'Reply').getBoundingClientRect();
  const more = actions.find((button) => button.getAttribute('aria-label') === 'More actions').getBoundingClientRect();
  return {
    labels: actions.map((button) => button.getAttribute('aria-label')),
    message: { x: Math.round(morph.right - 12), y: Math.round(morph.top + morph.height / 2) },
    reply: { x: Math.round(reply.left + reply.width / 2), y: Math.round(reply.top + reply.height / 2) },
    more: { x: Math.round(more.left + more.width / 2), y: Math.round(more.top + more.height / 2) }
  };
})()`)
check('hover actions expose More and Reply', reactionsQuickGeometry.labels.join(',') === 'More actions,Reply', reactionsQuickGeometry)
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: reactionsQuickGeometry.message.x, y: reactionsQuickGeometry.message.y })
await sleep(280)
const actionsHovered = await evaluate(`getComputedStyle(document.querySelector('.demo-shell .fv-rxn-actions')).opacity`)
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: reactionsQuickGeometry.reply.x, y: reactionsQuickGeometry.reply.y })
await sleep(220)
const actionsCrossed = await evaluate(`(() => ({
  opacity: getComputedStyle(document.querySelector('.demo-shell .fv-rxn-actions')).opacity,
  target: document.elementFromPoint(${reactionsQuickGeometry.reply.x}, ${reactionsQuickGeometry.reply.y})?.closest('.fv-rxn-action')?.getAttribute('aria-label')
}))()`)
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: reactionsQuickGeometry.reply.x, y: reactionsQuickGeometry.reply.y, button: 'left', clickCount: 1 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: reactionsQuickGeometry.reply.x, y: reactionsQuickGeometry.reply.y, button: 'left', clickCount: 1 })
await sleep(250)
const reactionsQuickAction = await evaluate(`document.querySelector('.reaction-action')?.textContent?.trim()`)
check('quick actions survive the trip from the message to the buttons', actionsHovered === '1' && actionsCrossed.opacity === '1' && actionsCrossed.target === 'Reply', { actionsHovered, actionsCrossed })
check('a quick action emits its selection', /Quick action · Reply/.test(reactionsQuickAction || ''), reactionsQuickAction)

/* The menu must open from a real pointer too: the more button, and a native
 * right-click. A scripted contextmenu event can hide pointerdown races. */
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: reactionsQuickGeometry.more.x, y: reactionsQuickGeometry.more.y })
await sleep(180)
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: reactionsQuickGeometry.more.x, y: reactionsQuickGeometry.more.y, button: 'left', clickCount: 1 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: reactionsQuickGeometry.more.x, y: reactionsQuickGeometry.more.y, button: 'left', clickCount: 1 })
await sleep(300)
const moreMenu = await evaluate(`(() => {
  const menu = document.querySelector('.fv-rxn-menu');
  const style = menu && getComputedStyle(menu);
  return {
    open: Boolean(menu),
    items: [...(menu?.querySelectorAll('button') ?? [])].map((button) => button.textContent.replace(/\\s+/g, ' ').trim()),
    opacity: style?.opacity,
    visible: style?.visibility
  };
})()`)
check('the More quick action opens the menu', moreMenu.open && moreMenu.items.length === 4 && moreMenu.opacity === '1', moreMenu)

await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await sleep(220)
const escapeClosed = await evaluate(`document.querySelectorAll('.fv-rxn-menu').length === 0`)
check('Escape closes the menu', escapeClosed, escapeClosed)

await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: reactionsQuickGeometry.message.x, y: reactionsQuickGeometry.message.y })
await sleep(160)
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: reactionsQuickGeometry.message.x, y: reactionsQuickGeometry.message.y, button: 'right', buttons: 2, clickCount: 1 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: reactionsQuickGeometry.message.x, y: reactionsQuickGeometry.message.y, button: 'right', buttons: 0, clickCount: 1 })
await sleep(320)
const rightClickMenu = await evaluate(`(() => {
  const menu = document.querySelector('.fv-rxn-menu');
  const style = menu && getComputedStyle(menu);
  return {
    open: Boolean(menu),
    items: [...(menu?.querySelectorAll('button') ?? [])].map((button) => button.textContent.replace(/\\s+/g, ' ').trim()),
    opacity: style?.opacity,
    visible: style?.visibility
  };
})()`)
check('a real right-click opens the menu', rightClickMenu.open && rightClickMenu.items.length === 4 && rightClickMenu.opacity === '1', rightClickMenu)
if (rightClickMenu.open) await screenshot('06d-message-actions-menu.png')

await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await sleep(200)

const reactionsMenu = await evaluate(`(async () => {
  const morph = document.querySelector('.demo-shell .fv-rxn-morph');
  const box = morph.getBoundingClientRect();
  morph.dispatchEvent(new MouseEvent('contextmenu', {
    bubbles: true,
    cancelable: true,
    clientX: Math.round(box.left + 24),
    clientY: Math.round(box.top + 24)
  }));
  await new Promise((r) => setTimeout(r, 250));
  const menu = document.querySelector('.fv-rxn-menu');
  const items = [...(menu?.querySelectorAll('button') ?? [])].map((button) => button.textContent.replace(/\\s+/g, ' ').trim());
  menu?.querySelector('button')?.click();
  await new Promise((r) => setTimeout(r, 200));
  return {
    items,
    closed: document.querySelectorAll('.fv-rxn-menu').length === 0,
    action: document.querySelector('.reaction-action')?.textContent?.trim()
  };
})()`)
check('right-click opens the menu with the configured items', reactionsMenu.items.length === 4 && reactionsMenu.items[0].includes('Reply') && reactionsMenu.items[3].includes('Delete'), reactionsMenu)
check('choosing a menu item emits it and closes the menu', reactionsMenu.closed && /Menu · Reply/.test(reactionsMenu.action || ''), reactionsMenu)

const reactionsEnabled = await evaluate(`(async () => {
  const box = [...document.querySelectorAll('.demo-shell input[type="checkbox"]')]
    .find((input) => input.getAttribute('aria-label') === 'Emoji reactions');
  box.click();
  await new Promise((r) => setTimeout(r, 500));
  return {
    checked: box.checked,
    add: Boolean(document.querySelector('.demo-shell .fv-rxn-add')),
    chips: [...document.querySelectorAll('.demo-shell .fv-rxn-chip')].map((chip) => chip.getAttribute('aria-label'))
  };
})()`)
check('emoji reactions are opt-in', reactionsEnabled.checked && reactionsEnabled.add && reactionsEnabled.chips.join(',') === '🚀 3,🔥 2', reactionsEnabled)

const reactionsOpened = await evaluate(`(async () => {
  const add = document.querySelector('.demo-shell .fv-rxn-add');
  add.click();
  await new Promise((r) => setTimeout(r, 420));
  const morph = document.querySelector('.demo-shell .fv-rxn-morph');
  return {
    expanded: add.getAttribute('aria-expanded'),
    pillMounted: Boolean(document.querySelector('.demo-shell .fv-rxn-pill')),
    textHidden: getComputedStyle(document.querySelector('.demo-shell .fv-rxn-text')).opacity === '0',
    emoji: [...document.querySelectorAll('.demo-shell .fv-rxn-emo')].map((button) => button.getAttribute('aria-label')),
    width: Math.round(morph.getBoundingClientRect().width),
    textHidden: document.querySelector('.demo-shell .fv-rxn-text')?.classList.contains('is-hidden')
  };
})()`)
check('add button opens the emoji pill inside the message', reactionsOpened.expanded === 'true' && reactionsOpened.pillMounted && reactionsOpened.emoji.length === 6 && reactionsOpened.emoji[0] === 'Nice' && reactionsOpened.width === 216 && reactionsOpened.textHidden === true, reactionsOpened)
await screenshot('06b-message-actions-picker.png')

const reactionsPicked = await evaluate(`(async () => {
  document.querySelector('.demo-shell .fv-rxn-emo').click();
  await new Promise((r) => setTimeout(r, 1000));
  return {
    expanded: document.querySelector('.demo-shell .fv-rxn-add')?.getAttribute('aria-expanded'),
    chips: [...document.querySelectorAll('.demo-shell .fv-rxn-chip')].map((chip) => ({
      label: chip.getAttribute('aria-label'),
      mine: chip.hasAttribute('data-mine'),
      pressed: chip.getAttribute('aria-pressed')
    })),
    fly: document.querySelectorAll('.demo-shell .fv-rxn-fly').length
  };
})()`)
const nice = reactionsPicked.chips.find((chip) => chip.label === '👍 1')
check('picking an emoji lands a joined chip and closes the pill', reactionsPicked.expanded === 'false' && Boolean(nice) && nice.mine && nice.pressed === 'true', reactionsPicked)
check('the flying copy is cleaned up after landing', reactionsPicked.fly === 0, reactionsPicked)
await screenshot('06c-message-actions-picked.png')

const reactionsToggled = await evaluate(`(async () => {
  const chip = [...document.querySelectorAll('.demo-shell .fv-rxn-chip')].find((el) => el.getAttribute('aria-label') === '👍 1');
  chip.click();
  await new Promise((r) => setTimeout(r, 450));
  return {
    labels: [...document.querySelectorAll('.demo-shell .fv-rxn-chip')].map((el) => el.getAttribute('aria-label')),
    pressed: chip.isConnected ? chip.getAttribute('aria-pressed') : 'removed'
  };
})()`)
check('pressing your own chip takes you out and removes an empty chip', !reactionsToggled.labels.includes('👍 1') && reactionsToggled.pressed === 'removed', reactionsToggled)

const reactionsPickerOff = await evaluate(`(async () => {
  const box = [...document.querySelectorAll('.demo-shell input[type="checkbox"]')]
    .find((input) => input.getAttribute('aria-label') === 'Emoji reactions');
  box.click();
  await new Promise((r) => setTimeout(r, 500));
  return {
    checked: box.checked,
    add: Boolean(document.querySelector('.demo-shell .fv-rxn-add')),
    chips: document.querySelectorAll('.demo-shell .fv-rxn-chip').length,
    message: document.querySelector('.demo-shell .fv-rxn-text')?.textContent?.trim()
  };
})()`)
check('turning emoji off removes the picker and every chip', reactionsPickerOff.checked === false && reactionsPickerOff.add === false && reactionsPickerOff.chips === 0 && reactionsPickerOff.message === 'Shipped the new onboarding flow', reactionsPickerOff)

/* ── Toast stack: gather, fan, act, dismiss and refill ────────────────── */
await open('/#/components/toast-stack', 1800)
await evaluate(`document.querySelector('.demo-shell .toast-stage')?.scrollIntoView({ block: 'center' })`)
/* the docs page scrolls smoothly; measure only once it has come to rest */
await sleep(900)
/* park the pointer away from the stack so the first assertion sees it gathered */
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 4, y: 4 })
await sleep(400)
const toastMounted = await evaluate(`(() => {
  const stack = document.querySelector('.demo-shell .fv-tst');
  const slots = [...document.querySelectorAll('.demo-shell .fv-tst-slot')];
  const box = stack?.getBoundingClientRect();
  return {
    h1: document.querySelector('h1')?.textContent?.trim(),
    slots: slots.length,
    front: slots[0]?.querySelector('.fv-tst-text b')?.textContent?.trim(),
    hidden: slots.slice(1).every((slot) => slot.getAttribute('aria-hidden') === 'true'),
    open: stack?.getAttribute('data-open'),
    point: box ? { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) } : null,
    overflow: document.documentElement.scrollWidth - innerWidth
  };
})()`)
check('toast stack demo mounts three gathered toasts', toastMounted.h1 === 'Toast Stack' && toastMounted.slots === 3 && toastMounted.front === 'Payment declined' && toastMounted.hidden && !toastMounted.open, toastMounted)
check('toast stack demo does not overflow at 1440', toastMounted.overflow <= 0, toastMounted.overflow)

await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: toastMounted.point.x, y: toastMounted.point.y })
await sleep(800)
const toastOpen = await evaluate(`(() => {
  const stack = document.querySelector('.demo-shell .fv-tst');
  const slots = [...document.querySelectorAll('.demo-shell .fv-tst-slot')];
  return {
    open: stack?.getAttribute('data-open'),
    hidden: slots.slice(1).map((slot) => slot.getAttribute('aria-hidden')),
    transforms: slots.map((slot) => slot.style.transform),
    action: slots[0]?.querySelector('.fv-tst-act')?.textContent?.trim()
  };
})()`)
check('hover fans the stack into a visible list', toastOpen.open === 'true' && toastOpen.hidden.every((value) => value === null) && new Set(toastOpen.transforms).size === 3, toastOpen)

const toastRetryPoint = await evaluate(`(() => {
  const button = document.querySelector('.demo-shell .fv-tst-act');
  if (!button) return null;
  const box = button.getBoundingClientRect();
  return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) };
})()`)
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: toastRetryPoint.x, y: toastRetryPoint.y })
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: toastRetryPoint.x, y: toastRetryPoint.y, button: 'left', clickCount: 1 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: toastRetryPoint.x, y: toastRetryPoint.y, button: 'left', clickCount: 1 })
await sleep(450)
const toastRetried = await evaluate(`(() => ({
  front: document.querySelector('.demo-shell .fv-tst-slot .fv-tst-text b')?.textContent?.trim(),
  kind: document.querySelector('.demo-shell .fv-tst-toast')?.getAttribute('data-kind'),
  event: document.querySelector('.toast-event')?.textContent?.replace(/\\s+/g, ' ').trim()
}))()`)
check('the inline action resolves the toast in place', toastRetried.front === 'Payment complete' && toastRetried.kind === 'success' && /Action · Retry/.test(toastRetried.event || ''), toastRetried)

const toastDismissPoint = await evaluate(`(() => {
  const button = document.querySelector('.demo-shell .fv-tst-slot .fv-tst-x');
  const box = button.getBoundingClientRect();
  return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) };
})()`)
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: toastDismissPoint.x, y: toastDismissPoint.y })
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: toastDismissPoint.x, y: toastDismissPoint.y, button: 'left', clickCount: 1 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: toastDismissPoint.x, y: toastDismissPoint.y, button: 'left', clickCount: 1 })
await sleep(900)
const toastRefilled = await evaluate(`(() => ({
  count: document.querySelectorAll('.demo-shell .fv-tst-slot').length,
  front: document.querySelector('.demo-shell .fv-tst-slot .fv-tst-text b')?.textContent?.trim(),
  event: document.querySelector('.toast-event')?.textContent?.replace(/\\s+/g, ' ').trim()
}))()`)
check('dismissing a toast slides it away and refills the front from the pool', toastRefilled.count === 3 && toastRefilled.front === 'Storage is 92% full' && /Dismissed · Payment complete/.test(toastRefilled.event || ''), toastRefilled)

const toastResetPoint = await evaluate(`(() => {
  const button = document.querySelector('.toast-reset');
  const box = button.getBoundingClientRect();
  return { x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) };
})()`)
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: toastResetPoint.x, y: toastResetPoint.y })
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: toastResetPoint.x, y: toastResetPoint.y, button: 'left', clickCount: 1 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: toastResetPoint.x, y: toastResetPoint.y, button: 'left', clickCount: 1 })
await sleep(600)
const toastReset = await evaluate(`(() => ({
  front: document.querySelector('.demo-shell .fv-tst-slot .fv-tst-text b')?.textContent?.trim(),
  count: document.querySelectorAll('.demo-shell .fv-tst-slot').length
}))()`)
check('Bring back three restores the demo trio', toastReset.count === 3 && toastReset.front === 'Payment declined', toastReset)
await screenshot('06e-toast-stack.png')
/* Visit the same demo on the light theme before putting the page back. */
await evaluate(`document.querySelector('.theme-button').click()`)
await sleep(600)
await screenshot('06f-toast-stack-light.png')
await evaluate(`document.querySelector('.theme-button').click()`)
await sleep(300)

/* ── 404 ──────────────────────────────────────────────────────────────── */
await open('/#/components/does-not-exist', 1400)
const notFound = await evaluate(`({ kicker: document.querySelector('.not-found .kicker')?.textContent?.trim(), h1: document.querySelector('.not-found h1')?.textContent?.trim() })`)
check('unknown slug renders a 404 view', notFound.kicker === '404' && /not in the catalog/.test(notFound.h1 || ''), notFound)

/* ── Mobile ───────────────────────────────────────────────────────────── */
await send('Emulation.setDeviceMetricsOverride', MOBILE)
await open('/', 2000)
const mobileClosed = await evaluate(`(() => ({
  overflow: document.documentElement.scrollWidth - innerWidth,
  navDisplay: getComputedStyle(document.querySelector('.nav')).display,
  menuDisplay: getComputedStyle(document.querySelector('.menu-button')).display,
  expanded: document.querySelector('.menu-button').getAttribute('aria-expanded'),
  columns: getComputedStyle(document.querySelector('.card-grid')).gridTemplateColumns,
  heroColumns: getComputedStyle(document.querySelector('.hero-inner')).gridTemplateColumns
}))()`)
check('mobile layout has no horizontal overflow', mobileClosed.overflow <= 0, mobileClosed)
check('mobile navigation is collapsed until opened', mobileClosed.navDisplay === 'none' && mobileClosed.menuDisplay === 'flex' && mobileClosed.expanded === 'false', mobileClosed)
check('mobile catalog is a single column', mobileClosed.columns.split(' ').length === 1 && mobileClosed.heroColumns.split(' ').length === 1, mobileClosed)
const mobileHero = await evaluate(`(() => {
  const canvas = document.querySelector('.hero-field-canvas');
  const stage = document.querySelector('.hero-stage').getBoundingClientRect();
  const rail = document.querySelector('.hero-rail').getBoundingClientRect();
  return {
    viewport: window.innerWidth,
    stage: { left: Math.round(stage.left), right: Math.round(stage.right) },
    rail: { left: Math.round(rail.left), right: Math.round(rail.right) },
    canvasSized: canvas.width >= canvas.clientWidth && canvas.height >= canvas.clientHeight,
    railItems: document.querySelectorAll('.hero-rail .rail-item').length,
  };
})()`)
check(
  'mobile hero stage and rail fit the viewport',
  mobileHero.stage.left >= 0
    && mobileHero.stage.right <= mobileHero.viewport
    && mobileHero.rail.right <= mobileHero.viewport
    && mobileHero.canvasSized
    && mobileHero.railItems >= 4,
  mobileHero,
)
await screenshot('07a-mobile-hero.png')
const mobileOpen = await evaluate(`(async () => {
  document.querySelector('.menu-button').click();
  await new Promise((r) => setTimeout(r, 200));
  const nav = document.querySelector('.nav');
  const links = [...nav.querySelectorAll('a')].map((a) => ({ text: a.textContent.trim(), height: Math.round(a.getBoundingClientRect().height) }));
  return { display: getComputedStyle(nav).display, expanded: document.querySelector('.menu-button').getAttribute('aria-expanded'), links };
})()`)
check('mobile menu opens with 44px rows', mobileOpen.display === 'flex' && mobileOpen.expanded === 'true' && mobileOpen.links.every((l) => l.height >= 44), mobileOpen)
await screenshot('07-mobile-menu.png')
const mobileNav = await evaluate(`(async () => {
  [...document.querySelectorAll('.nav a')].find((a) => a.textContent.trim() === 'Guide').click();
  await new Promise((r) => setTimeout(r, 900));
  return { hash: location.hash, h1: document.querySelector('h1')?.textContent?.slice(0, 40), navDisplay: getComputedStyle(document.querySelector('.nav')).display, outline: getComputedStyle(document.querySelector('main')).outlineStyle };
})()`)
check('mobile navigation routes and closes the menu', mobileNav.hash === '#/guide' && mobileNav.navDisplay === 'none', mobileNav)
check('route focus does not draw a page-wide ring', mobileNav.outline === 'none', mobileNav)
await screenshot('08-mobile-guide.png')

/* ── Light theme shot ─────────────────────────────────────────────────── */
await send('Emulation.setDeviceMetricsOverride', DESKTOP)
await evaluate(`localStorage.setItem('familiar-vue-theme', 'light')`)
await open('/', 2000)
await screenshot('09-catalog-light.png')
await evaluate(`localStorage.setItem('familiar-vue-theme', 'dark')`)

/* ── Console / network hygiene ────────────────────────────────────────── */
const errors = consoleEvents.filter((e) => e.type === 'error')
const noisy = [...errors, ...exceptionEvents]
check('no uncaught exceptions', exceptionEvents.length === 0, exceptionEvents)
check('no console errors', errors.length === 0, errors)
const assetFailures = failedRequests.filter((r) => r.type !== 'Fetch')
check('no failed asset requests', assetFailures.length === 0, assetFailures)

/* ── Report ───────────────────────────────────────────────────────────── */
const passed = checks.filter((c) => c.pass).length
const report = {
  url: BASE,
  ranAt: new Date().toISOString(),
  passed,
  total: checks.length,
  checks,
  consoleErrors: errors,
  exceptions: exceptionEvents,
  failedRequests,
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
