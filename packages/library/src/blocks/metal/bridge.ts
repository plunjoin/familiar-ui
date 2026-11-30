/**
 * Bridge between the shared render loop and per-instance glow overlays.
 *
 * The loop module does not import the glow engine directly — it invokes this
 * callback for queued instances, keeping the renderer independent of the
 * overlay implementation. This module runs once at import time and is the
 * Vue replacement for the module-scope wiring in upstream `MetalFx.tsx`.
 */
import type { MetalFxInstance } from './engine/renderer/core';
import { setGlowCallback } from './engine/renderer/loop';
import { updateGlow, type GlowHandles } from './engine/glow/glow';
import { ensureStylesInjected } from './styles';

// Styles exist before the first component render, even if the engine has not
// started yet. Idempotent and SSR-safe.
ensureStylesInjected();

export interface GlowEntry {
  handles: GlowHandles;
  themeRef: { current: 'dark' | 'light' };
}

/** Maps each live instance to its glow handles and a mutable theme cell. */
export const glowHandlesMap = new Map<MetalFxInstance, GlowEntry>();

setGlowCallback((inst, nowMs) => {
  const entry = glowHandlesMap.get(inst);
  if (!entry) return false;
  return updateGlow(entry.handles, inst, nowMs, inst.opacityMul * inst.glowGain, entry.themeRef.current);
});

/**
 * Opt-in introspection for dev tooling: with `globalThis.__MFX_DEBUG__ = true`
 * the live instance → glow map is exposed as `globalThis.__mfxGlow`.
 * Never set in production.
 */
export function exposeGlowDebug(): void {
  const g = globalThis as { __MFX_DEBUG__?: boolean; __mfxGlow?: unknown };
  if (g.__MFX_DEBUG__) g.__mfxGlow = glowHandlesMap;
}
