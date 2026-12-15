import derivatives from './derivatives.json';

const table = derivatives as Record<string, number[]>;

/**
 * `srcSet` for a work image that has 480/960 px copies (scripts/make-derivatives.py work-media),
 * so phones and card thumbnails do not download the full-size file. Unknown images return {}.
 */
export function responsive(src: string, sizes: string): { srcSet?: string; sizes?: string } {
  const widths = table[src];
  if (!widths) return {};
  const base = src.replace('/work-media/images/', '/work-media/sized/').replace(/\.webp$/, '');
  const full = widths[widths.length - 1]!;
  const set = widths.slice(0, -1).map((w) => `${base}-${w}.webp ${w}w`);
  set.push(`${src} ${full}w`);
  return { srcSet: set.join(', '), sizes };
}

/** Typical rendered widths. */
export const SIZES = {
  full: '(max-width: 900px) 100vw, min(1504px, 92vw)',
  half: '(max-width: 900px) 100vw, 50vw',
  card: '(max-width: 600px) 100vw, (max-width: 1100px) 50vw, 33vw',
  thumb: '160px',
} as const;
