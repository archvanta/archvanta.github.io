import { describe, expect, it } from 'vitest';
import derivatives from './derivatives.json';
import { responsive } from './responsive';

describe('responsive work images', () => {
  it('builds a srcset from the derivative table', () => {
    const [src, widths] = Object.entries(derivatives as Record<string, number[]>)[0]!;
    const r = responsive(src, '100vw');
    expect(r.srcSet).toContain(`${src.replace('/images/', '/sized/').replace('.webp', '')}-480.webp 480w`);
    expect(r.srcSet).toContain(`${src} ${widths[widths.length - 1]}w`);
    expect(responsive('/nope.webp', '100vw')).toEqual({});
  });

});
