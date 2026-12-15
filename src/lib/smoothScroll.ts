type ScrollOptions = { offset?: number; immediate?: boolean; force?: boolean };

/** Native scrolling only: no smooth-scroll library. Route restoration is an instant jump. */
export function restoreScroll(top: number) {
  window.scrollTo({ top, behavior: 'instant' });
}

export function smoothScrollTo(target: number | HTMLElement, options: ScrollOptions = {}) {
  const top = (typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY) + (options.offset ?? 0);
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top, behavior: options.immediate || reduce ? 'instant' : 'smooth' });
}
