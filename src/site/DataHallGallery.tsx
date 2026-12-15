import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '../lib/i18n';
import { pick } from './content';
import { hallCopy, hallFallback, hallSelection, hallSrc, hallSrcSet, hallViews, position, HALL_FULL, type HallView } from './dataHall';
import { I } from './icons';
import { isHorizontalSwipe } from './morph';

type Id = HallView['id'];

function Picture({ v, sizes, widths, className, eager }: { v: HallView; sizes: string; widths?: readonly number[]; className?: string; eager?: boolean }) {
  const { locale } = useI18n();
  return (
    <picture className={className}>
      <source type="image/webp" srcSet={hallSrcSet(v.id, widths)} sizes={sizes} />
      <img
        src={hallFallback(v.id)}
        alt={pick(v.alt, locale)}
        width={v.w}
        height={v.h}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
      />
    </picture>
  );
}

/** Full-size viewer: the complete original framing, captions outside the picture, native focus trap. */
function HallViewer({ index, onIndex, onClose }: { index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const { locale } = useI18n();
  const d = useRef<HTMLDialogElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const n = hallViews.length;
  const v = hallViews[index]!;
  const rtl = locale === 'fa';
  useEffect(() => {
    const el = d.current;
    if (el && !el.open) el.showModal();
    closeBtn.current?.focus();
    document.documentElement.classList.add('lenis-stopped');
    return () => document.documentElement.classList.remove('lenis-stopped');
  }, []);
  const go = (k: number) => onIndex((index + k + n) % n);
  return (
    <dialog
      ref={d}
      className="sx-lightbox sx-hall-viewer"
      aria-label={`${pick(hallCopy.heading, locale)}, ${pick(hallCopy.label, locale)}`}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
        if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
      }}
    >
      <div className="sx-lightbox-in">
        <div className="sx-lightbox-bar">
          <span className="sx-mono sx-fa-ok">{pick(hallCopy.label, locale)}</span>
          <div className="sx-hall-viewer-tools">
            <button type="button" className="sx-icon-btn" onClick={() => go(-1)} aria-label={pick(hallCopy.prev, locale)}><I name="arrow" className="pmc-prev" /></button>
            <span className="sx-mono" aria-live="polite">{position(index, n, locale)}</span>
            <button type="button" className="sx-icon-btn" onClick={() => go(1)} aria-label={pick(hallCopy.next, locale)}><I name="arrow" className="sx-flip" /></button>
            <button ref={closeBtn} type="button" className="sx-icon-btn" onClick={() => d.current?.close()} aria-label={pick(hallCopy.close, locale)}><I name="close" /></button>
          </div>
        </div>
        <figure>
          <picture key={v.id} className="sx-hall-fade">
            <source type="image/webp" srcSet={hallSrcSet(v.id, [1440, 1920, HALL_FULL])} sizes="100vw" />
            <img src={hallFallback(v.id)} alt={pick(v.alt, locale)} width={v.w} height={v.h} decoding="async" />
          </picture>
        </figure>
        <p className="sx-hall-viewer-cap"><span className="sx-mono">{position(index, n, locale)}</span> {pick(v.caption, locale)}</p>
      </div>
    </dialog>
  );
}

/**
 * The data-hall sequence: active 4:3 view across eight columns, heading, text and indexed thumbnails
 * across four. One instance only, in the Data center design area of #/work.
 */
export function DataHallGallery({ headingId = 'sx-hall-title' }: { headingId?: string }) {
  const { locale } = useI18n();
  const rtl = locale === 'fa';
  const n = hallViews.length;
  const [id, setIdState] = useState<Id>(() => hallSelection.get());
  const [prev, setPrev] = useState<Id | null>(null);
  const [announce, setAnnounce] = useState('');
  const [viewer, setViewer] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const index = Math.max(0, hallViews.findIndex((v) => v.id === id));
  const v = hallViews[index]!;

  const select = (i: number, user = true) => {
    const next = hallViews[(i + n) % n]!;
    if (next.id === id) return;
    setPrev(id);
    setIdState(next.id);
    hallSelection.set(next.id);
    if (user) setAnnounce(`${position((i + n) % n, n, locale)}: ${pick(next.caption, locale)}`);
  };
  const go = (k: number) => select(index + k);

  return (
    <section className="sx-hall" aria-labelledby={headingId} data-testid="data-hall">
      <div
        className="sx-hall-stage"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(rtl ? -1 : 1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(rtl ? 1 : -1); }
        }}
      >
        <figure className="sx-hall-figure">
          <button
            ref={opener}
            type="button"
            className="sx-hall-open"
            onClick={() => {
              // a swipe is not a click
              if (swiped.current) {
                swiped.current = false;
                return;
              }
              setViewer(true);
            }}
            onPointerDown={(e) => {
              swiped.current = false;
              if (e.pointerType !== 'mouse') swipe.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerCancel={() => {
              swipe.current = null;
            }}
            onPointerUp={(e) => {
              const s = swipe.current;
              swipe.current = null;
              if (!s) return;
              const dx = e.clientX - s.x;
              if (isHorizontalSwipe(dx, e.clientY - s.y)) {
                swiped.current = true;
                go((dx < 0 ? 1 : -1) * (rtl ? -1 : 1));
              }
            }}
            aria-label={`${pick(hallCopy.open, locale)}: ${pick(v.caption, locale)}`}
          >
            {prev && prev !== id && (
              <Picture v={hallViews.find((x) => x.id === prev)!} sizes="(max-width: 900px) 100vw, 66vw" className="sx-hall-under" />
            )}
            <span key={id} className="sx-hall-active" onAnimationEnd={() => setPrev(null)}>
              <Picture v={v} sizes="(max-width: 900px) 100vw, 66vw" />
            </span>
            <span className="sx-hall-expand" aria-hidden="true"><I name="expand" /></span>
          </button>
          <figcaption className="sx-hall-cap">
            <span className="sx-mono">{position(index, n, locale)}</span>
            <span>{pick(v.caption, locale)}</span>
          </figcaption>
        </figure>
        <div className="sx-hall-nav">
          <button type="button" className="sx-icon-btn" onClick={() => go(-1)} aria-label={pick(hallCopy.prev, locale)}><I name="arrow" className="pmc-prev" /></button>
          <button type="button" className="sx-icon-btn" onClick={() => go(1)} aria-label={pick(hallCopy.next, locale)}><I name="arrow" className="sx-flip" /></button>
        </div>
      </div>
      <div className="sx-hall-aside">
        <span className="sx-hall-label sx-fa-ok">{pick(hallCopy.label, locale)}</span>
        <h3 id={headingId} tabIndex={-1}>{pick(hallCopy.heading, locale)}</h3>
        <p>{pick(hallCopy.intro, locale)}</p>
        <p className="sx-hall-note">{pick(hallCopy.note, locale)}</p>
        <ol className="sx-hall-thumbs" aria-label={pick(hallCopy.views, locale)}>
          {hallViews.map((t, i) => (
            <li key={t.id}>
              <button type="button" aria-current={t.id === id ? 'true' : undefined} onClick={() => select(i)}>
                <picture>
                  <source type="image/webp" srcSet={`${hallSrc(t.id, 480)} 480w`} sizes="160px" />
                  <img src={hallFallback(t.id)} alt="" width={480} height={360} loading="lazy" decoding="async" style={{ objectPosition: t.focal }} />
                </picture>
                <span className="sx-hall-thumb-text">
                  <span className="sx-mono">{position(i, n, locale)}</span>
                  <span>{pick(t.caption, locale)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <p className="sx-visually-hidden" aria-live="polite">{announce}</p>
      {viewer && (
        <HallViewer
          index={index}
          onIndex={(i) => select(i)}
          onClose={() => {
            setViewer(false);
            opener.current?.focus();
          }}
        />
      )}
    </section>
  );
}

/** Home: the entrance view beside the data-center entry, linking to the full sequence on #/work. */
export function DataHallTeaser({ href, children }: { href: string; children?: ReactNode }) {
  const { locale } = useI18n();
  const v = hallViews[0]!;
  return (
    <div className="sx-hall-teaser" data-testid="home-dc">
      <figure className="sx-hall-teaser-media">
        <Picture v={v} sizes="(max-width: 900px) 100vw, 58vw" widths={[480, 960, 1440]} />
        <figcaption className="sx-hall-cap">
          <span>{pick(v.caption, locale)}</span>
          <span className="sx-hall-label sx-fa-ok">{pick(hallCopy.label, locale)}</span>
        </figcaption>
      </figure>
      <div className="sx-hall-teaser-text">
        {children}
        <a className="sx-btn" href={href}>{pick(hallCopy.viewAll, locale)} <I name="arrow" className="sx-flip" /></a>
      </div>
    </div>
  );
}
