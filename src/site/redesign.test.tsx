import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { claimEntry, entryIsFresh } from '../lib/historyEntry';
import { I18nProvider } from '../lib/i18n';
import { projects } from './content';
import { hallSelection, hallSrc, hallFallback, hallViews, HALL_FULL, HALL_WIDTHS, position } from './dataHall';
import { featured, statsFor } from './featured';
import { clamp01, inkCut, isHorizontalSwipe, ringOffset, seg, springStep, stepTo } from './morph';
import { DataHallGallery } from './DataHallGallery';

// Files that exist under public/, keyed by their served path.
const published = new Set(
  Object.keys(import.meta.glob(['/public/images/data-hall/*', '/public/work-media/images/*'], { query: '?url', import: 'default' })).map((k) => k.replace(/^\/public/, '')),
);
const exists = (src: string) => published.has(src);
const source = Object.values(import.meta.glob('/src/content/portfolio-source.json', { query: '?raw', import: 'default', eager: true }))[0] as string;

describe('morph card motion helpers', () => {
  it('springs to the target without overshoot and can reverse mid-flight', () => {
    let x = 0;
    let v = 0;
    let max = 0;
    for (let i = 0; i < 120; i++) {
      [x, v] = springStep(x, v, 1, 18, 1 / 60);
      max = Math.max(max, x);
    }
    expect(max).toBeLessThanOrEqual(1 + 1e-9);
    expect(x).toBeCloseTo(1, 4);
    // reverse half way: heads back towards 0 from wherever it is, continuously
    [x, v] = [0.5, 3];
    const [x2] = springStep(x, v, 0, 18, 1 / 60);
    expect(x2).toBeGreaterThan(0);
    expect(x2).toBeLessThan(0.6);
  });
  it('clamps, eases and splits ink at the frame edge', () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
    expect(seg(0.5, 0, 1)).toBeCloseTo(0.5);
    expect(seg(-1, 0, 1)).toBe(0);
    expect(inkCut(100, 40, 120)).toEqual([20, 20]);
    expect(inkCut(100, 40, 50)).toEqual([40, 0]);
    expect(inkCut(100, 40, 400)).toEqual([0, 40]);
  });
  it('wraps the slide ring and takes the shortest way round', () => {
    expect(ringOffset(0, 3, 4)).toBe(1);
    expect(ringOffset(3, 0, 4)).toBe(-1);
    expect(stepTo(0, 3, 4)).toBe(-1);
    expect(stepTo(5, 2, 4)).toBe(6);
  });
  it('treats only clearly horizontal movement as a swipe', () => {
    expect(isHorizontalSwipe(60, 10)).toBe(true);
    expect(isHorizontalSwipe(-60, 10)).toBe(true);
    expect(isHorizontalSwipe(60, 50)).toBe(false);
    expect(isHorizontalSwipe(20, 0)).toBe(false);
  });
});

describe('featured projects on Home', () => {
  it('shows the three named projects with their own published pictures', () => {
    const list = featured();
    expect(list.map((f) => f.slug)).toEqual(['the-last-shadow-of-time', 'physical-education-faculty', 'ramsar-urban-baseline-study']);
    for (const f of list) {
      expect(f.project.category).not.toBe('Data Center Design');
      for (const s of f.scenes) expect(exists(s.src), s.src).toBe(true);
      expect(statsFor(f.project, 'en').length).toBeLessThanOrEqual(4);
      expect(statsFor(f.project, 'fa').length).toBe(statsFor(f.project, 'en').length);
    }
  });
});

describe('data hall views', () => {
  it('keeps the specified order 04, 03, 01, 02 with stable ids', () => {
    expect(hallViews.map((v) => v.original)).toEqual(['04', '03', '01', '02']);
    expect(hallViews.map((v) => v.id)).toEqual(['entrance', 'aisle', 'overview', 'overhead']);
    expect(hallViews.find((v) => v.id === 'overview')!.focal).toBe('54% 50%');
    expect(hallViews.find((v) => v.id === 'overhead')!.focal).toBe('56% 40%');
  });
  it('ships every derivative and a JPEG fallback for each view', () => {
    for (const v of hallViews) {
      for (const w of [...HALL_WIDTHS, HALL_FULL]) expect(exists(hallSrc(v.id, w)), hallSrc(v.id, w)).toBe(true);
      expect(exists(hallFallback(v.id))).toBe(true);
      expect(v.caption.en && v.caption.fa && v.alt.en && v.alt.fa).toBeTruthy();
    }
  });
  it('counts positions in the reader’s digits', () => {
    expect(position(0, 4, 'en')).toBe('01 / 04');
    expect(position(3, 4, 'fa')).toBe('۰۴ / ۰۴');
  });
  it('never appears in a project record, so it stays out of project counts and the drawing room', () => {
    expect(source.length).toBeGreaterThan(1000);
    expect(source).not.toContain('/images/data-hall/');
    for (const p of projects()) expect(JSON.stringify(p)).not.toContain('/images/data-hall/');
  });
});

describe('history entries', () => {
  it('marks a new visit as fresh and a return to the same entry as not fresh', () => {
    history.replaceState(null, '');
    expect(claimEntry().fresh).toBe(true);
    expect(entryIsFresh()).toBe(true);
    const again = claimEntry();
    expect(again.fresh).toBe(false);
    expect(entryIsFresh()).toBe(false);
  });
});

describe('DataHallGallery', () => {
  beforeEach(() => {
    localStorage.setItem('signal-ai:locale', 'en');
    hallSelection.set('entrance');
    // jsdom's <dialog> does not fire close events
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });
  afterEach(() => localStorage.clear());

  it('labels the views as AI concept images and marks the current thumbnail', () => {
    render(<I18nProvider><DataHallGallery /></I18nProvider>);
    expect(screen.getByRole('heading', { name: 'Inside a data hall' })).toBeTruthy();
    expect(screen.getAllByText('AI-generated concept views').length).toBeGreaterThan(0);
    const thumbs = screen.getByRole('list', { name: 'Views' }).querySelectorAll('button');
    expect(thumbs).toHaveLength(4);
    expect(thumbs[0]!.getAttribute('aria-current')).toBe('true');
    fireEvent.click(thumbs[2]!);
    expect(thumbs[2]!.getAttribute('aria-current')).toBe('true');
    expect(thumbs[0]!.getAttribute('aria-current')).toBeNull();
    expect(hallSelection.get()).toBe('overview');
  });

  it('moves with the arrow keys, wraps round, and opens the full-size viewer', () => {
    render(<I18nProvider><DataHallGallery /></I18nProvider>);
    const open = screen.getByRole('button', { name: /Open full size: The glazed entrance/ });
    fireEvent.keyDown(open, { key: 'ArrowLeft' });
    expect(screen.getByRole('button', { name: /Open full size: Cable routes above the racks/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next view' }));
    const opener = screen.getByRole('button', { name: /Open full size: The glazed entrance/ });
    act(() => opener.click());
    const dialog = document.querySelector('dialog.sx-hall-viewer')!;
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Close viewer');
    act(() => (dialog as HTMLDialogElement).close());
    expect(document.querySelector('dialog.sx-hall-viewer')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
