import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { tr } from '../content/portfolio';
import { useI18n } from '../lib/i18n';
import { brandHref } from '../lib/unifiedRouter';
import { pick } from './content';
import { statsFor, synopsisFor, type Featured, type Stat } from './featured';
import { I } from './icons';
import { inkCut, isHorizontalSwipe, lead, lerp, ringOffset, seg, springStep, stepTo } from './morph';
import { responsive, SIZES } from './responsive';

/**
 * A featured project card with two faces, adapted from the "reading morph card" reference.
 *
 * At rest: a full-bleed project picture, the title at the top start, the project link at the top
 * end and the facts along the baseline. Open (fine-pointer hover, keyboard focus inside, or the
 * touch toggle): the picture insets into a frame that becomes a carousel of this project's own
 * pictures, the title moves under it onto an opaque paper surface, and the summary and controls
 * settle in. Both faces are laid out for real as inert, hidden copies; every live layer is driven
 * between its two measured boxes by one critically damped spring, so text never scales as a bitmap.
 * Each piece of text has a light and a dark ink clipped at the frame's moving edge.
 */

type Box = { x: number; y: number; w: number; h: number };
type Geo = {
  frame: [Box, Box];
  title: [Box, Box];
  kicker: [Box, Box];
  btn: [Box, Box];
  stats: [Box, Box][];
  dividers: Box[];
  syn: Box;
};

const R_OUT = 18;
const INSET = 8;
const R_IN = R_OUT - INSET;
const OMEGA = 6.5;
const T_REST = 19;
const T_OPEN = 28;

const copyFor = {
  open: { en: 'Open project', fa: 'دیدن پروژه' },
  details: { en: 'Show details', fa: 'نمایش جزئیات' },
  hide: { en: 'Hide details', fa: 'بستن جزئیات' },
  prev: { en: 'Previous picture', fa: 'تصویر قبلی' },
  next: { en: 'Next picture', fa: 'تصویر بعدی' },
  show: { en: 'Show picture', fa: 'نمایش تصویر' },
  of: { en: 'of', fa: 'از' },
  failed: { en: 'This picture did not load.', fa: 'این تصویر بارگذاری نشد.' },
  ai: { en: 'AI concept image', fa: 'تصویر مفهومی هوش مصنوعی' },
};

export function ProjectMorphCard({ item }: { item: Featured }) {
  const { locale } = useI18n();
  const rtl = locale === 'fa';
  const p = item.project;
  const title = tr(p.title, locale);
  const kicker = tr(p.kicker ?? p.category, locale);
  const synopsis = synopsisFor(p, locale);
  const stats = statsFor(p, locale);
  const shown = stats.filter((s) => !s.restOnly);
  const scenes = item.scenes;
  const n = Math.max(scenes.length, 1);
  const href = brandHref(`/work/${p.slug}`);
  const openLabel = pick(copyFor.open, locale);

  const card = useRef<HTMLElement>(null);
  const ghostA = useRef<HTMLDivElement>(null);
  const ghostB = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const live = useRef({
    frame: null as HTMLDivElement | null,
    scrim: null as HTMLDivElement | null,
    ctl: null as HTMLDivElement | null,
    title: null as HTMLHeadingElement | null,
    kicker: null as HTMLDivElement | null,
    btn: null as HTMLAnchorElement | null,
    glass: null as HTMLSpanElement | null,
    solid: null as HTMLSpanElement | null,
    labelL: null as HTMLSpanElement | null,
    labelD: null as HTMLSpanElement | null,
    syn: null as HTMLParagraphElement | null,
    slides: [] as (HTMLDivElement | null)[],
    stats: [] as (HTMLDivElement | null)[],
    dividers: [] as (HTMLSpanElement | null)[],
  });
  const geo = useRef<Geo | null>(null);
  const anim = useRef({ m: 0, mv: 0, s: 0, sv: 0, raf: 0, last: 0, reduced: false });
  const target = useRef({ m: 0, s: 0 });
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const holdFocusClosed = useRef(false);

  const [hovered, setHovered] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [index, setIndex] = useState(0);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));
  const [failed, setFailed] = useState<Set<number>>(() => new Set());
  const [isStatic, setStatic] = useState(false);
  const isOpen = hovered || focusOpen || tapped;
  const current = ((index % n) + n) % n;

  // Load a picture only once it is about to be seen: never a hidden eager carousel download.
  useEffect(() => {
    if (!isOpen) return;
    setSeen((s) => {
      const want = [current, (current + 1) % n, (current - 1 + n) % n];
      if (want.every((k) => s.has(k))) return s;
      const next = new Set(s);
      want.forEach((k) => next.add(k));
      return next;
    });
  }, [isOpen, current, n]);

  // Render values the frame loop reads; kept in a ref so the callbacks stay stable.
  const params = useRef({ n, rtl, stats });
  useLayoutEffect(() => {
    params.current = { n, rtl, stats };
  });

  const draw = useCallback(() => {
    const { n, rtl, stats } = params.current;
    const g = geo.current;
    const L = live.current;
    if (!g) return;
    const s = anim.current.s;
    const m = seg(anim.current.m, 0, 1);
    const mf = lead(m, 1.5);
    const mt = lead(m, 2.4);
    const mb = lead(m, 3);
    const at = (pair: [Box, Box], k: number): Box => ({
      x: lerp(pair[0].x, pair[1].x, k),
      y: lerp(pair[0].y, pair[1].y, k),
      w: lerp(pair[0].w, pair[1].w, k),
      h: lerp(pair[0].h, pair[1].h, k),
    });
    const place = (el: HTMLElement, b: Box) => {
      el.style.transform = `translate3d(${b.x}px,${b.y}px,0)`;
    };
    const ink = (el: HTMLElement, b: Box, fb: number) => {
      const [l, d] = inkCut(b.y, b.h, fb);
      const light = el.children[0] as HTMLElement | undefined;
      const dark = el.children[1] as HTMLElement | undefined;
      if (light) light.style.clipPath = `inset(0 -40px ${l}px -40px)`;
      if (dark) dark.style.clipPath = `inset(${d}px -40px 0 -40px)`;
    };

    const f = at(g.frame, mf);
    const fb = f.y + f.h;
    if (L.frame) {
      place(L.frame, f);
      L.frame.style.width = `${f.w}px`;
      L.frame.style.height = `${f.h}px`;
      L.frame.style.borderRadius = `${lerp(R_OUT + 1, R_IN, mf)}px`;
    }
    if (L.scrim) L.scrim.style.opacity = String(1 - seg(m, 0, 0.5));
    const ctl = seg(m, 0.85, 1);
    if (L.ctl) {
      L.ctl.style.opacity = String(ctl);
      L.ctl.style.pointerEvents = ctl > 0.6 ? 'auto' : 'none';
    }
    const dir = rtl ? -1 : 1;
    L.slides.forEach((el, j) => {
      if (!el) return;
      const o = ringOffset(j, s, n);
      const near = Math.abs(o) < 0.999;
      el.style.transform = `translate3d(${(near ? o : 2) * f.w * dir}px,0,0)`;
      el.style.visibility = near ? 'visible' : 'hidden';
    });

    const tb = at(g.title, mt);
    if (L.title) {
      place(L.title, tb);
      L.title.style.width = `${tb.w + 1}px`;
      L.title.style.fontSize = `${lerp(T_REST, T_OPEN, mt)}px`;
      ink(L.title, tb, fb);
    }
    const kb = at(g.kicker, mt);
    if (L.kicker) {
      place(L.kicker, kb);
      L.kicker.style.width = `${kb.w + 1}px`;
      ink(L.kicker, kb, fb);
    }
    const b = at(g.btn, mb);
    const cut = inkCut(b.y, b.h, fb);
    if (L.btn) {
      place(L.btn, b);
      L.btn.style.width = `${b.w}px`;
      L.btn.style.height = `${b.h}px`;
    }
    const top = `inset(0 0 ${cut[0]}px 0)`;
    const bottom = `inset(${cut[1]}px 0 0 0)`;
    if (L.glass) L.glass.style.clipPath = top;
    if (L.labelL) L.labelL.style.clipPath = top;
    if (L.solid) L.solid.style.clipPath = bottom;
    if (L.labelD) L.labelD.style.clipPath = bottom;

    g.stats.forEach((pair, i) => {
      const el = L.stats[i];
      if (!el) return;
      const r = at(pair, m);
      place(el, r);
      el.style.opacity = String(stats[i]?.restOnly ? 1 - seg(m, 0, 0.25) : 1);
      ink(el, r, fb);
    });
    g.dividers.forEach((d, i) => {
      const el = L.dividers[i];
      if (!el) return;
      place(el, d);
      el.style.height = `${d.h}px`;
      el.style.opacity = String(1 - seg(m, 0, 0.2));
    });
    const sy = seg(m, 0.8, 1);
    if (L.syn) {
      L.syn.style.transform = `translate3d(${g.syn.x}px,${g.syn.y + (1 - sy) * 8}px,0)`;
      L.syn.style.width = `${g.syn.w}px`;
      L.syn.style.opacity = String(sy);
    }
  }, []);

  const measure = useCallback(() => {
    const c = card.current;
    const A = ghostA.current;
    const B = ghostB.current;
    if (!c || !A || !B) return;
    // One batch of reads, then one draw (writes).
    const cr = c.getBoundingClientRect();
    if (cr.width === 0) return;
    const r = (el: Element | null): Box => {
      if (!el) return { x: 0, y: 0, w: 0, h: 0 };
      const q = el.getBoundingClientRect();
      return { x: q.left - cr.left, y: q.top - cr.top, w: q.width, h: q.height };
    };
    const q = (root: HTMLElement, sel: string) => root.querySelector(sel);
    const qa = (root: HTMLElement, sel: string) => Array.from(root.querySelectorAll(sel));
    const body = q(B, '.pmc-body') as HTMLElement | null;
    const frameB = r(q(B, '.pmc-gframe'));
    // Long Persian labels or 200% text: the open face no longer fits, so the card flows instead.
    const overflow = !!body && (body.scrollHeight > body.clientHeight + 2 || frameB.h < 120);
    setStatic(overflow);
    if (overflow) return;
    const { stats } = params.current;
    const statsA = qa(A, '.pmc-gs').map(r);
    const statsB = qa(B, '.pmc-gs').map(r);
    let bi = 0;
    const pairs: [Box, Box][] = statsA.map((sa, i) => {
      if (stats[i]?.restOnly) {
        const prev = statsB[Math.max(bi - 1, 0)] ?? sa;
        const prevA = statsA[Math.max(i - 1, 0)] ?? sa;
        return [sa, { x: prev.x + (sa.x - prevA.x), y: prev.y, w: sa.w, h: sa.h }];
      }
      return [sa, statsB[bi++] ?? sa];
    });
    geo.current = {
      // At rest the frame overhangs by 1px so no card colour shows at its rounded edge.
      frame: [{ x: -1, y: -1, w: cr.width + 2, h: cr.height + 2 }, frameB],
      title: [r(q(A, '.pmc-t')), r(q(B, '.pmc-t'))],
      kicker: [r(q(A, '.pmc-a')), r(q(B, '.pmc-a'))],
      btn: [r(q(A, '.pmc-gbtn')), r(q(B, '.pmc-gbtn'))],
      stats: pairs,
      dividers: qa(A, '.pmc-gdiv').map(r),
      syn: r(q(B, '.pmc-syn')),
    };
    draw();
  }, [draw]);

  const kick = useCallback(() => {
    const st = anim.current;
    if (st.raf) return;
    st.last = 0;
    const step = (now: number) => {
      const dt = st.last ? Math.min((now - st.last) / 1000, 1 / 30) : 1 / 60;
      st.last = now;
      const tg = target.current;
      if (st.reduced) {
        st.m = tg.m;
        st.mv = 0;
        st.s = tg.s;
        st.sv = 0;
      } else {
        [st.m, st.mv] = springStep(st.m, st.mv, tg.m, OMEGA, dt);
        [st.s, st.sv] = springStep(st.s, st.sv, tg.s, 7.5, dt);
      }
      const settled =
        Math.abs(st.m - tg.m) < 5e-4 && Math.abs(st.mv) < 5e-3 && Math.abs(st.s - tg.s) < 5e-4 && Math.abs(st.sv) < 5e-3;
      if (settled) {
        st.m = tg.m;
        st.mv = 0;
        st.s = tg.s;
        st.sv = 0;
      }
      draw();
      // The frame loop stops as soon as the card is at rest.
      st.raf = settled ? 0 : requestAnimationFrame(step);
    };
    st.raf = requestAnimationFrame(step);
  }, [draw]);

  useEffect(() => {
    target.current.m = isOpen ? 1 : 0;
    kick();
  }, [isOpen, kick]);
  useEffect(() => {
    target.current.s = index;
    kick();
  }, [index, kick]);

  useLayoutEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => {
      anim.current.reduced = mq.matches;
    };
    onMq();
    mq.addEventListener?.('change', onMq);
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    if (ro && card.current) {
      ro.observe(card.current);
      for (const gh of [ghostA.current, ghostB.current]) {
        gh?.querySelectorAll('.pmc-t,.pmc-a,.pmc-gbtn,.pmc-gs,.pmc-syn,.pmc-gframe,.pmc-body').forEach((el) => ro.observe(el));
      }
    }
    let alive = true;
    const onFonts = () => {
      if (alive) measure();
    };
    document.fonts?.ready.then(onFonts);
    document.fonts?.addEventListener?.('loadingdone', onFonts);
    const st = anim.current;
    return () => {
      alive = false;
      ro?.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', onFonts);
      mq.removeEventListener?.('change', onMq);
      if (st.raf) cancelAnimationFrame(st.raf);
      st.raf = 0;
    };
  }, [measure, locale, isStatic]);

  // A tap outside closes a tapped-open card.
  useEffect(() => {
    if (!tapped) return;
    const onDown = (e: PointerEvent) => {
      if (card.current && !card.current.contains(e.target as Node)) setTapped(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [tapped]);

  const go = (d: number) => setIndex((i) => i + d);
  const goTo = (j: number) => setIndex((i) => stepTo(i, j, n));
  const L = live.current;
  const ctlTab = isOpen ? 0 : -1;
  const statBlock = (s: Stat) => (
    <>
      <span className="pmc-sv">{s.value}</span>
      <span className="pmc-sl">{s.label}</span>
    </>
  );
  const counter = `${(current + 1).toLocaleString(rtl ? 'fa-IR' : 'en-US')} ${pick(copyFor.of, locale)} ${n.toLocaleString(rtl ? 'fa-IR' : 'en-US')}`;
  const sceneAlt = scenes[current] ? pick(scenes[current].alt, locale) : '';

  const aiNote = (sc: Featured['scenes'][number]): ReactNode =>
    /AI-generated/i.test(sc.alt.en) ? <span className="pmc-ai" data-testid="morph-ai">{pick(copyFor.ai, locale)}</span> : null;
  const media = (j: number, sc: Featured['scenes'][number]): ReactNode =>
    failed.has(j) ? (
      <span className="pmc-failed">{pick(copyFor.failed, locale)}</span>
    ) : seen.has(j) ? (
      <img
        src={sc.src}
        {...responsive(sc.src, SIZES.full)}
        alt={j === current ? pick(sc.alt, locale) : ''}
        width={sc.w}
        height={sc.h}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFailed((f) => new Set(f).add(j))}
      />
    ) : null;

  if (isStatic || scenes.length === 0) {
    // Flowing card: zero pictures, long labels or large text. Same facts, same single link.
    const sc = scenes[current];
    return (
      <article className="pmc-static" data-testid="morph-card" data-static="true" aria-labelledby={`pmc-${p.slug}`}>
        {sc ? (
          <div className={`pmc-static-media pmc-fit-${sc.fit}`}>
            {media(current, sc)}
            {aiNote(sc)}
            {n > 1 && (
              <div className="pmc-static-ctl">
                <button type="button" className="pmc-arrow" onClick={() => go(-1)} aria-label={pick(copyFor.prev, locale)}><I name="arrow" className="pmc-prev" /></button>
                <span className="sx-mono" aria-live="polite">{counter}</span>
                <button type="button" className="pmc-arrow" onClick={() => go(1)} aria-label={pick(copyFor.next, locale)}><I name="arrow" className="sx-flip" /></button>
              </div>
            )}
          </div>
        ) : (
          <div className="pmc-static-media pmc-type-only" aria-hidden="true"><span>{title}</span></div>
        )}
        <div className="pmc-static-body">
          <span className="pmc-a">{kicker}</span>
          <h3 id={`pmc-${p.slug}`} className="pmc-t">{title}</h3>
          <p className="pmc-syn">{synopsis}</p>
          <dl className="pmc-static-stats">
            {shown.map((s) => (
              <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>
            ))}
          </dl>
          <a className="sx-btn sx-btn--solid" href={href}>{openLabel}<span className="sx-visually-hidden">: {title}</span> <I name="arrow" className="sx-flip" /></a>
        </div>
      </article>
    );
  }

  return (
    <article
      ref={card}
      className="pmc"
      data-testid="morph-card"
      data-open={isOpen ? 'true' : 'false'}
      aria-labelledby={`pmc-${p.slug}`}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setHovered(false);
      }}
      onFocus={(e) => {
        if (holdFocusClosed.current) return;
        let visible = true;
        try {
          visible = (e.target as Element).matches(':focus-visible');
        } catch {
          /* older engines: treat as keyboard */
        }
        if (visible) setFocusOpen(true);
      }}
      onBlur={(e) => {
        if (!card.current?.contains(e.relatedTarget as Node)) {
          setFocusOpen(false);
          holdFocusClosed.current = false;
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && isOpen) {
          e.stopPropagation();
          holdFocusClosed.current = true;
          setFocusOpen(false);
          setTapped(false);
          setHovered(false);
          linkRef.current?.focus();
          return;
        }
        if (!isOpen) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          go(rtl ? -1 : 1);
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          go(rtl ? 1 : -1);
        }
      }}
    >
      {/* The two faces, laid out for real but never shown or read: measured for the morph. */}
      <div ref={ghostA} className="pmc-ghost pmc-ghost-a" aria-hidden="true" inert>
        <div className="pmc-head">
          <div className="pmc-headtxt">
            <span className="pmc-t" style={{ fontSize: T_REST }}>{title}</span>
            <span className="pmc-a">{kicker}</span>
          </div>
          <span className="pmc-gbtn">{openLabel}<I name="arrow" className="sx-flip" /></span>
        </div>
        <div className="pmc-gstats">
          {stats.map((s, i) => (
            <div key={s.label} className="pmc-gcell">
              {i > 0 && <span className="pmc-gdiv" />}
              <span className="pmc-gs">{statBlock(s)}</span>
            </div>
          ))}
        </div>
      </div>
      <div ref={ghostB} className="pmc-ghost pmc-ghost-b" aria-hidden="true" inert>
        <div className="pmc-gframe" />
        <div className="pmc-body">
          <span className="pmc-t" style={{ fontSize: T_OPEN }}>{title}</span>
          <span className="pmc-a">{kicker}</span>
          <p className="pmc-syn">{synopsis}</p>
          <div className="pmc-foot">
            <div className="pmc-gstats">
              {shown.map((s) => (
                <span key={s.label} className="pmc-gs">{statBlock(s)}</span>
              ))}
            </div>
            <span className="pmc-gbtn">{openLabel}<I name="arrow" className="sx-flip" /></span>
          </div>
        </div>
      </div>

      {/* Live layers. Source order is the tab order: link, details toggle, then the carousel. */}
      <h3
        id={`pmc-${p.slug}`}
        className="pmc-live pmc-ink pmc-title"
        ref={(el) => {
          L.title = el;
        }}
      >
        <span className="pmc-inkl"><span className="pmc-t">{title}</span></span>
        <span className="pmc-inkd" aria-hidden="true"><span className="pmc-t">{title}</span></span>
      </h3>
      <div
        className="pmc-live pmc-ink"
        ref={(el) => {
          L.kicker = el;
        }}
      >
        <span className="pmc-inkl"><span className="pmc-a">{kicker}</span></span>
        <span className="pmc-inkd" aria-hidden="true"><span className="pmc-a">{kicker}</span></span>
      </div>
      <p
        className="pmc-live pmc-syn"
        ref={(el) => {
          L.syn = el;
        }}
      >
        {synopsis}
      </p>
      {stats.map((s, i) => (
        <div
          key={s.label}
          className="pmc-live pmc-ink pmc-stat"
          ref={(el) => {
            L.stats[i] = el;
          }}
        >
          <span className="pmc-inkl">{statBlock(s)}</span>
          <span className="pmc-inkd" aria-hidden="true">{statBlock(s)}</span>
        </div>
      ))}
      {stats.slice(1).map((s, i) => (
        <span
          key={s.label}
          className="pmc-live pmc-div"
          aria-hidden="true"
          ref={(el) => {
            L.dividers[i] = el;
          }}
        />
      ))}
      <a
        className="pmc-live pmc-btn"
        href={href}
        ref={(el) => {
          L.btn = el;
          linkRef.current = el;
        }}
      >
        <span className="pmc-glass" ref={(el) => { L.glass = el; }} />
        <span className="pmc-solid" ref={(el) => { L.solid = el; }} />
        <span className="pmc-bl pmc-bl-l" ref={(el) => { L.labelL = el; }}>{openLabel}<span className="sx-visually-hidden">: {title}</span><I name="arrow" className="sx-flip" /></span>
        <span className="pmc-bl pmc-bl-d" aria-hidden="true" ref={(el) => { L.labelD = el; }}>{openLabel}<I name="arrow" className="sx-flip" /></span>
      </a>
      <button
        type="button"
        className="pmc-toggle"
        aria-expanded={isOpen}
        aria-label={pick(isOpen ? copyFor.hide : copyFor.details, locale)}
        onClick={() => {
          if (isOpen) {
            setTapped(false);
            setHovered(false);
            setFocusOpen(false);
            holdFocusClosed.current = true;
          } else {
            holdFocusClosed.current = false;
            setTapped(true);
          }
        }}
      >
        <I name="plus" />
      </button>
      <div
        className="pmc-frame"
        ref={(el) => {
          L.frame = el;
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
        }}
        onPointerUp={(e) => {
          const s0 = swipe.current;
          swipe.current = null;
          if (!s0 || !isOpen || n < 2) return;
          const dx = e.clientX - s0.x;
          if (isHorizontalSwipe(dx, e.clientY - s0.y)) go((dx < 0 ? 1 : -1) * (rtl ? -1 : 1));
        }}
      >
        {scenes.map((sc, j) => (
          <div
            key={sc.src}
            className={`pmc-slide pmc-fit-${sc.fit}`}
            ref={(el) => {
              L.slides[j] = el;
            }}
            aria-hidden={j === current ? undefined : true}
          >
            {media(j, sc)}
            {aiNote(sc)}
          </div>
        ))}
        <div
          className="pmc-scrim"
          ref={(el) => {
            L.scrim = el;
          }}
        />
        {n > 1 && (
          <div
            className="pmc-ctl"
            ref={(el) => {
              L.ctl = el;
            }}
          >
            <button type="button" className="pmc-arrow pmc-arrow--prev" tabIndex={ctlTab} aria-label={pick(copyFor.prev, locale)} onClick={() => go(-1)}>
              <I name="arrow" className="pmc-prev" />
            </button>
            <button type="button" className="pmc-arrow pmc-arrow--next" tabIndex={ctlTab} aria-label={pick(copyFor.next, locale)} onClick={() => go(1)}>
              <I name="arrow" className="sx-flip" />
            </button>
            <div className="pmc-dots">
              {scenes.map((sc, j) => (
                <button
                  key={sc.src}
                  type="button"
                  className="pmc-dot"
                  tabIndex={ctlTab}
                  aria-label={`${pick(copyFor.show, locale)} ${(j + 1).toLocaleString(rtl ? 'fa-IR' : 'en-US')} ${pick(copyFor.of, locale)} ${n.toLocaleString(rtl ? 'fa-IR' : 'en-US')}: ${pick(sc.alt, locale)}`}
                  aria-current={j === current ? 'true' : undefined}
                  onClick={() => goTo(j)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="sx-visually-hidden" aria-live="polite">{isOpen && n > 1 ? `${counter}: ${sceneAlt}` : ''}</p>

    </article>
  );
}
