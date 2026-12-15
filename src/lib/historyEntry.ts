/**
 * Each history entry gets a key in history.state, so a page can tell a new visit (link, typed URL)
 * from Back/Forward. New visits start at the top; Back and Forward return to where the reader was.
 */
type EntryState = { avEntry?: string } & Record<string, unknown>;

let fresh = true;

export function claimEntry(): { key: string; fresh: boolean } {
  const state = (typeof history !== 'undefined' ? history.state : null) as EntryState | null;
  if (state && typeof state.avEntry === 'string') {
    fresh = false;
    return { key: state.avEntry, fresh };
  }
  const key = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    history.replaceState({ ...(state ?? {}), avEntry: key }, '');
  } catch {
    // history unavailable (sandboxed frame): fall back to treating every visit as new
  }
  fresh = true;
  return { key, fresh };
}

/** True when the current entry was reached by a new navigation rather than Back/Forward. */
export const entryIsFresh = () => fresh;
