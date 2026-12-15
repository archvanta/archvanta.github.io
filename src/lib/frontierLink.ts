/**
 * FRONTIER lives in its own repository and is served at /frontier/ (archvanta/frontier). This site
 * used to carry a full copy under #/frontier/...; those addresses now hand over to the real site.
 * The hash form (/frontier/#/story/...) works on FRONTIER before and after it moves to path URLs.
 */
export const FRONTIER_HOME = '/frontier/';

/** Link to a FRONTIER page, e.g. `frontierUrl('/story/2026-12-14/abc')` → `/frontier/#/story/2026-12-14/abc`. */
export function frontierUrl(path = '/', query = ''): string {
  const clean = path.replace(/^\/+/, '');
  if (!clean && !query) return FRONTIER_HOME;
  return `${FRONTIER_HOME}#/${clean}${query ? `?${query.replace(/^\?/, '')}` : ''}`;
}

/** Where an old in-site FRONTIER address (`#/frontier/...` or a bare editorial route such as `#/picks/weekly`) goes now. */
export function frontierUrlFromHash(hash: string): string {
  const raw = hash.replace(/^#/, '') || '/';
  const [path = '/', query = ''] = raw.split('?', 2);
  const rest = path.replace(/^\/+/, '').replace(/^frontier(\/|$)/, '');
  return frontierUrl(rest, query);
}
