# BotAvatar and BotList (Vue 3)

Eighteen simple 3D shapes with living faces — round eyes that blink and glance, an optional mouth — and three states an agent can be in: idle, working and sleeping. Each one turns its head, looks around, hops and flips, and every state change is a cross-animation. Vector shapes drawn on a 2D canvas with nine body treatments: plush fur, glossy plastic, crisp rim lighting, a soft light ramp, unlit depth, liquid-metal reflections, refractive glass, acrylic jelly, or a cyberpunk neon/mosaic glow. No WebGL or runtime dependencies.

The engine under `engine/` is the upstream pure-TypeScript renderer, copied as-is (only its type module was adapted to drop Vue). `BotAvatar.vue` is the Vue replacement for `BotAvatar.tsx`.

## Usage

```vue
<script setup lang="ts">
import { BotAvatar } from './blocks/bots'; // from src/App.vue; adjust to your path
// or: import BotAvatar from './blocks/bots/BotAvatar.vue';
</script>

<template>
  <BotAvatar type="clover" state="working" :size="64" />
  <BotAvatar type="star" :size="40" face="mouth" />
  <BotAvatar type="cat" color="#ff5c8a" hat="beret" glasses="round" />
</template>
```

Vue uses kebab-case in templates: `accessory-color`, `fur-length`, `jump-squash-ease`, `bow-tie`, `aria-label`, and so on.

`class`, `style` and all other canvas attributes (`id`, `title`, `data-*`, `@click`, ...) fall through to the root `<canvas>` the Vue way. A component template ref exposes the canvas as `.canvas` (`$el` is the same element).

## Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `type` | one of the 18 types | `clover` | Body shape. |
| `path` | `string` | the type's own | Custom SVG outline in the 100×100 box, centred on (50, 50). The type still picks the face position, colour and label. |
| `face` | `eyes \| mouth` | the type's own | `mouth` adds a small state-aware mouth. |
| `eyes` | `default \| round \| dot \| happy \| sleepy \| angry \| worried` | `default` | The eyes' look on top of the states' own motion: filled circles (big or small), always-laughing arcs, heavy lids, or the open eyes under slanted brows. |
| `state` | `default \| working \| sleeping` | `default` | Idle glance/flip, busy hopping and spinning, or asleep with slow breaths. |
| `size` | `number \| string` | `64` | Px, or any CSS length. |
| `color` | `string` | the type's palette colour | Body colour. |
| `ink` | `string` | auto | Face ink; auto is dark, or light on a dark body. |
| `brightness` | `number` | `1` (type's own on some) | 0.5–1.5 useful. |
| `saturation` | `number` | `1.5` (type's own on some) | 0.5–2.5; past 1.5 the colour is pushed toward its most vivid shade. |
| `speed` | `number` | `1` | Multiplier on every animation. |
| `paused` | `boolean` | `false` | Freeze on the current frame. |
| `seed` | `number` | instance id | 0–1; offsets blink and glance timing. |
| `shading` | `fabric \| plastic \| crisp \| smooth \| flat \| metal \| glass \| jelly \| neon \| boolean` | `fabric` | `fabric` is plush fur, `plastic` is glossy, `crisp` is rim-lit vector shading, `smooth` is a soft light ramp, `flat` uses depth without lighting, `metal` adds banded reflections, `glass` adds translucency and a rim, `jelly` is a thick acrylic gel with a bright bevelled rim and suspended glow, and `neon` adds an emissive halo. `:shading="true"`/`false` (or a bare `shading` attribute) mean `crisp`/`flat`. |
| `hat` | `none \| beret \| beanie \| party \| crown \| tophat \| wizard \| halo \| flower` | `none` | |
| `glasses` | `none \| round \| square \| shades` | `none` | |
| `headphones` | `boolean` | `false` | |
| `bowTie` / `bow-tie` | `boolean` | `false` | |
| `scarf` | `boolean` | `false` | A knitted scarf draped across the front, with a hanging tail. |
| `accessoryColor` | `string` | `#27272b` | Hat, headphones and bow tie colour. |
| `shadow` | `number` | `1.15` fabric, `0.35` others | Shadow-side strength, 0–2. |
| `highlight` | `number` | `1.45` fabric, `1.3` others | Lit-side strength, 0–2. |
| `depth` | `number` | `0.65` | Body thickness, 0.2–2. |
| `roundness` | `number` | `1` | Plastic/fabric depth profile: cushion at 1, slab at 0. |
| `furLength` | `number` | `1` | 0.3–2.5. |
| `furDensity` | `number` | `1.6` | 0.3–2. |
| `furFuzz` | `number` | `0.9` | 0–1. |
| `furClumps` | `number` | `0.4` | 0–1. |
| `furCurl` | `number` | `0.7` | 0–1. |
| `furGravity` | `number` | `0.9` | 0–1. |
| `light` | `number` | `295` fabric, `300` others | Degrees clockwise from the top. |
| `rim` | `number` | `0.6` fabric, `0.5` others | 0–2. |
| `backLight` | `number` | auto | Fabric back-light angle. |
| `lightFront` | `number` | `32` | Fabric key-light roundness, 0–85°. |
| `shine` | `number` | `0` | Fabric fibre highlights, 0–2. |
| `sheen` | `number` | `0` | Fabric satin edge sheen, 0–2. |
| `backSoftness` | `number` | `1` | Fabric back-light softness, 0–1. |
| `spread` | `number` | `1.55` (`1.6` fabric) | 0.4–2.5. |
| `pose` | `{ yaw?, pitch?, roll? }` | — | Hold a still orientation in radians (usually with `paused`). |
| `interactive` | `boolean` | `true` | Pointer following and click hop. |
| `theme` | `auto \| dark \| light` | `auto` | Reads an ancestor `data-theme` / `.dark` / `.light`, then `prefers-color-scheme`. |
| `turn` | `number` | `1` | Idle head-turn reach, 0–2. |
| `whirl` | `number` | `0` | Spin trail strength, 0–2. |
| `whirlSize` | `number` | `1` | 0.6–1.6. |
| `whirlWidth` | `number` | `1` | 0.4–2. |
| `whirlLength` | `number` | `1` | 0.4–1.6. |
| `whirlTilt` | `number` | `1` | 0.5–1.8. |
| `jumpHeight` | `number` | `26` | Body units (body is 100 tall). |
| `jumpTime` | `number` | `0.68` | Seconds in the air. |
| `jumpStretch` | `number` | `1` | 0–2. |
| `jumpSquash` | `number` | `1.15` | 0–2. |
| `jumpSquashTime` | `number` | `0.37` | |
| `jumpSquashEase` | `sharp \| pulse \| soft \| bouncy` | `pulse` | |
| `jumpGroundTime` | `number` | `0.11` | |
| `jumpGroundEase` | `sharp \| pulse \| soft \| bouncy` | `pulse` | |
| `jumpRiseTime` | `number` | `0.33` | |
| `jumpRiseEase` | `sharp \| pulse \| soft \| bouncy` | `pulse` | |
| `jumpClickSquashTime` | `number` | `0.24` | |
| `jumpSpin` | `number` | `1` | Whole turns, 0–2. |
| `jumpLean` | `number` | `6` | Degrees. |
| `jumpEvery` | `number` | `8` | Seconds between idle jumps; 0 disables. |
| `jumpLand` | `number` | `0` | Seconds around touch-down the landing squash starts. |
| `aria-label` / `ariaLabel` | `string` | `"<Type> bot, <state>"` | Overrides the per-state label. |

### Types

`clover`, `flower`, `triangle`, `square`, `blob`, `ghost`, `circle`, `drop`, `star`, `droid`, `mech`, `alien`, `hexagon`, `cat`, `cloud`, `pill`, `pebble`, `puddle`.

### Custom shape

```vue
<script setup lang="ts">
const heart = 'M50 88C50 88 12 64 12 38C12 24 23 14 35 14C42 14 47 18 50 23C53 18 58 14 65 14C77 14 88 24 88 38C88 64 50 88 50 88Z';
</script>

<template>
  <BotAvatar type="circle" :path="heart" color="#ff5c8a" />
</template>
```

The stock outlines are exported as `botAvatarShapes`.

## Behaviour kept from the official component

- `role="img"` with a per-state `aria-label` ("Clover bot, working").
- Device pixel ratio capped at 2; the canvas backing store always matches the laid-out box × overscan.
- One shared `requestAnimationFrame` loop for every avatar; each instance unsubscribes when scrolled offscreen (`IntersectionObserver`) or when the tab is hidden (the ticker also stops entirely with no subscribers).
- `prefers-reduced-motion: reduce` draws the state's still rest pose and starts no loop.
- Pointer following within three head-widths and a click hop, in any state; `interactive=false` turns both off while your own `@click` still runs.
- State changes cross-animate over the upstream timed curves; `pose` holds the rest pose at a fixed orientation.
- Plastic and fabric materials bake once per shape on idle time and are shared; a new look waits for its bake (hurried) instead of flashing the flat stand-in, and a page of avatars appears together.
- The canvas draws at `size × 1.5` and pulls itself back with negative margins (top raised by `RISE`), so hops and flips never clip while layout stays exactly `size` square. `max-width: none` keeps that guarantee under host stylesheets that cap canvas width.
- Each instance seeds from Vue's `useId()`, so a roster does not blink in unison. Pass the same `seed` to synchronise avatars.
- SSR-safe: setup touches neither `window` nor `Path2D`; the canvas paints after mount.

## BotList

A roster built around `BotAvatar`: rows of avatar, name, one-line preview, optional timestamp and unread badge, with hover and focus surfaces, single selection (`v-model`), anchor rows, dark mode and arrow-key focus movement. BotList injects its own stylesheet once on import.

```vue
<script setup lang="ts">
import { BotList, type BotListItem } from 'familiar-vue/bots'

const threads: BotListItem[] = [
  {
    id: 'design',
    name: 'Design bot',
    preview: 'Picked three type scales.',
    meta: '09:41',
    unread: 2,
    avatar: { type: 'pill', shading: 'neon', state: 'working', color: '#ff3355' },
  },
  {
    id: 'weekly',
    name: 'Weekly report',
    preview: 'The three lines are ready.',
    avatar: { type: 'cat', shading: 'fabric', state: 'happy', eyes: 'happy', hat: 'beret' },
  },
]

const selected = ref('design')
</script>

<template>
  <BotList v-model="selected" :items="threads" aria-label="Assistants" @select="onSelect" />
</template>
```

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `items` | `BotListItem[]` | — | Rows. `name` is required; `id`, `preview`, `avatar`, `href`, `meta`, `unread`, `disabled` are optional. |
| `modelValue` / `v-model` | `string` | — | Selected row id. Leave unset for uncontrolled selection. |
| `initial` | `string \| number` | — | Row selected initially in uncontrolled use: an id or an index. |
| `ariaLabel` | `string` | `Bots` | Accessible name for the list. |
| `avatarSize` | `number \| string` | `48` | Layout size of each avatar. |
| `theme` | `auto \| dark \| light` | `auto` | Reads an ancestor `data-theme` attribute or `dark` / `light` class, then `prefers-color-scheme`. |
| `surface` | `card \| plain` | `card` | Rounded panel, or transparent for embedding. |
| `gap` | `number` | `6` | Space between rows, in px. |
| `divided` | `boolean` | `false` | Rule between rows. |
| `compactAt` | `number` | `190` | Width at or below which rows fold to their avatar alone, for a narrow rail. `0` keeps the rows expanded at any width. |

`avatar` takes the same look as `BotAvatar` (`type`, `shading`, `state`, `color`, `eyes`, `hat`, `glasses`, `headphones`, `bowTie`, `scarf`, `speed`, `seed`, …) except `size` and `theme`, which the list owns. Avatars are non-interactive inside a row by default so a click selects the row; set `avatar.interactive` to restore pointer play.

Slots: `avatar` (scoped: `item`, `index`), `trailing` (scoped: `item`, `index`, `selected`), `empty`. Events: `update:modelValue` (id) and `select` (`{ id, index, item }`). Rows use `<button>`, or `<a>` when `href` is set; arrow keys, Home and End move focus between rows.

The list measures its own width. At or below `compactAt` it sets `data-compact` and keeps only the avatars, centred, with unread dots on the avatar and the name as the row's accessible label and tooltip. That makes the same list work as a full roster and as the rail of a resizable sidebar — see `familiar-vue/panels`.

## Drawing it yourself

The rig, renderer and material caches are exported, mirroring the upstream package:

```ts
import {
  BotAvatarSim,
  drawBotAvatarFrame,
  botAvatarShapes,
  botAvatarPresets,
  autoInk,
  BOT_AVATAR_OVERSCAN,
} from './blocks/bots';

const sim = new BotAvatarSim(0.5, 'working');
sim.update(1 / 60);
drawBotAvatarFrame(ctx, 64, sim.pose, {
  path: new Path2D(botAvatarShapes.clover),
  ...botAvatarPresets.clover, // face, faceX, faceY, faceScale, color
  ink: autoInk(botAvatarPresets.clover.color),
  shading: 'plastic',
  typeKey: 'clover',
  dpr: devicePixelRatio,
});
```

`warmBotAvatarPlastic(type, path, devicePx)` bakes a material ahead of time; `warmBotAvatarPlastic(type, path, devicePx, depth, true)` also queues fabric's pile on idle time.

## Files

- `BotAvatar.vue` — Vue wrapper.
- `types.ts` — public Vue prop types.
- `engine/` — upstream pure-TS engine (`engine.ts`, `draw.ts`, `plastic.ts`, `mesh.ts`, `wear.ts`, `color.ts`, `shapes.ts`, `presets.ts`, `ticker.ts`, `types.ts`).

## License

The Vue wrapper is a derivative of the upstream `bot-avatars` package.
