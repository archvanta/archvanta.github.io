import type { Locale } from './types';

/**
 * Real, crawlable URLs. English lives at `/`, Persian under `/fa/`, every page ends in `/` (GitHub Pages serves
 * `dir/index.html`). Inside the app a page is addressed by its *route*: the path without the language prefix and
 * without the trailing slash, plus the query, e.g. `/work/the-last-shadow-of-time` or `/drawings?sheet=v38`.
 */
export const SITE_ORIGIN = 'https://archvanta.github.io';

export function localeFromPath(pathname: string): Locale {
  return /^\/fa(\/|$)/.test(pathname) ? 'fa' : 'en';
}

/** `/fa/work/x/` → `/work/x`; `/` → `/`. */
export function routeFromPath(pathname: string): string {
  const rest = pathname.replace(/^\/fa(?=\/|$)/, '').replace(/\/+$/, '');
  return rest || '/';
}

/** The route of the current address: path without language prefix, plus the query. */
export function routeFromLocation(loc: { pathname: string; search: string }): string {
  return routeFromPath(loc.pathname) + (loc.search && loc.search !== '?' ? loc.search : '');
}

/** `('/work/x?f=1', 'fa')` → `/fa/work/x/?f=1`. */
export function pathFor(route: string, locale: Locale): string {
  const [path = '/', query = ''] = route.split('?', 2);
  const clean = path.replace(/^\/+|\/+$/g, '');
  const prefix = locale === 'fa' ? '/fa/' : '/';
  return `${prefix}${clean ? `${clean}/` : ''}${query ? `?${query}` : ''}`;
}

export function absoluteUrl(route: string, locale: Locale): string {
  return SITE_ORIGIN + pathFor(route.split('?', 1)[0] ?? '/', locale);
}

/*
 * The language links are written in. Set by I18nProvider while it renders, so every link below it (brandHref) points
 * at the page in the language on screen.
 */
let linkLocale: Locale = 'en';
export const setLinkLocale = (l: Locale) => {
  linkLocale = l;
};
export const getLinkLocale = (): Locale => linkLocale;
