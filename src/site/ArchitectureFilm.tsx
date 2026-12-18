import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '../lib/i18n';
import type { L } from './content';
import { pick } from './content';

/**
 * Background film for the architecture section: a flythrough of a stone-and-glass house above the sea
 * (illustrative footage supplied by the owner, not one of his projects). It never plays: the scroll
 * position is its playhead. The section's own content scrolls over the held picture.
 *
 * Technique, after the owner's reference: seeks are rounded to the middle of a frame, only one seek is
 * in flight at a time, the playhead follows the scroll with a light ease, and the film stops a few frames
 * short of its end (seeking onto the last frame fires `ended`). Reduced motion and Save-Data get the held
 * last frame as a still. The file is fetched only when the section comes near the screen.
 */
const FPS = 24;
const FRAMES = 586;
const HALT = (FRAMES - 4 + 0.5) / FPS;
const FILM = '/videos/arch-film';

const copy = {
  label: { en: 'Architecture', fa: 'معماری' },
  line: {
    en: 'A building is read by moving through it: approach, threshold, room, view.',
    fa: 'ساختمان را با حرکت در آن می‌خوانیم: رسیدن، آستانه، فضا، منظره.',
  },
  note: {
    en: 'Background film: an illustrative flythrough, not one of my projects.',
    fa: 'فیلم پس‌زمینه: یک گذر نمایشی است، نه یکی از پروژه‌های من.',
  },
} satisfies Record<string, L>;

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

function useCalm() {
  // Starts as the built HTML has it (moving), then follows this reader's settings before the first paint after
  // hydration, so the prerendered page and the first render match.
  const [calm, setCalm] = useState(false);
  useLayoutEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    setCalm(saveData || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setCalm(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return calm;
}

export function ArchitectureFilm({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const calm = useCalm();
  const root = useRef<HTMLDivElement>(null);
  const run = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);

  // Fetch the film only when the section approaches the screen.
  useEffect(() => {
    if (calm) return;
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        setNear(true);
        io.disconnect();
      }
    }, { rootMargin: '100% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [calm]);

  useEffect(() => {
    if (calm || !near) return;
    const el = root.current;
    const head = run.current;
    const v = film.current;
    if (!el || !head || !v) return;
    // A muted inline video may be started without a touch; starting and pausing it wakes the decoder
    // on phones that ignore preload, so the first seek shows a frame.
    v.load();
    let woken = false;
    const wake = () => {
      if (woken) return;
      v.muted = true;
      v.defaultMuted = true;
      v.setAttribute('muted', '');
      v.play()?.then(() => { woken = true; v.pause(); }).catch(() => {});
    };
    wake();
    window.addEventListener('pointerup', wake, { passive: true });
    window.addEventListener('touchend', wake, { passive: true });

    let raf = 0;
    let visible = false;
    let actual = -1;
    let last = 0;
    const tick = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = last ? Math.min(64, now - last) : 16.7;
      last = now;
      const r = head.getBoundingClientRect();
      // The film runs for as long as its stage is pinned; the work then slides over the held last frame.
      const range = Math.max(1, head.offsetHeight - window.innerHeight);
      const goal = clamp(-r.top / range);
      if (actual < 0) actual = goal;
      actual += (goal - actual) * (1 - Math.pow(1 - 0.14, dt / 16.7));
      if (Math.abs(goal - actual) < 0.0004) actual = goal;
      const t = Math.min(HALT, (Math.floor(actual * HALT * FPS) + 0.5) / FPS);
      if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - t) > 0.03) v.currentTime = t;
      el.style.setProperty('--film-p', actual.toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting;
      if (visible && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointerup', wake);
      window.removeEventListener('touchend', wake);
    };
  }, [calm, near]);

  return (
    <div ref={root} className="sx-film" data-calm={calm ? 'true' : 'false'} data-testid="arch-film">
      <div ref={run} className="sx-film-run">
      <div className="sx-film-stage" aria-hidden="true">
        {calm ? (
          <img className="sx-film-media" src={`${FILM}-last.webp`} alt="" width={1600} height={900} loading="lazy" decoding="async" />
        ) : (
          <video
            ref={film}
            className="sx-film-media"
            muted
            playsInline
            preload={near ? 'auto' : 'none'}
            poster={`${FILM}-first.webp`}
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
          >
            {near && <source src={`${FILM}.webm`} type="video/webm" />}
            {near && <source src={`${FILM}.mp4`} type="video/mp4" />}
          </video>
        )}
        <span className="sx-film-scrim" />
      </div>
      <div className="sx-film-lead">
        <div className="sx-wrap sx-film-copy">
          <p className="sx-film-label sx-fa-ok">{pick(copy.label, locale)}</p>
          <p className="sx-film-line">{pick(copy.line, locale)}</p>
          <p className="sx-film-note">{pick(copy.note, locale)}</p>
        </div>
      </div>
      </div>
      <div className="sx-film-panel">{children}</div>
    </div>
  );
}
