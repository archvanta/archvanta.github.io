/**
 * ARCHVANTA mark: a folded line read as "A" + "V" (/\/) inside a site boundary, with the A's
 * crossbar as a floor line. It doubles as a folded-plate roof in elevation. Original artwork.
 */
export function Mark({ className = 'sx-mark', title }: { className?: string; title?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="square"
      strokeLinejoin="miter"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect x="2.2" y="2.2" width="43.6" height="43.6" />
      <path d="M8 39 L18 11 L28 39 L38 11" />
      <path d="M12.3 29 H23.7" />
      <circle cx="38" cy="11" r="2.2" fill="var(--sx-accent, #4d8dff)" stroke="none" />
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
