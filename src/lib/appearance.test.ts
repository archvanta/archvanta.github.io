import { describe, expect, it, vi } from 'vitest';
import script from '../../public/appearance.js?raw';

type Target = (pathname: string, search: string, hash: string, fa: boolean) => string | null;

/** Runs public/appearance.js against a fake window and returns where it sent the reader (or null). */
function run(url: string, opts: { stored?: string; lang?: string } = {}) {
  const u = new URL(url, 'https://archvanta.github.io');
  const replace = vi.fn();
  const root = { dataset: {} as Record<string, string>, lang: '', dir: '' };
  const w: Record<string, unknown> = {
    location: { pathname: u.pathname, search: u.search, hash: u.hash, replace },
    localStorage: { getItem: (k: string) => (k === 'signal-ai:locale' ? (opts.stored ?? null) : null) },
    navigator: { language: opts.lang ?? 'en-US' },
    document: { documentElement: root },
  };
  new Function('window', script)(w);
  return { to: replace.mock.calls[0]?.[0] as string | undefined, root, target: w.avAddressTarget as Target };
}

describe('old hash addresses', () => {
  const table: [string, string][] = [
    ['/#/', '/'],
    ['/#/work', '/work/'],
    ['/#/work/the-last-shadow-of-time', '/work/the-last-shadow-of-time/'],
    ['/#/projects', '/work/'],
    ['/#/projects/the-last-shadow-of-time', '/work/the-last-shadow-of-time/'],
    ['/#/work/tennis-volleyball-complex', '/work/'],
    ['/#/drawings?sheet=v38', '/drawings/?sheet=v38'],
    ['/#/about', '/about/'],
    ['/#/portfolio', '/about/'],
    ['/#/expertise', '/about/'],
    ['/#/ventures', '/ventures/'],
    ['/#/ventures/frontier', '/ventures/frontier/'],
    ['/#/lab', '/ventures/'],
    ['/#/lab/tower.glb', '/lab/tower.glb/'],
    ['/#/contact', '/contact/'],
    ['/#/search?q=museum', '/search/?q=museum'],
    ['/#/home', '/'],
    ['/#/frontier/', '/frontier/'],
    ['/#/frontier/story/2026-10-28/abcdef0123', '/frontier/#/story/2026-10-28/abcdef0123'],
    ['/#/story/2026-10-28/abcdef0123', '/frontier/#/story/2026-10-28/abcdef0123'],
    ['/#/picks/weekly', '/frontier/#/picks/weekly'],
    ['/#/frontier/explore?q=OpenAI', '/frontier/#/explore?q=OpenAI'],
    ['/fa/#/work', '/fa/work/'],
  ];
  for (const [from, to] of table)
    it(`${from} → ${to}`, () => {
      expect(run(from).to).toBe(to);
    });

  it('keeps the Persian reader in Persian', () => {
    expect(run('/#/work', { stored: 'fa' }).to).toBe('/fa/work/');
  });
});

describe('language and appearance', () => {
  it('stays on a real address and sets lang/dir from it', () => {
    const en = run('/work/');
    expect(en.to).toBeUndefined();
    expect(en.root).toMatchObject({ lang: 'en', dir: 'ltr' });
    const fa = run('/fa/work/');
    expect(fa.to).toBeUndefined();
    expect(fa.root).toMatchObject({ lang: 'fa', dir: 'rtl' });
  });

  it('takes a reader who chose Persian, or a Persian browser that never chose, to the Persian page', () => {
    expect(run('/about/', { stored: 'fa' }).to).toBe('/fa/about/');
    expect(run('/about/', { lang: 'fa-IR' }).to).toBe('/fa/about/');
    expect(run('/about/', { lang: 'fa-IR', stored: 'en' }).to).toBeUndefined();
  });

  it('never touches FRONTIER addresses', () => {
    expect(run('/frontier/#/picks/weekly', { stored: 'fa' }).to).toBeUndefined();
  });
});
