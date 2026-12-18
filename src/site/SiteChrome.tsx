import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useTheme } from '../lib/theme';
import { brandHref, type AppRoute } from '../lib/unifiedRouter';
import { pathFor } from '../lib/paths';
import { useRoute } from '../lib/router';
import { UserMenu } from '../components/account/UserMenu';
import { copy, person, pick } from './content';
import { I } from './icons';
import { Mark, Wordmark } from './Logo';
import { PrivateMenuRow, PrivateSignIn, loadPrivate } from './PrivateAccess';
import { MobileTabBar, SearchOverlay, openSearch, type TabKey } from './GlassChrome';

const MENU_EVENT = 'lg:menu';
const MENU_STATE_EVENT = 'lg:menu-state';
import { GlassLayer } from './GlassLayer';

type Key = 'work' | 'drawings' | 'about' | 'ventures' | 'frontier' | 'feed' | 'contact';
/** Built at render time, so the links follow the language on screen. */
const nav = (): { key: Key; href: string }[] => [
  { key: 'work', href: brandHref('/work') },
  { key: 'drawings', href: brandHref('/drawings') },
  { key: 'about', href: brandHref('/about') },
  { key: 'ventures', href: brandHref('/ventures') },
  { key: 'frontier', href: '/frontier/' },
  { key: 'feed', href: brandHref('/feed') },
  { key: 'contact', href: brandHref('/contact') },
];

function activeKey(route: AppRoute): Key | null {
  if (route.kind === 'editorial') return 'frontier';
  switch (route.page) {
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
    case 'feed':
      return 'feed';
    default:
      return null;
  }
}

function tabKey(route: AppRoute): TabKey {
  if (route.kind !== 'brand') return null;
  if (route.page === 'home') return 'home';
  if (route.page === 'work' || route.page === 'project') return 'work';
  if (route.page === 'feed') return 'feed';
  return null;
}

export function SiteHeader({ route }: { route: AppRoute }) {
  const { locale } = useI18n();
  const here = useRoute();
  const other = locale === 'en' ? 'fa' : 'en';
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  // Whichever control opened the menu (the header button, or More on the phone tab bar) gets focus back.
  const returnTo = useRef<HTMLElement | null>(null);
  const active = activeKey(route);
  const n = copy.nav;

  useEffect(() => setOpen(false), [route]);
  // The phone tab bar lives outside the header (so no stacking context can cover it) and opens this menu by event.
  useEffect(() => {
    const onMenu = () => setOpen(true);
    window.addEventListener(MENU_EVENT, onMenu);
    return () => window.removeEventListener(MENU_EVENT, onMenu);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(MENU_STATE_EVENT, { detail: open }));
  }, [open]);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      loadPrivate();
      returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : opener.current;
      d.showModal();
    }
    if (!open && d.open) {
      d.close();
      (returnTo.current ?? opener.current)?.focus();
    }
  }, [open]);

  const links = (numbered: boolean) =>
    (numbered ? nav() : nav().filter((x) => x.key !== 'contact' && x.key !== 'feed')).map((item, i) => (
      <li key={item.key}>
        <a href={item.href} aria-current={active === item.key ? 'page' : undefined}>
          {numbered && <span>{String(i + 1).padStart(2, '0')}</span>}
          {pick(n[item.key], locale)}
        </a>
      </li>
    ));

  const tools = (
    <>
      <a
        className="sx-icon-btn sx-hide-sm"
        href={brandHref('/search')}
        aria-label={pick(n.search, locale)}
        title={`${pick(n.search, locale)} (Ctrl K)`}
        onClick={(e) => {
          e.preventDefault();
          openSearch();
        }}
      >
        <I name="search" />
      </a>
      {/* A real link to the same page in the other language, so both versions can be found and shared. */}
      <a className="sx-icon-btn sx-lang" href={pathFor(here, other)} hrefLang={other} title={pick(n.langLabel, locale)}>
        <span aria-hidden="true" lang={other}>{pick(n.lang, locale)}</span>
        <span className="sx-visually-hidden">{pick(n.langLabel, locale)}</span>
      </a>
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
    <header className="sx-header">
      <div className="sx-header-in">
        <a className="sx-brand" href={brandHref('/')} aria-label={pick(n.home, locale)}>
          <Mark />
          <Wordmark />
        </a>
        <nav className="sx-nav" aria-label={locale === 'fa' ? 'اصلی' : 'Main'}>
          <ul>{links(false)}</ul>
        </nav>
        <div className="sx-tools">
          {tools}
          <UserMenu route={route.kind === 'editorial' ? route.route : { name: 'home', page: 1 }} />
          <a className="sx-btn sx-btn--sm sx-contact-btn" href={brandHref('/contact')} aria-current={active === 'contact' ? 'page' : undefined}><GlassLayer />
            {pick(n.contact, locale)}
          </a>
          <button
            ref={opener}
            type="button"
            className="sx-icon-btn sx-menu-btn"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={pick(n.menu, locale)}
          >
            <I name="menu" />
          </button>
        </div>
      </div>
      <dialog ref={dialog} className="sx-drawer" onClose={() => setOpen(false)} aria-label={pick(n.menu, locale)}>
        <div className="sx-drawer-top">
          <a className="sx-brand" href={brandHref('/')} aria-label={pick(n.home, locale)}>
            <Mark />
            <Wordmark />
          </a>
          <button type="button" className="sx-icon-btn" onClick={() => setOpen(false)} aria-label={pick(n.close, locale)}>
            <I name="close" />
          </button>
        </div>
        <nav aria-label={locale === 'fa' ? 'اصلی' : 'Main'}>
          <ol>{links(true)}</ol>
        </nav>
        <div className="sx-drawer-set" role="group" aria-label={pick(n.settings, locale)}>
          <p>{pick(n.settings, locale)}</p>
          <div>
            <a className="sx-drawer-row" href={pathFor(here, other)} hrefLang={other}>
              <span>{pick(n.language, locale)}</span>
              <b lang={other}>{other === 'fa' ? 'فارسی' : 'English'}</b>
            </a>
            <PrivateMenuRow className="sx-drawer-row" />
            <button type="button" className="sx-drawer-row" onClick={toggle}>
              <span>{pick(n.appearance, locale)}</span>
              <b>
                <I name={theme === 'dark' ? 'moon' : 'sun'} size={16} /> {pick(theme === 'dark' ? n.dark : n.light, locale)}
              </b>
            </button>
          </div>
        </div>
        <div className="sx-drawer-foot">
          <a className="sx-btn" href={`mailto:${person.email}`} dir="ltr"><GlassLayer />
            <I name="mail" /> {person.email}
          </a>
          <a className="sx-icon-btn" href={person.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" title="GitHub">
            <I name="github" />
          </a>
          <a className="sx-icon-btn" href={person.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn">
            <I name="linkedin" />
          </a>
        </div>
      </dialog>
    </header>
  );
}

/** Site-wide chrome that must sit above every page layer: the search sheet and the phone tab bar. */
export function SiteOverlays({ route }: { route: AppRoute }) {
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => {
    const onState = (e: Event) => setMoreOpen(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener(MENU_STATE_EVENT, onState);
    return () => window.removeEventListener(MENU_STATE_EVENT, onState);
  }, []);
  return (
    <>
      <SearchOverlay />
      <PrivateSignIn />
      <MobileTabBar active={tabKey(route)} onMore={() => window.dispatchEvent(new Event(MENU_EVENT))} moreOpen={moreOpen} />
    </>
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
            <a className="sx-brand" href={brandHref('/')} aria-label={pick(copy.nav.home, locale)}>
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
