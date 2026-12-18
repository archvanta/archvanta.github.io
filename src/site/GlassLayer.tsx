/**
 * The liquid-glass button surface from liqui.design (MIT), built on its refraction kernel
 * `@liqui-design/glass`. The registry's own button.tsx could not be fetched here, so this ports
 * its glass variant with the same defaults (radius → capsule, blur 1, refraction 45, bezel 11)
 * as a layer that sits behind a button's own content. Chromium refracts the page behind it;
 * Safari and Firefox fall back to frosted blur. Solid buttons stay flat, as in liqui.
 *
 * The kernel draws a displacement map on a canvas for every button, so it loads and mounts only
 * once the page is idle after load. Until then the button keeps its plain frosted surface; this
 * keeps first paint and the main thread free on slow phones.
 */
import { createElement, useSyncExternalStore, type ComponentType } from 'react';
import '@liqui-design/glass/tokens.css';
import '@liqui-design/glass/styles.css';

type GlassProps = { 'aria-hidden'?: 'true'; className?: string; radius?: number; blur?: number; refraction?: number; bezel?: number; frost?: number; specular?: number };

let Glass: ComponentType<GlassProps> | null = null;
let started = false;
const listeners = new Set<() => void>();

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  const go = () => {
    void import('@liqui-design/glass').then((m) => {
      Glass = m.LiquiGlass as ComponentType<GlassProps>;
      listeners.forEach((l) => l());
    });
  };
  const idle = () => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 1200));
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
}

function subscribe(l: () => void) {
  listeners.add(l);
  start();
  return () => listeners.delete(l);
}

export function GlassLayer({ radius = 999, refraction = 45, bezel = 11 }: { radius?: number; refraction?: number; bezel?: number }) {
  const ready = useSyncExternalStore(subscribe, () => Glass !== null, () => false);
  if (!ready || !Glass) return <span aria-hidden="true" className="lg-glass-layer lg-glass-layer--pending" />;
  return createElement(Glass, {
    'aria-hidden': 'true',
    className: 'lg-glass-layer',
    radius,
    blur: 1,
    refraction,
    bezel,
    frost: 0.35,
    specular: 0.9,
  });
}
