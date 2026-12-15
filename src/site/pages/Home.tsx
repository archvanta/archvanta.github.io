import { useEffect, useRef, useState } from 'react';
import { tr } from '../../content/portfolio';
import { useI18n } from '../../lib/i18n';
import { brandHref } from '../../lib/unifiedRouter';
import { copy, person, pick, practice, projects, sheets, ventures } from '../content';
import { Discipline, I } from '../icons';
import { featured } from '../featured';
import { ProjectMorphCard } from '../ProjectMorphCard';
import { DataHallTeaser } from '../DataHallGallery';
import { HALL_QUERY } from '../dataHall';
import { Arrow, ContactCta, SecHead, useScrollReveal } from '../shared';

/** The Last Shadow of Time, aerial view (real project render). */
const HERO = {
  // work-media/images/v43.webp with its white export margin trimmed (scripts/make-derivatives.py cover)
  src: '/images/home/cover-last-shadow-1476.webp',
  srcSet: '/images/home/cover-last-shadow-960.webp 960w, /images/home/cover-last-shadow-1476.webp 1476w',
  w: 1476,
  h: 708,
  slug: 'the-last-shadow-of-time',
};

/** Two or three translucent oblique forms behind the cover picture. Decorative only. */
function HeroGeometry() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let onScreen = true;
    const sync = () => {
      el.dataset.run = onScreen && document.visibilityState === 'visible' ? 'true' : 'false';
    };
    const io = 'IntersectionObserver' in window
      ? new IntersectionObserver(([e]) => {
          onScreen = !!e?.isIntersecting;
          sync();
        })
      : null;
    io?.observe(el);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  return (
    <div ref={ref} className="sx-geo" aria-hidden="true">
      <span className="sx-geo-shape sx-geo-shape--a"><span /></span>
      <span className="sx-geo-shape sx-geo-shape--b"><span /></span>
      <span className="sx-geo-shape sx-geo-shape--c"><span /></span>
    </div>
  );
}

function Ticker() {
  const { locale } = useI18n();
  const [paused, setPaused] = useState(false);
  const h = copy.hero;
  const items = copy.ticker[locale];
  return (
    <div className="sx-ticker" data-paused={paused ? 'true' : 'false'}>
      <div className="sx-ticker-track">
        <ul className="sx-ticker-set">
          {items.map((x) => <li key={x}>{x}</li>)}
        </ul>
        <ul className="sx-ticker-set sx-ticker-copy" aria-hidden="true">
          {items.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </div>
      <button type="button" className="sx-icon-btn sx-ticker-btn" aria-pressed={paused} onClick={() => setPaused((v) => !v)} aria-label={pick(paused ? h.play : h.pause, locale)} title={pick(paused ? h.play : h.pause, locale)}>
        <I name={paused ? 'play' : 'pause'} />
      </button>
    </div>
  );
}

/** Home cover: who, what, and the two ways into the work. One h1. */
function Hero() {
  const { locale } = useI18n();
  const h = copy.hero;
  const fmt = (n: number) => n.toLocaleString(locale === 'fa' ? 'fa-IR' : 'en-US');
  const counts = [
    projects().length ? `${fmt(projects().length)} ${locale === 'fa' ? 'پروژه' : 'projects'}` : '',
    sheets().length ? `${fmt(sheets().length)} ${locale === 'fa' ? 'شیت آنلاین' : 'sheets online'}` : '',
  ].filter(Boolean);
  return (
    <section className="sx-hero sx-cover" aria-labelledby="sx-hero-title">
      <div className="sx-cover-grid">
        <div className="sx-cover-text">
          <p className="sx-identity">{pick(h.identity, locale)}</p>
          <h1 id="sx-hero-title">
            <span className="sx-line"><span>{pick(h.l1, locale)}</span></span>
            <span className="sx-line">
              <span>
                {pick(h.l2a, locale)}
                <span className="sx-accent">{pick(h.l2b, locale)}</span>
              </span>
            </span>
          </h1>
          <p className="sx-cover-intro">{pick(h.body, locale)}</p>
          <div className="sx-hero-actions">
            <a className="sx-btn sx-btn--solid" href={brandHref('/work')}>{pick(h.ctaWork, locale)} <Arrow /></a>
            <a className="sx-btn" href={brandHref('/drawings')}>{pick(h.ctaDrawings, locale)}</a>
          </div>
          <p className="sx-cover-links">
            <a className="sx-link" href={brandHref('/about')}>{pick(h.ctaAbout, locale)}</a>
            <a
              className="sx-link"
              href="#sx-map-section"
              onClick={(e) => {
                e.preventDefault();
                const target = document.getElementById('sx-map-section');
                target?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
                target?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
              }}
            >
              {pick(h.ctaExplore, locale)}
            </a>
          </p>
        </div>
        <figure className="sx-cover-media">
          <HeroGeometry />
          <div className="sx-cover-frame">
            <img
              src={HERO.src}
              srcSet={HERO.srcSet}
              sizes="(max-width: 900px) 100vw, 50vw"
              width={HERO.w}
              height={HERO.h}
              alt={pick(h.capAlt, locale)}
              fetchPriority="high"
              decoding="async"
            />
          </div>
          <figcaption className="sx-cover-cap">
            <span className="sx-cover-cap-title">{pick(h.capTitle, locale)}</span>
            <span className="sx-cover-cap-note">{pick(h.capNote, locale)}</span>
            <span className="sx-cover-cap-row">
              {counts.length > 0 && <span className="sx-mono sx-fa-ok">{counts.join(locale === 'fa' ? '، ' : ', ')}</span>}
              <a className="sx-link" href={brandHref(`/work/${HERO.slug}`)}>{pick(h.capLink, locale)} <Arrow /></a>
            </span>
          </figcaption>
        </figure>
      </div>
      <Ticker />
    </section>
  );
}

function SelectedWork() {
  const { locale } = useI18n();
  const m = copy.home;
  const dcCount = projects().filter((p) => p.category === 'Data Center Design').length;
  return (
    <section className="sx-section sx-wrap sx-selected" aria-labelledby="sx-selected">
      <SecHead id="sx-selected" label={m.workLabel} title={m.workTitle} action={<a className="sx-link" href={brandHref('/work')}>{pick(m.workAll, locale)} <Arrow /></a>} />
      <p className="sx-sec-intro">{pick(m.workIntro, locale)}</p>
      <div className="sx-morph-grid">
        {featured().map((f) => <ProjectMorphCard key={f.slug} item={f} />)}
      </div>
      <article className="sx-dc-feature" aria-labelledby="sx-dc-feature">
        <DataHallTeaser href={brandHref('/work', HALL_QUERY)}>
          <p className="sx-kicker sx-fa-ok">{pick(m.dcKicker, locale)}</p>
          <h3 id="sx-dc-feature">{pick(m.dcTitle, locale)}</h3>
          <p>{pick(m.dcBody, locale)}</p>
          {dcCount > 0 && (
            <p className="sx-dc-meta">
              <I name="lock" />
              <span>
                {dcCount.toLocaleString(locale === 'fa' ? 'fa-IR' : 'en-US')} {pick(m.dcCount, locale)}. {pick(copy.work.dcPending, locale)}
              </span>
            </p>
          )}
          <a className="sx-link" href={brandHref('/work')}>{pick(m.dcLink, locale)} <Arrow /></a>
        </DataHallTeaser>
      </article>
    </section>
  );
}

const PREVIEW_SHEETS = ['v34', 'v38', 'tv-04', 'tv-05'];

function DrawingPreview() {
  const { locale } = useI18n();
  const m = copy.home;
  const all = sheets();
  const list = PREVIEW_SHEETS.map((id) => all.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => !!s);
  if (!list.length) return null;
  return (
    <section className="sx-section sx-wrap" aria-labelledby="sx-drawroom">
      <SecHead id="sx-drawroom" label={m.drawLabel} title={m.drawTitle} action={<a className="sx-link" href={brandHref('/drawings')}>{pick(m.drawOpen, locale)} <Arrow /></a>} />
      <p className="sx-sec-intro">{pick(m.drawIntro, locale)}</p>
      <ul className="sx-sheet-strip" data-testid="drawing-preview">
        {list.map((s) => {
          const proj = projects().find((p) => p.slug === s.project);
          return (
            <li key={s.id}>
              <a href={brandHref('/drawings', { sheet: s.id })}>
                <span className="sx-sheet-mat"><img src={s.src} alt="" loading="lazy" decoding="async" /></span>
                <span className="sx-sheet-label">
                  <strong>{pick(s.title, locale)}</strong>
                  <span>{pick(s.kind, locale)}{proj ? `, ${tr(proj.title, locale)}` : ''}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Index of the site's sections: text only, no project imagery on the home page. */
function SiteMap() {
  const { locale } = useI18n();
  const m = copy.home;
  const counts: Record<string, string> = {
    work: locale === 'fa' ? `${projects().length.toLocaleString('fa-IR')} پروژه` : `${projects().length} projects`,
    drawings: locale === 'fa' ? `${sheets().length.toLocaleString('fa-IR')} شیت` : `${sheets().length} sheets`,
    about: locale === 'fa' ? 'رزومه' : 'CV',
    ventures: locale === 'fa' ? `${ventures.length.toLocaleString('fa-IR')} محصول` : `${ventures.length} products`,
    frontier: locale === 'fa' ? 'زنده' : 'Live',
    contact: locale === 'fa' ? 'ایمیل' : 'Email',
  };
  return (
    <section className="sx-section sx-wrap" aria-labelledby="sx-map" id="sx-map-section">
      <SecHead id="sx-map" label={m.mapLabel} title={m.mapTitle} />
      <p className="sx-lede sx-reveal" style={{ marginBlockEnd: 24, maxInlineSize: '48ch', fontSize: 'clamp(17px,1.6vw,21px)', color: 'var(--sx-ink-2)' }}>{pick(m.mapIntro, locale)}</p>
      <ol className="sx-index sx-index--map" data-testid="site-map">
        {m.sections.map((x, i) => (
          <li key={x.key} className="sx-reveal">
            <a href={x.href.startsWith('#') ? x.href : brandHref(x.href)}>
              <span className="sx-mono sx-n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{pick(x.title, locale)}</h3>
              <span className="sx-index-meta">{pick(x.body, locale)}</span>
              <span className="sx-mono sx-year sx-fa-ok">{counts[x.key]}</span>
              <span className="sx-arrow" aria-hidden="true"><Arrow /></span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Practice() {
  const { locale } = useI18n();
  return (
    <section className="sx-section sx-wrap" aria-labelledby="sx-practice">
      <SecHead id="sx-practice" label={copy.home.practiceLabel} title={copy.practice.title} />
      <div className="sx-practice">
        {practice.map((p, i) => (
          <article key={p.kind} className="sx-reveal" style={{ transitionDelay: `${i * 80}ms` }}>
            <span className="sx-mono">{String(i + 1).padStart(2, '0')}</span>
            <Discipline kind={p.kind} />
            <h3>{pick(p.title, locale)}</h3>
            <p>{pick(p.body, locale)}</p>
            {'confidential' in p && p.confidential && (
              <p className="sx-confidential"><I name="lock" /> {pick(p.confidential, locale)}</p>
            )}
            <ul>{p.tags.map((t) => <li key={t} className="sx-tag">{t}</li>)}</ul>
          </article>
        ))}
      </div>
    </section>
  );
}

export function VentureCards() {
  const { locale } = useI18n();
  const v = copy.ventures;
  const [lead, ...rest] = ventures;
  if (!lead) return null;
  return (
    <div className="sx-ventures">
      <a className="sx-venture sx-venture--lead sx-reveal" href={brandHref('/ventures/frontier')}>
        <div className="sx-venture-media"><img src={lead.image} alt={`${lead.name} — screenshot`} loading="lazy" decoding="async" /></div>
        <div className="sx-venture-body">
          <div className="sx-venture-top">
            <span className="sx-mono sx-fa-ok">{pick(lead.kind, locale)}</span>
            <span className="sx-mono sx-live">{pick(v.live, locale)}</span>
          </div>
          <h3>{lead.name}</h3>
          <p>{pick(lead.body, locale)}</p>
          <span className="sx-link">{pick(v.read, locale)} <Arrow /></span>
        </div>
      </a>
      {rest.map((x) => (
        <a key={x.slug} className="sx-venture sx-reveal" href={x.url} target="_blank" rel="noopener noreferrer">
          <div className="sx-venture-top">
            <span className="sx-mono sx-fa-ok">{pick(x.kind, locale)}</span>
            <I name="arrowUpRight" size={18} />
          </div>
          <h3>{x.name}</h3>
          <p>{pick(x.body, locale)}</p>
        </a>
      ))}
    </div>
  );
}

function AboutTeaser() {
  const { locale } = useI18n();
  const m = copy.home;
  return (
    <section className="sx-section sx-wrap" aria-labelledby="sx-about">
      <SecHead id="sx-about" label={m.aboutLabel} title={m.aboutTitle} />
      <div className="sx-hello">
        <figure className="sx-hello-portrait">
          <img className="sx-ht-light" src="/images/about/amin-halftone-light.webp" alt={pick(person.name, locale)} width={1400} height={1460} loading="lazy" decoding="async" />
          <img className="sx-ht-dark" src="/images/about/amin-halftone-dark.webp" alt={pick(person.name, locale)} width={1400} height={1460} loading="lazy" decoding="async" />
        </figure>
        <div className="sx-hello-body">
          <p className="sx-lede">{pick(copy.about.lede, locale)}</p>
          <p>{pick(m.aboutShort, locale)}</p>
          <a className="sx-btn" href={brandHref('/about')}>{pick(m.aboutLink, locale)} <Arrow /></a>
        </div>
      </div>
    </section>
  );
}

function Ventures() {
  return (
    <section className="sx-section sx-wrap" aria-labelledby="sx-ventures">
      <SecHead id="sx-ventures" label={copy.home.venturesLabel} title={copy.ventures.title} />
      <VentureCards />
    </section>
  );
}

export default function Home() {
  const { locale } = useI18n();
  useScrollReveal(locale);
  return (
    <>
      <Hero />
      <SelectedWork />
      <DrawingPreview />
      <AboutTeaser />
      <SiteMap />
      <Practice />
      <Ventures />
      <ContactCta />
    </>
  );
}
