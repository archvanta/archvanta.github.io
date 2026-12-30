/*
 * Runs before the page paints (loaded from <head>; CSP allows only same-origin scripts, so it is a file, not inline).
 * 1. Old addresses: the site used to keep pages after "#" (/#/work/x). Those links still work: they are moved to the
 *    real address (/work/x/), and old in-site FRONTIER addresses (/#/frontier/..., /#/story/..., /#/picks/weekly)
 *    to the standalone FRONTIER (/frontier/#/...).
 * 2. Language: /fa/... is Persian. A reader who chose Persian before (or whose browser is Persian and who never
 *    chose) is taken from an English address to the same page in Persian.
 * 3. Theme and <html lang/dir> before the first paint.
 * Tested in src/lib/appearance.test.ts.
 */
(function (w) {
  var EDITORIAL = /^(frontier|story|picks|archive|day|saved|explore|category|ai-games|data-centers|videos|ai-news|sources|signin|welcome|account|for-you|privacy)$/;

  function store(k) {
    try {
      return w.localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }

  /** Persian when the reader chose it, or never chose and the browser is Persian. */
  function wantsFa() {
    var stored = store('signal-ai:locale') || store('archvanta:language');
    if (stored === 'fa' || stored === 'en') return stored === 'fa';
    return /^fa\b/i.test((w.navigator && w.navigator.language) || '');
  }

  /** Where an address should go instead, or null to stay. */
  function target(pathname, search, hash, fa) {
    if (/^\/frontier(\/|$)/.test(pathname)) return null; // FRONTIER is another site
    var isFa = /^\/fa(\/|$)/.test(pathname);
    if (hash.indexOf('#/') === 0) {
      var raw = hash.slice(1);
      var q = raw.indexOf('?');
      var path = q < 0 ? raw : raw.slice(0, q);
      var query = q < 0 ? '' : raw.slice(q);
      var segs = path.split('/').filter(Boolean);
      var head = segs[0] || '';
      var slug = segs[1] || '';
      if (EDITORIAL.test(head)) {
        var rest = head === 'frontier' ? segs.slice(1).join('/') : segs.join('/');
        return rest || query ? '/frontier/#/' + rest + query : '/frontier/';
      }
      var out;
      if (!head || /^(home|perspective|systems|process)$/.test(head)) out = '';
      else if (head === 'projects') out = slug && slug !== 'tennis-volleyball-complex' ? 'work/' + slug : 'work';
      else if (head === 'work' && slug === 'tennis-volleyball-complex') out = 'work';
      else if (head === 'expertise' || head === 'portfolio') out = 'about';
      else if (head === 'lab' && (!slug || slug === 'obj-tennis-volleyball-complex')) out = 'ventures';
      else out = segs.join('/');
      return (isFa || fa ? '/fa/' : '/') + (out ? out + '/' : '') + query;
    }
    if (!isFa && fa) return '/fa' + pathname + search + hash;
    return null;
  }
  w.avAddressTarget = target;

  // An old "#/..." link followed from a page that is already open.
  if (w.addEventListener)
    w.addEventListener('hashchange', function () {
      var l = w.location;
      if (l.hash.indexOf('#/') !== 0) return;
      var to = target(l.pathname, l.search, l.hash, /^\/fa(\/|$)/.test(l.pathname));
      if (to) l.replace(to);
    });

  try {
    var loc = w.location;
    var next = target(loc.pathname, loc.search, loc.hash, wantsFa());
    if (next && next !== loc.pathname + loc.search + loc.hash) {
      loc.replace(next);
      return;
    }
    var root = w.document.documentElement;
    var fa = /^\/fa(\/|$)/.test(loc.pathname);
    const savedTheme = store('signal-ai:theme');
    root.dataset.theme = savedTheme === 'light' || savedTheme === 'dark'
      ? savedTheme : (window.matchMedia?.('(prefers-color-scheme: light)')?.matches ? 'light' : 'dark');
    root.lang = fa ? 'fa' : 'en';
    root.dir = fa ? 'rtl' : 'ltr';
  } catch (e) {
    /* Storage or history unavailable: the app still renders the address as it is. */
  }
})(window);
