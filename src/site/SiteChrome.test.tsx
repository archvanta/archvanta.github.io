import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../lib/i18n';
import type { Locale } from '../lib/types';
import { appRoute } from '../lib/unifiedRouter';
import { brand, brandMark, brandName } from './brand';
import Home from './pages/Home';
import { SiteFooter, SiteHeader } from './SiteChrome';

const wrap = (locale: Locale, ui: React.ReactNode) => render(<I18nProvider initial={locale}>{ui}</I18nProvider>);

describe('brand constant', () => {
  it('is the single source of the printed name', () => {
    expect(brandName('en')).toBe(brand.nameEn);
    expect(brandName('fa')).toBe(brand.nameFa);
    expect(brandMark('en')).toBe('amin sadeghi');
  });
});

describe('poster shell', () => {
  it('shows the five links, a language switch, no theme toggle and no printed email', () => {
    wrap('en', <><SiteHeader route={appRoute('#/')} /><SiteFooter /></>);
    const nav = screen.getAllByRole('navigation', { name: 'Main' })[0]!;
    expect(within(nav).getAllByRole('link').map((a) => a.textContent)).toEqual(['Work', 'Drawings', 'About', 'Frontier', 'Contact']);
    expect(screen.getByRole('button', { name: /switch language to persian/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /theme|light|dark/i })).toBeNull();
    expect(document.body.textContent).not.toMatch(/@|°|N 51/);
    expect(document.body.textContent).toContain(brand.nameEn.toLowerCase());
  });

  it('prints the Persian name and nav in Persian', () => {
    wrap('fa', <SiteHeader route={appRoute('#/')} />);
    expect(screen.getAllByText(brand.nameFa).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'کارها' }).length).toBeGreaterThan(0);
  });
});

describe('Home', () => {
  it('has one h1, links to Work and mailto, and no project imagery', () => {
    const { container } = wrap('en', <Home />);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('link', { name: /see the work/i })[0]).toHaveAttribute('href', '#/work');
    expect(container.querySelector('a[href^="mailto:"]')).not.toBeNull();
    // the only image is Amin's own portrait, no project imagery
    const imgs = [...container.querySelectorAll('img')];
    expect(imgs).toHaveLength(1);
    expect(imgs[0]!.getAttribute('src')).toMatch(/amin-cutout-studio\.webp$/);
    expect(container.textContent).not.toMatch(/@/);
    expect(screen.getByRole('heading', { level: 2, name: /nothing\s*assumed/i })).toBeInTheDocument();
  });
});
