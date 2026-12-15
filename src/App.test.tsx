import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { createDataSource } from './lib/data';
import { I18nProvider } from './lib/i18n';
import type { Locale } from './lib/types';

function renderApp(locale: Locale = 'en', hash = '#/frontier/') {
  window.location.hash = hash;
  return render(
    <I18nProvider initial={locale}>
      <App source={createDataSource('mock', new Date())} />
    </I18nProvider>,
  );
}

describe('old in-site FRONTIER addresses', () => {
  beforeEach(() => window.localStorage.clear());

  it('hands #/frontier/ over to the standalone FRONTIER', async () => {
    renderApp();
    expect(await screen.findByRole('link', { name: 'Go to FRONTIER' })).toHaveAttribute('href', '/frontier/');
  });

  it('keeps the deep link when handing over a story', async () => {
    renderApp('en', '#/frontier/story/2026-10-28/abcdef0123456789');
    expect(await screen.findByRole('link', { name: 'Go to FRONTIER' })).toHaveAttribute(
      'href',
      '/frontier/#/story/2026-10-28/abcdef0123456789',
    );
  });

  it('hands over legacy aliases without the frontier prefix, in Persian too', async () => {
    renderApp('fa', '#/picks/weekly');
    expect(await screen.findByRole('link', { name: 'رفتن به FRONTIER' })).toHaveAttribute('href', '/frontier/#/picks/weekly');
  });
});
