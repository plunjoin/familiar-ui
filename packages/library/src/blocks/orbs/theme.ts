// Theme resolution: explicit prop → ancestor data-theme/.dark|.light
// class (watched live) → prefers-color-scheme (subscribed live).
//
// Vue port of upstream theme.ts. Everything observable lives in refs and
// lifecycle hooks; the host element is the component's canvas ref.

import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';
import type { OrbTheme } from './types';

function ancestorTheme(el: Element | null): boolean | null {
  let node: Element | null = el;
  while (node) {
    const attr = node.getAttribute('data-theme');
    if (attr === 'dark') return true;
    if (attr === 'light') return false;
    if (node.classList.contains('dark')) return true;
    if (node.classList.contains('light')) return false;
    node = node.parentElement;
  }
  return null;
}

function systemDark(): boolean {
  return typeof matchMedia === 'undefined' || matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Resolve the effective dark/light substrate for a mounted element. */
export function useResolvedDark(theme: Ref<OrbTheme>, hostRef: Ref<Element | null>): Ref<boolean> {
  // Pre-mount fallback is dark, matching the upstream hook.
  const dark = ref(true);

  const resolve = (): void => {
    if (theme.value === 'dark') {
      dark.value = true;
      return;
    }
    if (theme.value === 'light') {
      dark.value = false;
      return;
    }
    const fromTree = ancestorTheme(hostRef.value);
    dark.value = fromTree ?? systemDark();
  };

  // Pin changes (auto → dark/light and back) and explicit values.
  watch(theme, resolve, { flush: 'post' });

  // Resolve during setup so pinned modes are already right, then again once
  // the canvas is in the DOM so ancestor attributes/classes are visible.
  resolve();

  let mq: MediaQueryList | null = null;
  let mo: MutationObserver | null = null;
  const onMq = (): void => {
    if (theme.value === 'auto') resolve();
  };

  onMounted(() => {
    resolve();

    // live OS/browser theme switches
    if (typeof matchMedia !== 'undefined') {
      mq = matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', onMq);
    }

    // live app-level toggles: watch class/data-theme flips on ancestors
    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      mo = new MutationObserver(() => {
        if (theme.value === 'auto') resolve();
      });
      mo.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme'],
        subtree: true
      });
    }
  });

  onBeforeUnmount(() => {
    mq?.removeEventListener('change', onMq);
    mo?.disconnect();
    mq = null;
    mo = null;
  });

  return dark;
}

/** Live `prefers-reduced-motion` — reduced users get a static frame. */
export function useReducedMotion(): Ref<boolean> {
  const reduced = ref(
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  let mq: MediaQueryList | null = null;
  const onChange = (e: MediaQueryListEvent): void => {
    reduced.value = e.matches;
  };

  onMounted(() => {
    if (typeof matchMedia === 'undefined') return;
    mq = matchMedia('(prefers-reduced-motion: reduce)');
    reduced.value = mq.matches;
    mq.addEventListener('change', onChange);
  });

  onBeforeUnmount(() => {
    mq?.removeEventListener('change', onChange);
    mq = null;
  });

  return reduced;
}
