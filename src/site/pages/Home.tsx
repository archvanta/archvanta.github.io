import { useEffect, useRef, useState } from 'react';
import { tr } from '../../content/portfolio';
import { useI18n } from '../../lib/i18n';
import { brandHref } from '../../lib/unifiedRouter';
import { copy, person, pick, practice, projects, sheets, ventures } from '../content';
import { Discipline, I } from '../icons';
import { featured } from '../featured';
import { ProjectMorphCard } from '../ProjectMorphCard';
import { HeroHall } from '../DataHallGallery';
import { hallCopy, HALL_QUERY } from '../dataHall';
import { Arrow, ContactCta, SecHead, useScrollReveal } from '../shared';
import { FrontierStories } from '../GlassChrome';
import { joinList } from '../../lib/faText';
import { responsive, SIZES } from '../responsive';
import { GlassLayer } from '../GlassLayer';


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
  return (
    <section className="sx-hero sx-cover" aria-labelledby="sx-hero-title">
      <div className="sx-cover-grid">
        <div className="sx-cover-text">
          <p className="sx-identity">{pick(h.identity, locale)}</p>
          {/* The owner's headline: three lines, English in both languages (never translated). */}
          <h1 id="sx-hero-title" lang="en" dir="ltr">
            <span className="sx-line"><span>Architecture,</span></span>
            <span className="sx-line"><span>drawn</span></span>
            <span className="sx-line">
              <span>
                with <span className="sx-serif sx-accent">intent.</span>
              </span>
            </span>
          </h1>
          <p className="sx-cover-intro">{pick(h.body, locale)}</p>
          <div className="sx-hero-actions">
            <a className="sx-btn sx-btn--solid" href={brandHref('/work')}>{pick(h.ctaWork, locale)} <Arrow /></a>
            <a className="sx-btn" href={brandHref('/drawings')}><GlassLayer />{pick(h.ctaDrawings, locale)}</a>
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
        <div className="sx-cover-media">
          <HeroGeometry />
          <HeroHall href={brandHref('/work', HALL_QUERY)} />
        </div>
      </div>
      <Ticker />
    </section>
  );
}

const FEATURE = {
  slug: 'the-last-shadow-of-time',
  aerial: { src: '/work-media/images/ls-aerial-title.webp', w: 2000, h: 797 },
  exploded: { src: '/work-media/images/ls-exploded.webp', w: 2000, h: 972 },
  sheet: { src: '/work-media/images/ls-sheet.webp', w: 1500, h: 2000 },
};

/** The Last Shadow of Time: the aerial banner (its title is part of the picture, so no headline over it) and two drawings. */
function FeaturedProject() {
  const { locale } = useI18n();
  const m = copy.home;
  const p = projects().find((x) => x.slug === FEATURE.slug);
  if (!p) return null;
  const title = tr(p.title, locale);
  const href = brandHref(`/work/${FEATURE.slug}`);
  return (
    <section className="sx-section sx-wrap sx-feature" aria-labelledby="sx-feature" data-testid="home-feature">
      <header className="sx-feature-head">
        <span className="sx-mono sx-fa-ok">{pick(m.featLabel, locale)}</span>
        <h2 id="sx-feature" tabIndex={-1} className="sx-visually-hidden">{title}</h2>
        <p className="sx-feature-meta">{pick(m.featMeta, locale)}</p>
      </header>
      <a className="sx-feature-banner" href={href} aria-label={`${pick(m.featOpen, locale)}: ${title}`}>
        <img
          src={FEATURE.aerial.src}
          {...responsive(FEATURE.aerial.src, SIZES.full)}
          width={FEATURE.aerial.w}
          height={FEATURE.aerial.h}
          alt={locale === 'fa' ? `${title}: نمای هوایی مفهومی با عنوان پروژه` : `${title}: aerial concept view with the project title`}
          loading="lazy"
          decoding="async"
        />
      </a>
      <div className="sx-feature-row">
        <figure className="sx-feature-fig sx-feature-fig--wide">
          <span className="sx-feature-mat"><img src={FEATURE.exploded.src} {...responsive(FEATURE.exploded.src, SIZES.half)} width={FEATURE.exploded.w} height={FEATURE.exploded.h} alt={locale === 'fa' ? 'دیاگرام انفجاری: پوستهٔ متحرک نما روی حجم اصلی' : 'Exploded diagram: the kinetic façade skin above the main volume'} loading="lazy" decoding="async" /></span>
          <figcaption>{locale === 'fa' ? 'دیاگرام انفجاری' : 'Exploded diagram'}</figcaption>
        </figure>
        <figure className="sx-feature-fig">
          <span className="sx-feature-mat"><img src={FEATURE.sheet.src} {...responsive(FEATURE.sheet.src, SIZES.half)} width={FEATURE.sheet.w} height={FEATURE.sheet.h} alt={locale === 'fa' ? 'شیت نمای شرقی، نمای شمالی و برش A–A' : 'Sheet with the east and north elevations and section A–A'} loading="lazy" decoding="async" /></span>
          <figcaption>{locale === 'fa' ? 'نما و برش' : 'Elevations & section'}</figcaption>
        </figure>
        <div className="sx-feature-text">
          <p>{pick(m.featBody, locale)}</p>
          <p className="sx-hall-label sx-fa-ok">{pick(m.featAi, locale)}</p>
          <a className="sx-btn sx-btn--solid" href={href}>{pick(m.featOpen, locale)} <Arrow /></a>
        </div>
      </div>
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
      <article className="sx-dc-feature" aria-labelledby="sx-dc-feature" data-testid="home-dc">
        <div className="sx-dc-feature-head">
          <p className="sx-hall-label sx-fa-ok">{pick(m.dcKicker, locale)}</p>
          <h3 id="sx-dc-feature">{pick(m.dcTitle, locale)}</h3>
        </div>
        <div className="sx-dc-feature-body">
          <p>{pick(m.dcBody, locale)}</p>
          {dcCount > 0 && (
            <p className="sx-dc-meta">
              <I name="lock" />
              <span>
                {dcCount.toLocaleString(locale === 'fa' ? 'fa-IR' : 'en-US')} {pick(m.dcCount, locale)}. {pick(copy.work.dcPending, locale)}
              </span>
            </p>
          )}
          <p className="sx-dc-links">
            <a className="sx-link" href={brandHref('/work')}>{pick(m.dcLink, locale)} <Arrow /></a>
            <a className="sx-link" href={brandHref('/work', HALL_QUERY)}>{pick(hallCopy.viewAll, locale)} <Arrow /></a>
          </p>
        </div>
      </article>
    </section>
  );
}

const PREVIEW_SHEETS = ['ls-sheet', 'v38', 'pe-south-elevation', 'pe-entry-section'];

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
                <span className="sx-sheet-mat"><img src={s.src} {...responsive(s.src, SIZES.card)} alt="" loading="lazy" decoding="async" /></span>
                <span className="sx-sheet-label">
                  <strong>{pick(s.title, locale)}</strong>
                  <span>{joinList([pick(s.kind, locale), proj ? tr(proj.title, locale) : ''], locale)}</span>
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
            <a href={x.href.startsWith('#') || x.href.startsWith('/frontier') ? x.href : brandHref(x.href)}>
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
            <ul>{p.tags.map((t) => { const s = typeof t === 'string' ? t : pick(t, locale); return <li key={s} className="sx-tag">{s}</li>; })}</ul>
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
        <div className="sx-venture-media"><img src={lead.image} alt={`${lead.name} — ${locale === 'fa' ? 'تصویر صفحه' : 'screenshot'}`} loading="lazy" decoding="async" /></div>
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
          <img src={person.portrait} alt={pick(person.name, locale)} width={1186} height={1197} loading="lazy" decoding="async" />
        </figure>
        <div className="sx-hello-body">
          <p className="sx-lede">{pick(copy.about.lede, locale)}</p>
          <p>{pick(m.aboutShort, locale)}</p>
          <a className="sx-btn" href={brandHref('/about')}><GlassLayer />{pick(m.aboutLink, locale)} <Arrow /></a>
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
      <FeaturedProject />
      <FrontierStories count={2} />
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
