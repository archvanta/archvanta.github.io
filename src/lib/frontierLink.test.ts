import { describe, expect, it } from 'vitest';
import { frontierUrl, frontierUrlFromHash } from './frontierLink';

describe('old in-site FRONTIER links hand over to /frontier/', () => {
  it.each([
    ['#/frontier/', '/frontier/'],
    ['#/frontier', '/frontier/'],
    ['#/frontier/story/2026-12-14/abcdef12', '/frontier/#/story/2026-12-14/abcdef12'],
    ['#/frontier/picks/weekly', '/frontier/#/picks/weekly'],
    ['#/frontier/explore?q=OpenAI', '/frontier/#/explore?q=OpenAI'],
    ['#/frontier/saved', '/frontier/#/saved'],
    ['#/picks/weekly', '/frontier/#/picks/weekly'],
    ['#/story/2026-12-14/abcdef12', '/frontier/#/story/2026-12-14/abcdef12'],
    ['#/ai-games', '/frontier/#/ai-games'],
  ])('%s → %s', (hash, url) => {
    expect(frontierUrlFromHash(hash)).toBe(url);
  });

  it('builds links', () => {
    expect(frontierUrl()).toBe('/frontier/');
    expect(frontierUrl('/explore', 'q=a')).toBe('/frontier/#/explore?q=a');
  });
});
