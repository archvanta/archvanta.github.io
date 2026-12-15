import { useLayoutEffect, useState } from 'react';
import { useI18n } from '../../lib/i18n';
import { brandHref } from '../../lib/unifiedRouter';
import { person, pick, type L } from '../content';
import { home } from '../poster/copy';
import { Halftone } from '../poster/Halftone';
import '../poster/poster.css';

const HERO_CROP: [number, number, number, number] = [0, 0, 1, 1];
const STATEMENT_CROP: [number, number, number, number] = [0.12, 0, 0.78, 0.5];

function Arr() {
  return <i className="pz-arr" aria-hidden="true" />;
}

function Meta({ cls, text }: { cls: string; text: L }) {
  const { locale } = useI18n();
  return <p className={`pz-meta ${cls}`}>{pick(text, locale)}</p>;
}

const RULER_TICKS = Array.from({ length: 35 }, (_, i) => ({ x: 12 + i * 9.8, h: i % 5 === 0 ? 20 : 11 }));
const RACK_X = [14, 28, 42, 56, 70, 84];
const RACK_X2 = [112, 126, 140, 154, 168];

function DeskObjects() {
  return (
    <>
      <svg className="pz-obj pz-obj-ruler" viewBox="0 0 360 54" aria-hidden="true" focusable="false">
        <rect x="2" y="2" width="356" height="50" className="pz-o-fill" />
        <g className="pz-o-line">
          {RULER_TICKS.map((t) => (
            <line key={t.x} x1={t.x.toFixed(1)} y1="2" x2={t.x.toFixed(1)} y2={2 + t.h} />
          ))}
        </g>
        <text x="14" y="46" className="pz-o-txt">1 : 100</text>
      </svg>
      <svg className="pz-obj pz-obj-north" viewBox="0 0 90 90" aria-hidden="true" focusable="false">
        <circle cx="45" cy="50" r="30" className="pz-o-line" />
        <path d="M45 14 L58 62 L45 52 L32 62 Z" className="pz-o-ink" />
        <line x1="45" y1="50" x2="45" y2="80" className="pz-o-line" />
        <text x="45" y="11" textAnchor="middle" className="pz-o-txt pz-o-big">N</text>
      </svg>
      <svg className="pz-obj pz-obj-dim" viewBox="0 0 330 60" aria-hidden="true" focusable="false">
        <g className="pz-o-line">
          <line x1="2" y1="34" x2="328" y2="34" />
          {[2, 112, 222, 328].map((x) => <line key={x} x1={x} y1="22" x2={x} y2="48" />)}
          {[-4, 106, 216, 322].map((x) => <line key={x} x1={x} y1="40" x2={x + 12} y2="28" />)}
        </g>
        <text x="57" y="22" textAnchor="middle" className="pz-o-txt">4 200</text>
        <text x="167" y="22" textAnchor="middle" className="pz-o-txt">7 800</text>
        <text x="275" y="22" textAnchor="middle" className="pz-o-txt">3 600</text>
      </svg>
      <svg className="pz-obj pz-obj-cut" viewBox="0 0 180 120" aria-hidden="true" focusable="false">
        <line x1="0" y1="60" x2="46" y2="60" className="pz-o-line pz-o-dash" />
        <line x1="134" y1="60" x2="180" y2="60" className="pz-o-line pz-o-dash" />
        <circle cx="90" cy="60" r="34" className="pz-o-line" />
        <path d="M90 26 A34 34 0 0 1 90 94 Z" className="pz-o-ink" />
        <path d="M90 26 L100 16 M90 26 L100 36" className="pz-o-line" />
        <text x="38" y="30" className="pz-o-txt pz-o-big">A</text>
        <text x="142" y="30" className="pz-o-txt pz-o-big">A</text>
      </svg>
      <svg className="pz-obj pz-obj-rack" viewBox="0 0 200 120" aria-hidden="true" focusable="false">
        <g className="pz-o-line">
          <rect x="4" y="6" width="192" height="108" className="pz-o-dash" />
          {[16, 66].flatMap((y) => RACK_X.map((x) => <rect key={`a${x}${y}`} x={x} y={y} width="10" height="38" />))}
          {[16, 66].flatMap((y) => RACK_X2.map((x) => <rect key={`b${x}${y}`} x={x} y={y} width="10" height="38" />))}
        </g>
      </svg>
    </>
  );
}

function Hero() {
  const { locale } = useI18n();
  const h = home.hero;
  // 'anim' hides the entrance elements before first paint; 'ready' lets them play once.
  const [phase, setPhase] = useState<'anim' | 'ready'>(() =>
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'ready' : 'anim',
  );
  useLayoutEffect(() => {
    if (phase === 'ready') return;
    let raf = 0;
    const go = () => {
      raf = requestAnimationFrame(() => setPhase('ready'));
    };
    const fonts = document.fonts?.ready;
    if (fonts) void Promise.race([fonts, new Promise((r) => setTimeout(r, 1200))]).then(go);
    else go();
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  return (
    <section className={`pz-hero is-${phase}`} id="top" aria-labelledby="pz-h1">
      <svg className="pz-swing pz-swing-d" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <path className="pz-swing-fill" d="M560 900 L560 150 A750 750 0 0 1 1310 900 Z" />
        <path className="pz-swing-arc" d="M560 112 A788 788 0 0 1 1348 900" />
        <line className="pz-swing-leaf" x1="560" y1="900" x2="560" y2="150" />
        <circle className="pz-swing-pin" cx="560" cy="150" r="7" />
      </svg>
      <svg className="pz-swing pz-swing-m" viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <path className="pz-swing-fill" d="M120 844 L120 250 A500 500 0 0 1 620 844 Z" />
        <path className="pz-swing-arc" d="M120 222 A528 528 0 0 1 648 844" />
        <line className="pz-swing-leaf" x1="120" y1="844" x2="120" y2="250" />
        <circle className="pz-swing-pin" cx="120" cy="250" r="6" />
      </svg>

      <h1 className="pz-stack pz-stack-a pz-display" id="pz-h1">
        <span className="pz-sr">{pick(h.sr, locale)}</span>
        <span aria-hidden="true" className="pz-words">
          {h.stackA.map((w, i) => (
            <span key={i} className={`pz-w ${i === 1 ? 'c-paper' : 'c-ink'}`}><span className="pz-in">{pick(w, locale)}</span></span>
          ))}
        </span>
      </h1>
      <p className="pz-stack pz-stack-b pz-display" aria-hidden="true">
        {h.stackB.map((w, i) => (
          <span key={i} className={`pz-w ${i === 1 ? 'c-out' : 'c-ink'}`}><span className="pz-in">{pick(w, locale)}</span></span>
        ))}
      </p>

      <div className="pz-figure">
        <Halftone crop={HERO_CROP} cell={6} animate label={pick(h.portrait, locale)} />
      </div>

      <DeskObjects />

      {h.stickers.map((s, i) => (
        <span key={i} className={`pz-sticker pz-st-${i + 1}`}>{pick(s, locale)}</span>
      ))}

      <p className="pz-hand">
        <span className="pz-hand-t">{pick(h.hand, locale)}</span>
        <svg className="pz-hand-u" viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path pathLength="1" d="M4 15 C 60 5, 120 19, 180 10 S 270 8, 296 12" />
        </svg>
      </p>

      <div className="pz-intro">
        <p className="pz-role">{pick(h.role, locale)}</p>
        <div className="pz-cta">
          <a className="pz-btn" href={brandHref('/work')}>{pick(h.seeWork, locale)} <Arr /></a>
          <a className="pz-btn" href={`mailto:${person.email}`}>{pick(h.write, locale)} <Arr /></a>
        </div>
      </div>

      <Meta cls="pz-m-br" text={h.scroll} />
    </section>
  );
}

function Statement() {
  const { locale } = useI18n();
  const s = home.statement;
  return (
    <section className="pz-statement" id="statement" aria-labelledby="pz-h2s">
      <Meta cls="pz-m-tl" text={s.metaTl} />
      <Meta cls="pz-m-tr" text={s.metaTr} />
      <Meta cls="pz-m-bl" text={s.metaBl} />
      <Meta cls="pz-m-br" text={s.metaBr} />

      <h2 id="pz-h2s" className="pz-big-or">
        {s.big.map((w, i) => <span key={i} className="pz-l">{pick(w, locale)}</span>)}
      </h2>

      <Halftone crop={STATEMENT_CROP} cell={7} className="pz-figure2" label={pick(s.portrait, locale)} />

      <div className="pz-st-left">
        <p>
          {pick(s.before, locale)}<mark>{pick(s.mark, locale)}</mark>{pick(s.after, locale)}
        </p>
      </div>
      <div className="pz-st-right">
        {s.lines.map((x, i) => <p key={i} className={`pz-ul${i === 3 ? ' strong' : ''}`}>{pick(x, locale)}</p>)}
      </div>
      <p className="pz-sticker pz-s3">{pick(s.sticker, locale)}</p>
    </section>
  );
}

const LINEWORK = [
  <g key="p"><path d="M10 10H150V90H10zM10 50H70M90 50H150M90 10V50" /><path d="M70 50a20 20 0 0 1 20-20" strokeDasharray="2 2" /><path d="M70 50V30" /><path d="M10 96H150M10 93v6M150 93v6" /></g>,
  <g key="r"><path d="M6 14h148v18H6zM6 68h148v18H6z" /><path d="M26 14v18M46 14v18M66 14v18M86 14v18M106 14v18M126 14v18M26 68v18M46 68v18M66 68v18M86 68v18M106 68v18M126 68v18" /><path d="M6 50H154M6 47v6M154 47v6" /></g>,
  <g key="m"><path d="M30 6V94M80 6V94M130 6V94M6 30H154M6 70H154" strokeDasharray="6 3 1 3" /><circle cx="80" cy="30" r="7" fill="currentColor" stroke="none" /><rect x="62" y="52" width="36" height="36" strokeWidth="1.5" /></g>,
  <g key="s"><path d="M40 70L80 52L120 70L80 88zM40 70V38L80 20L120 38V70M80 52V88M80 20V52" /><path d="M6 94L40 70M154 94L120 70" strokeDasharray="3 3" /></g>,
];

function What() {
  const { locale } = useI18n();
  const w = home.what;
  return (
    <section className="pz-do" id="what" aria-labelledby="pz-h2d">
      <svg className="pz-ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="49" /></svg>
      <header className="pz-do-head">
        <h2 id="pz-h2d">{pick(w.title, locale)}</h2>
        <p className="pz-meta">{pick(w.meta, locale)}</p>
      </header>
      {w.rows.map((r, i) => (
        <article key={r.no} className="pz-row">
          <p className="pz-no">{r.no}</p>
          <h3 className="pz-word">{pick(r.word, locale)}</h3>
          <div className="pz-desc">
            <p className="pz-kind">{pick(r.kind, locale)}</p>
            <p>{pick(r.body, locale)}</p>
          </div>
          <svg className="pz-lw" viewBox="0 0 160 100" aria-hidden="true" focusable="false">
            <g fill="none" stroke="currentColor" strokeWidth="1.2">{LINEWORK[i]}</g>
          </svg>
        </article>
      ))}
    </section>
  );
}

function Closer() {
  const { locale } = useI18n();
  const c = home.contact;
  return (
    <section className="pz-contact" id="contact" aria-labelledby="pz-h2c">
      <div className="pz-dots" aria-hidden="true" />
      <Meta cls="pz-m-tl" text={c.metaTl} />
      <Meta cls="pz-m-tr" text={c.metaTr} />
      <h2 id="pz-h2c" className="pz-close">
        {c.big.map((w, i) => <span key={i} className="pz-l">{pick(w, locale)}</span>)}
      </h2>
      <div className="pz-close-out" aria-hidden="true">
        <span className="pz-l">{pick(c.big[1]!, locale)}</span>
        <span className="pz-l">{pick(c.big[1]!, locale)}</span>
      </div>
      <div className="pz-c-copy">
        <p>{pick(c.body, locale)}</p>
        <a className="pz-btn" href={`mailto:${person.email}`}>{pick(c.write, locale)} <Arr /></a>
        <p className="pz-handle">
          <span className="pz-k">{pick(c.handleLabel, locale)}</span>
          <span className="pz-v" dir="ltr">{c.handle}</span>
        </p>
      </div>
    </section>
  );
}

export default function Home() {
  const { locale } = useI18n();
  useLayoutEffect(() => {
    document.title = pick(home.title, locale);
  }, [locale]);
  return (
    <div className="pz-home">
      <Hero />
      <Statement />
      <What />
      <Closer />
    </div>
  );
}
