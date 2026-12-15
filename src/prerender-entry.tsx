import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App, SitePages } from './App';
import { I18nProvider } from './lib/i18n';
import { applyHead } from './lib/head';
import { localeFromPath, routeFromLocation } from './lib/paths';
import { appRoute, canonicalRoute } from './lib/unifiedRouter';
import { LegacyBrandPages } from './site/SitePages';
import { pageMeta } from './site/meta';

/**
 * Build-time only (prerender.html, scripts/prerender.mjs). Renders the page at this address to HTML with
 * react-dom/server, in the same browser environment the site runs in, so the browser can hydrate it as is.
 */
declare global {
  interface Window {
    __PRERENDER__?: unknown;
  }
}

async function run() {
  await Promise.all([SitePages.preload(), LegacyBrandPages.preload()]);
  const route = routeFromLocation(window.location);
  const locale = localeFromPath(window.location.pathname);
  const meta = pageMeta(appRoute(route), locale);
  const html = renderToString(
    <StrictMode>
      <I18nProvider>
        <App />
      </I18nProvider>
    </StrictMode>,
  );
  applyHead(meta, locale);
  const doc = new DOMParser().parseFromString(html, 'text/html');
  window.__PRERENDER__ = {
    html,
    head: [...document.head.querySelectorAll('[data-head]')].map((e) => e.outerHTML),
    title: document.title,
    lang: locale,
    dir: locale === 'fa' ? 'rtl' : 'ltr',
    noindex: Boolean(meta.noindex),
    notFound: meta.route === '/404',
    moved: canonicalRoute(route) !== route,
    links: [...doc.querySelectorAll('a[href]')].map((a) => new URL(a.getAttribute('href')!, window.location.href).href),
  };
}

run().catch((e: unknown) => {
  window.__PRERENDER__ = { error: String(e instanceof Error ? (e.stack ?? e.message) : e) };
});
