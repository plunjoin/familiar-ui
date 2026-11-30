/* Public entry point for the Vue 3 port of bot-avatars (MIT).
   Mirrors the upstream package's exports, with the React wrapper swapped
   for BotAvatar.vue. */

export { default as BotAvatar } from './BotAvatar.vue';
export { default as BotList } from './BotList.vue';
export { default } from './BotAvatar.vue';

export {
  botAvatarPresets,
  botAvatarPalette,
  botAvatarTypes,
  botAvatarFaces,
  botAvatarStates,
  stateLabels,
} from './engine/presets';
export { SHAPE_PATHS as botAvatarShapes, SHAPE_PARTS as botAvatarParts } from './engine/shapes';
export { autoInk, luminance, parseColor, shade } from './engine/color';
export { Sim as BotAvatarSim, restPose, JUMP_DEFAULTS as botAvatarJumpDefaults } from './engine/engine';
export {
  draw as drawBotAvatarFrame,
  OVERSCAN as BOT_AVATAR_OVERSCAN,
  RISE as BOT_AVATAR_RISE,
  LIGHT_DEFAULTS as BOT_AVATAR_LIGHTS,
} from './engine/draw';
export { warmPlastic as warmBotAvatarPlastic } from './engine/plastic';
/* the plastic material's building blocks, for renderers on other canvases */
export {
  buildForm as bakeBotAvatarForm,
  buildMatcap as buildBotAvatarMatcap,
  shadeTexels as shadeBotAvatarTexels,
  capFrame as botAvatarCapFrame,
  tierFor as botAvatarTier,
  PAD as BOT_AVATAR_PAD,
  SPAN as BOT_AVATAR_SPAN,
  MATCAP_SIZE as BOT_AVATAR_MATCAP_SIZE,
} from './engine/plastic';

export type { BotAvatarProps } from './types';
export type { BotListItem, BotListProps, BotListSelect } from './list-types';
export type {
  BotAvatarType,
  BotAvatarFace,
  BotAvatarEyes,
  BotAvatarState,
  BotAvatarMood,
  BotAvatarShading,
  BotAvatarSquashEase,
  BotAvatarPreset,
  BotAvatarHat,
  BotAvatarGlasses,
} from './types';
export type { JumpConfig as BotAvatarJumpConfig, Pose as BotAvatarPose } from './engine/engine';
export type { DrawConfig as BotAvatarDrawConfig } from './engine/draw';
export type {
  Form as BotAvatarForm,
  Frame as BotAvatarFrame,
  Material as BotAvatarMaterial,
  Rig as BotAvatarRig,
} from './engine/plastic';
