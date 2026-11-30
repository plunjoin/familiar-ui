/* The engine's own vocabulary: the body shapes, faces, states, materials and
   accessories. The React wrapper's prop interface has been replaced by the
   Vue-facing one in ../types.ts; nothing in this file depends on React. */

/** The eighteen body shapes. */
export type BotAvatarType =
  | 'clover'
  | 'flower'
  | 'triangle'
  | 'square'
  | 'blob'
  | 'ghost'
  | 'circle'
  | 'drop'
  | 'star'
  | 'droid'
  | 'mech'
  | 'alien'
  | 'hexagon'
  | 'cat'
  | 'cloud'
  | 'pill'
  | 'pebble'
  | 'puddle';

/**
 * What the face is made of. The eyes alone by default; `mouth` adds a
 * small mouth that changes with the state.
 */
export type BotAvatarFace = 'eyes' | 'mouth';

/** The expressions: a mood laid over the idle motion — a face, and a
    symbol that floats by it. `happy` winks, `sleepy` droops with a Zzz,
    `questioning` tilts its head under a ?, `loving` has heart eyes and
    hearts, `surprised` startles under a !!, `playful` bounces in sparkles. */
export type BotAvatarMood = 'happy' | 'sleepy' | 'questioning' | 'loving' | 'surprised' | 'playful';

/** What the bot is doing. Each state is a pose plus its own motion; the
    moods ride on the idle motion. */
export type BotAvatarState = 'default' | 'working' | 'sleeping' | BotAvatarMood;

/** How the landing squash of a jump plays out. */
export type BotAvatarSquashEase = 'sharp' | 'pulse' | 'soft' | 'bouncy';

/**
 * How the body is lit. `fabric` (default): a plush faux fur — a baked
 * pillow form under a studio light, fine strands combed down the form and
 * gathered into lit locks, the silhouette breaking into soft tufts with a
 * haze of hairs; the eyes turn into glossy beads. `plastic`: the same form
 * as a real glossy material shaded per pixel — a hot spot and a sheen, a
 * Fresnel rim, a window reflection, saturated shadows. `crisp`: a lit rim with
 * a clean edge round the front, vector-style. `smooth`: no edge, a soft
 * shadow and highlight across the whole form. `flat`: the depth alone, no
 * lighting. `metal`: liquid-style hard reflections over a dark chrome body.
 * `glass`: a translucent, refractive volume with chromatic rims.
 * `jelly`: a thick acrylic gel — a saturated body under a bright bevelled
 * rim, with a suspended glow and a crisp window. `neon`: an emissive
 * cyberpunk body with a coloured halo and mosaic flicker.
 */
export type BotAvatarShading =
  | 'crisp'
  | 'smooth'
  | 'plastic'
  | 'flat'
  | 'fabric'
  | 'metal'
  | 'glass'
  | 'jelly'
  | 'neon';

/** Something to wear on the head. */
export type BotAvatarHat = 'none' | 'beret' | 'beanie' | 'party' | 'crown' | 'tophat' | 'wizard' | 'halo' | 'flower';

/** Something to wear over the eyes. */
export type BotAvatarGlasses = 'none' | 'round' | 'square' | 'shades';

/**
 * The eyes' look on top of the states' own motion: `default` as the library
 * has it; `round` and `dot` filled circles (big and small); `happy` always
 * laughing arcs; `sleepy` heavy lids; `angry` and `worried` the open eyes
 * under slanted brows.
 */
export type BotAvatarEyes = 'default' | 'round' | 'dot' | 'happy' | 'sleepy' | 'angry' | 'worried';

export interface BotAvatarPreset {
  /** Display name, for labels and the default `aria-label`. */
  label: string;
  /** The type's own body colour. */
  color: string;
  /** The face the type ships with. */
  face: BotAvatarFace;
  /** Where the face sits, in the 100×100 body box. */
  faceX: number;
  faceY: number;
  /** Face scale: shapes with a small middle wear a smaller face. */
  faceScale: number;
  /** The type's own `brightness` and `saturation`, where the props leave
      them out (otherwise 1 and 1.5). */
  brightness?: number;
  saturation?: number;
}
