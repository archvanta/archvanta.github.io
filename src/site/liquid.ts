import { useEffect } from 'react';
import { motionMode } from '../lib/motion';

/**
 * Liquid glass layer: the script half of `liquid.css`.
 *
 * - an ambient light field and a scroll progress line behind/above the page (decorative, outside the React tree);
 * - the floating header's scrolled / hidden states;
 * - a glass pill that slides between the main navigation links and between filter buttons;
 * - a soft light that follows the pointer across glass panels and cards;
 * - staggered blur-in reveals for cards, figures and list rows that have no reveal of their own;
 * - a magnetic pull on the main call-to-action buttons;
 * - a picture that flies from a work card into the project page it opens (view transition).
 *
 * Everything degrades: without script the page is fully visible; `data-motion="reduced"` turns all movement off and
 * `lite` keeps only short fades (see lib/motion.ts). Only transform, opacity and CSS variables change while scrolling.
 */

const PILL_TRACKS = '.sx-nav ul, .sx-filter';
const SPOT = [
  '.sx-cover-grid',
  '.sx-page-head',
  '.sx-feature',
  '.sx-cta',
  '.sx-hello',
  '.sx-capability',
  '.sx-dc-feature',
  '.sx-card',
  '.sx-venture',
  '.sx-index--map > li',
  '.sx-practice > *',
  '.sx-stats',
].join(',');
/** Items that get a staggered entrance when they have none of their own. */
const AUTO_REVEAL = [
  '.sx-feature-fig',
  '.sx-sheet-strip > li',
  '.sx-practice > *',
  '.sx-ventures > *',
  '.sx-index > li',
  '.sx-stats > div',
  '.sx-cv-list > li',
  '.sx-contact-list > li',
  '.sx-skills > *',
  '.sx-facts > *',
  '.sx-gallery > *',
  '.sx-footer-top > *',
].join(',');
const MAGNETIC = '.sx-btn--solid, .sx-hero-actions .sx-btn, .sx-cta .sx-btn';

const finePointer = () => typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;
const moving = () => motionMode() === 'full';

/* ---------- Decorative layers (once per document) ---------- */

function ensureLayers() {
  if (document.querySelector('.lg-ambient')) return;
  const amb = document.createElement('div');
  amb.className = 'lg-ambient';
  amb.setAttribute('aria-hidden', 'true');
  amb.innerHTML = '<i class="lg-photo"></i><i class="lg-orb lg-orb--a"></i><i class="lg-orb lg-orb--b"></i><i class="lg-orb lg-orb--c"></i><i class="lg-grain"></i>';
  const bar = document.createElement('div');
  bar.className = 'lg-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(amb);
  document.body.append(bar);
}

/* ---------- Header: compact once scrolled, tucked away while reading down, back on any scroll up ---------- */

function headerState(): () => void {
  const root = document.documentElement;
  let last = window.scrollY;
  let frame = 0;
  let travel = 0;
  const update = () => {
    frame = 0;
    const y = Math.max(0, window.scrollY);
    const dy = y - last;
    last = y;
    root.dataset.lgScrolled = y > 24 ? 'true' : 'false';
    // Progress for browsers without scroll-driven animations.
    const max = document.documentElement.scrollHeight - innerHeight;
    root.style.setProperty('--lg-progress', max > 0 ? (y / max).toFixed(4) : '0');
    const header = document.querySelector('.sx-header');
    const busy = !!document.querySelector('dialog[open]') || !!header?.contains(document.activeElement);
    travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
    if (busy || y < 320 || !moving()) root.dataset.lgHide = 'false';
    else if (travel > 48) root.dataset.lgHide = 'true';
    else if (travel < -12) root.dataset.lgHide = 'false';
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', onScroll);
  };
}

/* ---------- Sliding glass pill ---------- */

function activeItem(track: HTMLElement): HTMLElement | null {
  return track.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed="true"]');
}

function placePill(track: HTMLElement, target: HTMLElement | null) {
  if (!target || target.offsetWidth === 0) {
    track.dataset.lgPill = 'off';
    return;
  }
  const t = track.getBoundingClientRect();
  const r = target.getBoundingClientRect();
  track.style.setProperty('--lg-x', `${r.left - t.left}px`);
  track.style.setProperty('--lg-y', `${r.top - t.top}px`);
  track.style.setProperty('--lg-w', `${r.width}px`);
  track.style.setProperty('--lg-h', `${r.height}px`);
  track.dataset.lgPill = target.matches('[aria-current="page"], [aria-pressed="true"]') ? 'on' : 'hover';
}

function pills(): () => void {
  const offs: (() => void)[] = [];
  document.querySelectorAll<HTMLElement>(PILL_TRACKS).forEach((track) => {
    if (track.dataset.lgBound) return;
    track.dataset.lgBound = 'true';
    const items = () => Array.from(track.querySelectorAll<HTMLElement>(':scope > li > a, :scope > button'));
    let hovering: HTMLElement | null = null;
    const sync = () => placePill(track, hovering ?? activeItem(track));
    sync();
    // First placement is instant; after that the pill glides.
    requestAnimationFrame(() => requestAnimationFrame(() => (track.dataset.lgReady = 'true')));
    // Filter tabs keep the pill on the chosen tab; only the navigation follows the pointer.
    const follows = !track.matches('.sx-filter');
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !follows) return;
      const item = (e.target as HTMLElement).closest<HTMLElement>('a, button');
      if (item && items().includes(item)) {
        hovering = item;
        sync();
      }
    };
    const leave = () => {
      hovering = null;
      sync();
    };
    const focus = (e: FocusEvent) => {
      const item = (e.target as HTMLElement).closest<HTMLElement>('a, button');
      if (follows && item && item.matches(':focus-visible')) {
        hovering = item;
        sync();
      }
    };
    track.addEventListener('pointerover', over);
    track.addEventListener('pointerleave', leave);
    track.addEventListener('focusin', focus);
    track.addEventListener('focusout', leave);
    const mo = new MutationObserver(sync);
    mo.observe(track, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-current'], childList: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(track);
    void document.fonts?.ready.then(sync);
    offs.push(() => {
      track.removeEventListener('pointerover', over);
      track.removeEventListener('pointerleave', leave);
      track.removeEventListener('focusin', focus);
      track.removeEventListener('focusout', leave);
      mo.disconnect();
      ro?.disconnect();
      delete track.dataset.lgBound;
    });
  });
  return () => offs.forEach((f) => f());
}

/* ---------- Pointer light on glass ---------- */

function spotlight(): () => void {
  if (!finePointer()) return () => undefined;
  let frame = 0;
  let pending: { el: HTMLElement; x: number; y: number } | null = null;
  const apply = () => {
    frame = 0;
    if (!pending) return;
    const { el, x, y } = pending;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${x - r.left}px`);
    el.style.setProperty('--my', `${y - r.top}px`);
    el.dataset.lgLit = 'true';
  };
  let lit: HTMLElement | null = null;
  const move = (e: PointerEvent) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(SPOT) ?? null;
    if (lit && lit !== el) delete lit.dataset.lgLit;
    lit = el;
    if (!el) return;
    pending = { el, x: e.clientX, y: e.clientY };
    if (!frame) frame = requestAnimationFrame(apply);
  };
  const out = () => {
    if (lit) delete lit.dataset.lgLit;
    lit = null;
  };
  document.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', out);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', out);
  };
}

/* ---------- Staggered reveal for items without one ---------- */

function reveals(): () => void {
  const els = Array.from(document.querySelectorAll<HTMLElement>(AUTO_REVEAL)).filter(
    (el) => !el.classList.contains('sx-reveal') && !el.closest('.sx-reveal:not(.is-in)') && !el.dataset.lgReveal,
  );
  if (!els.length) return () => undefined;
  const root = document.documentElement;
  const instant = !('IntersectionObserver' in window) || motionMode() === 'reduced';
  const booting = !!root.dataset.boot;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    // Content already on screen while a built page is being taken over stays put (no replayed entrance).
    el.dataset.lgReveal = instant || (booting && r.top < innerHeight && r.bottom > 0) ? 'in' : 'pending';
  }
  if (instant) return () => undefined;
  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach((e, i) => {
          const el = e.target as HTMLElement;
          el.style.setProperty('--lg-i', String(Math.min(i, 6)));
          el.dataset.lgReveal = 'in';
          io.unobserve(el);
        });
    },
    { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
  );
  els.filter((el) => el.dataset.lgReveal === 'pending').forEach((el) => io.observe(el));
  const show = () => els.forEach((el) => (el.dataset.lgReveal = 'in'));
  window.addEventListener('beforeprint', show);
  return () => {
    io.disconnect();
    window.removeEventListener('beforeprint', show);
  };
}

/** Elements carrying `.sx-reveal` that enter together get a stagger index too. */
function staggerExisting(): () => void {
  if (!('IntersectionObserver' in window)) return () => undefined;
  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach((e, i) => {
          (e.target as HTMLElement).style.setProperty('--lg-i', String(Math.min(i, 5)));
          io.unobserve(e.target);
        });
    },
    // Fires a touch earlier than the reveal itself, so the index is set before the transition starts.
    { threshold: 0, rootMargin: '0px 0px 4% 0px' },
  );
  document.querySelectorAll('.sx-reveal:not(.is-in)').forEach((el) => io.observe(el));
  return () => io.disconnect();
}

/* ---------- Magnetic buttons ---------- */

function magnetic(): () => void {
  if (!finePointer()) return () => undefined;
  const move = (e: PointerEvent) => {
    if (!moving()) return;
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(MAGNETIC);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
    const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
    el.style.setProperty('--lg-mx', `${(dx * 10).toFixed(2)}px`);
    el.style.setProperty('--lg-my', `${(dy * 8).toFixed(2)}px`);
  };
  const out = (e: PointerEvent) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(MAGNETIC);
    if (el && !el.contains(e.relatedTarget as Node | null)) {
      el.style.removeProperty('--lg-mx');
      el.style.removeProperty('--lg-my');
    }
  };
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerout', out, { passive: true });
  return () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerout', out);
  };
}

/* ---------- Card picture flies into the project page ---------- */

function morphOnOpen(): () => void {
  const root = document.documentElement;
  let timer = 0;
  const click = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (motionMode() !== 'full' || root.dataset.vtSupport !== 'yes') return;
    const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a.sx-card[href], .pmc a[href]');
    if (!link || !/\/work\/[^/]+\/?$/.test(new URL(link.href, location.href).pathname)) return;
    // Only one element may carry the name in each snapshot: skip when a project hero is already on screen.
    if (document.querySelector('.sx-proj-hero')) return;
    const img = (link.closest('.pmc') ?? link).querySelector<HTMLElement>('img');
    if (!img) return;
    img.style.setProperty('view-transition-name', 'lg-media');
    root.dataset.lgMorph = 'true';
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      delete root.dataset.lgMorph;
      img.style.removeProperty('view-transition-name');
    }, 1400);
  };
  // Capture phase: runs before the site's own link handler starts the transition.
  document.addEventListener('click', click, true);
  return () => {
    document.removeEventListener('click', click, true);
    window.clearTimeout(timer);
  };
}

/* ---------- Hooks ---------- */

/** Document-wide parts: call once from the app shell. */
export function useLiquidShell() {
  useEffect(() => {
    document.documentElement.dataset.lg = 'on';
    ensureLayers();
    const offs = [headerState(), spotlight(), magnetic(), morphOnOpen()];
    return () => offs.forEach((f) => f());
  }, []);
}

/** Per-page parts: call with the current path so they re-run after each page renders. */
export function useLiquidPage(path: string) {
  useEffect(() => {
    let offs: (() => void)[] = [];
    // After the page (possibly lazy) has committed.
    const frame = requestAnimationFrame(() => {
      offs = [pills(), reveals(), staggerExisting()];
    });
    // Late content (data that arrives after the first paint) still gets its pills and reveals.
    const late = window.setTimeout(() => {
      offs.push(pills(), reveals());
    }, 900);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(late);
      offs.forEach((f) => f());
    };
  }, [path]);
}
