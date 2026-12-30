import { useEffect, useRef, useState } from 'react';
import { pc } from './private/copy';
import { useI18n } from '../lib/i18n';
import { useTheme } from '../lib/theme';
import { brandHref, type AppRoute } from '../lib/unifiedRouter';
import { pathFor } from '../lib/paths';
import { go, useRoute } from '../lib/router';
import { UserMenu } from '../components/account/UserMenu';
import { copy, person, pick } from './content';
import { I, type IconName } from './icons';
import { Mark, Wordmark } from './Logo';

type Key = 'home' | 'work' | 'drawings' | 'about' | 'ventures' | 'frontier' | 'contact';
/** Built at render time, so the links follow the language on screen. */
const nav = (): { key: Key; href: string }[] => [
  { key: 'home', href: brandHref('/guest') },
  { key: 'work', href: brandHref('/work') },
  { key: 'drawings', href: brandHref('/drawings') },
  { key: 'about', href: brandHref('/about') },
  { key: 'ventures', href: brandHref('/ventures') },
  { key: 'frontier', href: '/frontier/' },
  { key: 'contact', href: brandHref('/contact') },
];

function activeKey(route: AppRoute): Key | null {
  if (route.kind === 'editorial') return 'frontier';
  switch (route.page) {
    case 'guest':
    case 'studio':
      return 'home';
    case 'work':
    case 'project':
      return 'work';
    case 'drawings':
      return 'drawings';
    case 'about':
      return 'about';
    case 'ventures':
    case 'venture':
    case 'model':
      return 'ventures';
    case 'contact':
      return 'contact';
    default:
      return null;
  }
}

export function SiteHeader({ route }: { route: AppRoute }) {
  const { locale } = useI18n();
  const here = useRoute();
  const other = locale === 'en' ? 'fa' : 'en';
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const active = activeKey(route);
  const n = copy.nav;
  const entry = route.kind === 'brand' && route.page === 'home';
  const searching = route.kind === 'brand' && route.page === 'search';
  const icons: Record<Key,IconName> = {home:'building',work:'grid',drawings:'layers',about:'user',ventures:'ink',frontier:'news',contact:'mail'};
  const label = (k: Key) => k === 'home' ? (locale === 'fa' ? 'خانه' : 'Home') : pick(n[k],locale);

  useEffect(() => setOpen(false), [route]);
  useEffect(() => {
    if (entry) return;
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [entry]);
  // Keyboard way into search, with nothing new on screen: "/" or Ctrl/⌘+K from any page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing;
      const cmdK = (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k';
      if (!slash && !cmdK) return;
      e.preventDefault();
      const field = document.getElementById('global-query') as HTMLInputElement | null;
      if (field) {
        field.focus();
        field.select();
      } else go(brandHref('/search'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) {
      d.close();
      opener.current?.focus();
    }
  }, [open]);

  const links = () => (
    <>
      {nav().map(item => <li key={item.key}>
        <a href={item.href} aria-current={active === item.key ? 'page' : undefined}>
          <I name={icons[item.key]} size={18} />{label(item.key)}
          {item.key === 'frontier' && <span className="sx-nav-live" aria-hidden="true" />}
        </a>
      </li>)}
      <li className="av-saved-mobile"><a href={brandHref('/work', {view:'saved'})}><I name="heart" size={18} />{locale === 'fa' ? 'آثار ذخیره‌شده' : 'Saved work'}</a></li>
      <li><a href={brandHref('/private')} aria-current={route.kind === 'brand' && route.page === 'private' ? 'page' : undefined}>
        <I name="lock" size={18} />{pick(pc.crumb, locale)}
      </a></li>
      <li><a href={brandHref('/')}><I name="arrow" size={18} />{locale === 'fa' ? 'صفحهٔ ورود' : 'Entry'}</a></li>
    </>
  );
  const tools = (
    <>
      {!entry && <a className="sx-icon-btn av-person" href={brandHref('/private')} aria-label={pick(pc.crumb,locale)} title={pick(pc.crumb,locale)}><I name="user" /></a>}
      {!entry && <a className="sx-icon-btn av-saved-link" href={brandHref('/work',{ view: 'saved' })} aria-label={locale === 'fa' ? 'آثار ذخیره‌شده' : 'Saved work'}><I name="heart" /></a>}
      {/* A real link to the same page in the other language, so both versions can be found and shared. */}
      <span className="av-languages" dir="ltr">
      {!entry && <span className="av-current-language" lang={locale}>{locale === 'fa' ? 'فا' : 'EN'}</span>}
      <a className="sx-icon-btn sx-lang" href={pathFor(here, other)} hrefLang={other} title={pick(n.langLabel, locale)}>
        <span aria-hidden="true" lang={other}>{pick(n.lang, locale)}</span>
        <span className="sx-visually-hidden">{pick(n.langLabel, locale)}</span>
      </a>
      </span>
      <button
        type="button"
        className="sx-icon-btn"
        onClick={toggle}
        aria-label={pick(theme === 'dark' ? n.toLight : n.toDark, locale)}
        title={pick(theme === 'dark' ? n.toLight : n.toDark, locale)}
      >
        <I name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
    </>
  );

  return (
    <header data-scrolled={!entry && scrolled ? "true" : undefined} className={entry ? 'sx-header av-top av-arrive' : 'sx-header av-top av-inner'}>
      <div className="sx-header-in">
        <a className="sx-brand" href={brandHref(entry ? '/' : '/guest')} aria-label={pick(n.home, locale)}>
          <Mark />
          <Wordmark />
        </a>
        <nav className="sx-nav" aria-label={locale === 'fa' ? 'اصلی' : 'Main'}>
          <ul>{links()}</ul>
        </nav>
        {!entry && <div className="av-crumb">
          <a href={brandHref('/guest')}>ARCHVANTA</a> / {active ? label(active) : searching ? pick(n.search,locale) : pick(pc.crumb,locale)}
        </div>}
        {!entry && !searching && <form className="av-quick" role="search" aria-label={pick(n.search,locale)} action={brandHref('/search')}>
          <I name="search" size={17} />
          <input name="q" type="search" aria-label={pick(n.search,locale)} placeholder={locale === 'fa' ? 'جستجو در سایت…' : 'Search everything…'} />
          <button type="submit" aria-label={pick(n.search,locale)}><I name="arrow" size={17} /></button>
        </form>}
        <div className="sx-tools">
          {tools}
          {!entry && <UserMenu route={route.kind === 'editorial' ? route.route : { name: 'home', page: 1 }} />}

          <button
            ref={opener}
            type="button"
            className="sx-icon-btn sx-menu-btn"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={pick(n.menu, locale)}
          >
            <I key={String(open)} name={open ? "close" : "menu"} />
          </button>
        </div>
      </div>
      <dialog ref={dialog} className="sx-drawer" onClose={() => setOpen(false)} aria-label={pick(n.menu, locale)}>
        <div className="sx-drawer-top">
          <a className="sx-brand" href={brandHref('/guest')} aria-label={pick(n.home, locale)}>
            <Mark />
            <Wordmark />
          </a>
          <button type="button" className="sx-icon-btn" onClick={() => setOpen(false)} aria-label={pick(n.close, locale)}>
            <I name="close" />
          </button>
        </div>
        <nav aria-label={locale === 'fa' ? 'اصلی' : 'Main'}>
          <ol>{links()}</ol>
        </nav>
        <div className="sx-drawer-foot">
          <a className="sx-btn" href={`mailto:${person.email}`} dir="ltr">
            <I name="mail" /> {person.email}
          </a>
        </div>
      </dialog>
    </header>
  );
}

export function SiteFooter() {
  const { locale } = useI18n();
  const f = copy.footer;
  return (
    <footer className="sx-footer">
      <div className="sx-wrap">
        <div className="sx-footer-top">
          <div className="sx-footer-about">
            <a className="sx-brand" href={brandHref('/guest')} aria-label={pick(copy.nav.home, locale)}>
              <Mark />
              <Wordmark />
            </a>
            <p>{pick(f.blurb, locale)}</p>
          </div>
          <div>
            <h3>{pick(f.site, locale)}</h3>
            <ul>
              {nav().map((item) => (
                <li key={item.key}>
                  <a href={item.href}>{pick(copy.nav[item.key], locale)}</a>
                </li>
              ))}
              <li>
                <a href={brandHref('/private')} data-testid="footer-private">
                  <I name="lock" size={14} /> {pick(pc.crumb, locale)}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3>{pick(f.elsewhere, locale)}</h3>
            <ul>
              <li><a href={person.linkedin} rel="noopener noreferrer" target="_blank">LinkedIn</a></li>
              <li><a href={person.github} rel="noopener noreferrer" target="_blank">GitHub</a></li>
              <li><a href={person.resume} download="MohammadAmin_Sadeghi_Resume.pdf">{pick(copy.cta.resume, locale)}</a></li>
            </ul>
          </div>
          <div>
            <h3>{pick(f.studio, locale)}</h3>
            <ul>
              <li><a href={`mailto:${person.email}`} dir="ltr">{person.email}</a></li>
              <li><span className="sx-mono">35.69°N 51.39°E</span></li>
              <li><span style={{ color: 'var(--sx-ink-2)' }}>{pick(person.city, locale)}</span></li>
            </ul>
          </div>
        </div>
        <Wordmark className="sx-footer-big" />
        <div className="sx-footer-base">
          <span className="sx-mono">© {new Date().getFullYear()} ARCHVANTA</span>
          <span className="sx-mono sx-fa-ok">{pick(f.rights, locale)}</span>
        </div>
      </div>
    </footer>
  );
}
