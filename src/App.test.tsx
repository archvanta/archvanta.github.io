import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createDataSource } from './lib/data';
import { I18nProvider } from './lib/i18n';
import type { Locale } from './lib/types';

function renderApp(locale: Locale = 'en', path = '/frontier/') {
  history.replaceState(null, '', path);
  return render(
    <I18nProvider initial={locale}>
      <App source={createDataSource('mock', new Date())} />
    </I18nProvider>,
  );
}

describe('old in-site FRONTIER addresses', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => history.replaceState(null, '', '/'));

  it('hands #/frontier/ over to the standalone FRONTIER', async () => {
    renderApp();
    expect(await screen.findByRole('link', { name: 'Go to FRONTIER' })).toHaveAttribute('href', '/frontier/');
  });

  it('keeps the deep link when handing over a story', async () => {
    renderApp('en', '/frontier/story/2026-10-28/abcdef0123456789/');
    expect(await screen.findByRole('link', { name: 'Go to FRONTIER' })).toHaveAttribute(
      'href',
      '/frontier/#/story/2026-10-28/abcdef0123456789',
    );
  });

  it('hands over in Persian too', async () => {
    renderApp('fa', '/frontier/picks/weekly/');
    expect(await screen.findByRole('link', { name: 'رفتن به FRONTIER' })).toHaveAttribute('href', '/frontier/#/picks/weekly');
  });
});

describe('site pages at real addresses', () => {
  afterEach(() => history.replaceState(null, '', '/'));
  beforeEach(() => {
    // jsdom has no ResizeObserver; the plan viewer only needs it to exist.
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });

  it('shows a not-found page for an address that is no page', async () => {
    renderApp('en', '/no-such-page/');
    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(document.title).toBe('Page not found — ARCHVANTA');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex,follow');
  });

  it('writes the page head: title, canonical and both languages', async () => {
    renderApp('en', '/work/the-last-shadow-of-time/');
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('The Last Shadow of Time');
    expect(document.title).toBe('The Last Shadow of Time — ARCHVANTA');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://archvanta.github.io/work/the-last-shadow-of-time/');
    expect(document.head.querySelector('link[hreflang="fa"]')).toHaveAttribute('href', 'https://archvanta.github.io/fa/work/the-last-shadow-of-time/');
    const ld = JSON.parse(document.head.querySelector('script[type="application/ld+json"]')!.textContent!);
    expect(JSON.stringify(ld)).toContain('"CreativeWork"');
  });

  it('shows an older page name at the page’s one address', async () => {
    renderApp('en', '/projects/the-last-shadow-of-time/');
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('The Last Shadow of Time');
    expect(window.location.pathname).toBe('/work/the-last-shadow-of-time/');
  });
});
