import { describe, expect, it } from 'vitest';
import { localSearch, normalizeQuery } from './search';

describe('localSearch', () => {
  it('folds Persian spellings, digits and spaces', () => {
    expect(normalizeQuery('جست‌وجو')).toBe('جستوجو');
    expect(normalizeQuery('كيك ۴۸')).toBe('کیک 48');
    expect(normalizeQuery('Data-Center')).toBe('data center');
  });

  it('finds projects in both languages', () => {
    expect(localSearch('data hall', 'en').map((r) => r.title)).toContain('Data Hall Retrofit');
    expect(localSearch('دیتاسنتر', 'fa')[0]?.type).toBe('project');
    expect(localSearch('دیتا سنتر', 'fa').length).toBeGreaterThan(0);
  });

  it('accepts a Persian query on the English site and shows English titles', () => {
    const hits = localSearch('تربیت بدنی', 'en');
    expect(hits.map((r) => r.title)).toContain('Faculty of Physical Education');
  });

  it('only links to pages that exist', () => {
    const hrefs = localSearch('a', 'en').map((r) => r.href);
    for (const gone of ['/work/threshold/', '/work/coordination/', '/work/infrastructure/']) expect(hrefs).not.toContain(gone);
    expect(localSearch('drawings', 'en')[0]?.href).toBe('/drawings/');
  });

  it('needs every word and returns nothing for an empty query', () => {
    expect(localSearch('   ', 'en')).toEqual([]);
    expect(localSearch('data zzzqqq', 'en')).toEqual([]);
  });
});
