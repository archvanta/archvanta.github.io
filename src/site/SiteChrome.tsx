import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { brandHref, type AppRoute } from '../lib/unifiedRouter';
import { UserMenu } from '../components/account/UserMenu';
import { brandMark, brandName } from './brand';
import { person, pick } from './content';
import { shell } from './poster/copy';
import './poster/poster.css';

type Key = keyof typeof shell.nav;
const NAV: { key: Key; href: string }[] = [
  { key: 'work', href: brandHref('/work') },
  { key: 'drawings', href: brandHref('/drawings') },
  { key: 'about', href: brandHref('/about') },
  { key: 'frontier', href: '#/frontier/' },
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
    case 'venture':
      return route.slug === 'frontier' ? 'frontier' : null;
    case 'contact':
      return 'contact';
    default:
      return null;
  }
}

export function SiteHeader({ route }: { route: AppRoute }) {
  const { locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const active = activeKey(route);
  const isHome = route.kind === 'brand' && route.page === 'home';

  useEffect(() => setOpen(false), [route]);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) {
      d.close();
      opener.current?.focus();
    }
  }, [open]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  const mark = (
    <a className="sx-brand" href={brandHref('/')} aria-label={`${brandName(locale)}, ${pick(shell.homeLabel, locale)}`}>
      <i className="pz-dot" aria-hidden="true" />
      <span>{brandMark(locale)}</span>
    </a>
  );
  const links = NAV.map((item) => (
    <li key={item.key}>
      <a href={item.href} aria-current={active === item.key ? 'page' : undefined}>
        {pick(shell.nav[item.key], locale)}
      </a>
    </li>
  ));

  return (
    <header className={`sx-header${isHome ? ' is-home' : ''}${scrolled || !isHome ? ' is-solid' : ''}`}>
      <div className="sx-header-in">
        {mark}
        <nav className="sx-nav" aria-label={pick(shell.mainNav, locale)}>
          <ul>{links}</ul>
        </nav>
        <div className="sx-tools">
          {route.kind === 'editorial' && <UserMenu route={route.route} />}
          <button
            type="button"
            className="sx-lang"
            onClick={() => setLocale(locale === 'en' ? 'fa' : 'en')}
            aria-label={`EN / فا, ${pick(shell.langLabel, locale)}`}
          >
            <span className={locale === 'en' ? 'is-on' : undefined} lang="en" aria-hidden="true">EN</span>
            <span className="pz-sep" aria-hidden="true">/</span>
            <span className={locale === 'fa' ? 'is-on' : undefined} lang="fa" aria-hidden="true">فا</span>
          </button>
          <button
            ref={opener}
            type="button"
            className="sx-menu-btn"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-label={pick(shell.menu, locale)}
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>
      </div>
      <dialog ref={dialog} className="sx-drawer" onClose={() => setOpen(false)} aria-label={pick(shell.menu, locale)}>
        <div className="sx-drawer-top">
          {mark}
          <button type="button" className="sx-menu-btn is-open" onClick={() => setOpen(false)} aria-label={pick(shell.close, locale)}>
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>
        <nav aria-label={pick(shell.mainNav, locale)}>
          <ol>{links}</ol>
        </nav>
      </dialog>
    </header>
  );
}

/** Four corner items, like the title block of a drawing sheet. No address, phone or coordinates. */
export function SiteFooter() {
  const { locale } = useI18n();
  const f = shell.footer;
  return (
    <footer className="sx-footer">
      <p>{brandName(locale)}, {pick(f.place, locale)}</p>
      <p>{pick(f.year, locale)}</p>
      <p>{pick(f.credit, locale)}</p>
      <p className="sx-footer-links">
        <a href={person.linkedin} rel="noopener noreferrer" target="_blank">LinkedIn</a>
        <a href={person.github} rel="noopener noreferrer" target="_blank">GitHub</a>
        <a href={person.resume} download="MohammadAmin_Sadeghi_Resume.pdf">{pick(f.resume, locale)}</a>
      </p>
    </footer>
  );
}
