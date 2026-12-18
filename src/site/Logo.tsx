import { useId } from 'react';

/**
 * ARCHVANTA mark, "Fold": one folded line read as "A" + "V" (/\/), the A's crossbar as a floor line and an
 * accent point at the free end. It doubles as a folded-plate roof in elevation. Original artwork; the brand
 * files in public/ are generated from the same paths by scripts/brand-assets.mjs.
 */
export function Mark({ className = 'sx-mark', title }: { className?: string; title?: string }) {
  // Glossy rendering: the line is lit from the top left like frosted glass and the accent point is a small glass
  // bead. Stop colours come from CSS (--mk-*), so the mark follows the theme; plain colours are the fallback.
  const id = useId().replace(/:/g, '');
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      stroke={`url(#${id}-ink)`}
      strokeWidth="3.2"
      strokeLinecap="square"
      strokeLinejoin="miter"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id={`${id}-ink`} x1="4" y1="6" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--mk-hi, currentColor)" />
          <stop offset="0.55" stopColor="var(--mk-mid, currentColor)" />
          <stop offset="1" stopColor="var(--mk-lo, currentColor)" />
        </linearGradient>
        <radialGradient id={`${id}-bead`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffe3c8" />
          <stop offset="0.45" stopColor="var(--sx-accent, #ff6a3d)" />
          <stop offset="1" stopColor="#c7401a" />
        </radialGradient>
      </defs>
      <path d="M5 41 L16 8 L27 41 L38 8" />
      <path d="M10 29.5 H22" />
      <circle cx="42.5" cy="8" r="2.9" fill={`url(#${id}-bead)`} stroke="none" />
      <circle cx="41.6" cy="7" r="0.9" fill="#fff" fillOpacity="0.75" stroke="none" />
    </svg>
  );
}

/** Wordmark set in the site face (Manrope, self-hosted): wide-tracked capitals beside the mark. */
export function Wordmark({ className = 'sx-wordmark' }: { className?: string }) {
  return (
    <span className={className} translate="no">
      ARCHVANTA
    </span>
  );
}
