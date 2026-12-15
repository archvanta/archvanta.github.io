/**
 * Motion helpers for ProjectMorphCard. Adapted from the "reading morph card" reference supplied
 * with the brief (one critically damped spring drives every layer between two measured layouts).
 */

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Progress of x through [a, b], eased in and out (smoothstep). */
export function seg(x: number, a: number, b: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** One exact step of a critically damped spring: no overshoot, reversible mid-flight. Returns [x, v]. */
export function springStep(x: number, v: number, target: number, omega: number, dt: number): [number, number] {
  const d = x - target;
  const c = v + omega * d;
  const e = Math.exp(-omega * dt);
  return [target + (d + c * dt) * e, (c - omega * (d + c * dt)) * e];
}

/** Offset, in slide widths, of slide j from carousel position s on a ring of n slides. */
export function ringOffset(j: number, s: number, n: number) {
  const k = j + n * Math.round((s - j) / n);
  return k - s;
}

/** Leading curve: reaches its end before p does. */
export const lead = (p: number, k: number) => 1 - Math.pow(1 - clamp01(p), k);

/**
 * Clip insets for a text box (top y, height h) split by the media frame's bottom edge fb:
 * [bottom inset for the light ink, top inset for the dark ink].
 */
export function inkCut(y: number, h: number, fb: number): [number, number] {
  const cut = Math.min(Math.max(fb - y, 0), h);
  return [h - cut, cut];
}

/** Shortest move on the ring from the current (unbounded) index to slide j. */
export function stepTo(index: number, j: number, n: number) {
  const cur = ((index % n) + n) % n;
  let d = j - cur;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return index + d;
}

/** A swipe counts only once it is clearly horizontal, so vertical page scrolling stays free. */
export function isHorizontalSwipe(dx: number, dy: number, min = 36) {
  return Math.abs(dx) >= min && Math.abs(dx) > Math.abs(dy) * 1.6;
}
