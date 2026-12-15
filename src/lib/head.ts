import type { Locale } from './types';
import { absoluteUrl } from './paths';
import type { PageMeta } from '../site/meta';

/**
 * Writes one page's <head>: title, description, canonical, language alternates, Open Graph, robots and JSON-LD.
 * The build's prerender step (scripts/prerender.mjs) saves exactly this, so crawlers see it without running scripts.
 */
function tag<K extends 'meta' | 'link' | 'script'>(name: K, key: string, attrs: Record<string, string>): HTMLElementTagNameMap[K] {
  let el = document.head.querySelector<HTMLElementTagNameMap[K]>(`${name}[data-head="${key}"]`);
  if (!el) {
    // Adopt the static tag from index.html when there is one, so a page never carries two.
    const legacy =
      name === 'meta' && attrs.property
        ? document.head.querySelector<HTMLElementTagNameMap[K]>(`meta[property="${attrs.property}"]:not([data-head])`)
        : name === 'meta' && attrs.name
          ? document.head.querySelector<HTMLElementTagNameMap[K]>(`meta[name="${attrs.name}"]:not([data-head])`)
          : name === 'link' && attrs.rel === 'canonical'
            ? document.head.querySelector<HTMLElementTagNameMap[K]>('link[rel="canonical"]:not([data-head])')
            : name === 'script'
              ? document.head.querySelector<HTMLElementTagNameMap[K]>('script[type="application/ld+json"]:not([data-head])')
              : null;
    el = legacy ?? document.createElement(name);
    el.setAttribute('data-head', key);
    if (!legacy) document.head.appendChild(el);
  }
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function drop(key: string) {
  document.head.querySelector(`[data-head="${key}"]`)?.remove();
}

export function applyHead(meta: PageMeta, locale: Locale): void {
  document.title = meta.title;
  const url = absoluteUrl(meta.route, locale);
  tag('meta', 'description', { name: 'description', content: meta.description });
  tag('link', 'canonical', { rel: 'canonical', href: url });
  if (meta.noindex) {
    tag('meta', 'robots', { name: 'robots', content: 'noindex,follow' });
    for (const k of ['alt-en', 'alt-fa', 'alt-x']) drop(k);
  } else {
    drop('robots');
    tag('link', 'alt-en', { rel: 'alternate', hreflang: 'en', href: absoluteUrl(meta.route, 'en') });
    tag('link', 'alt-fa', { rel: 'alternate', hreflang: 'fa', href: absoluteUrl(meta.route, 'fa') });
    tag('link', 'alt-x', { rel: 'alternate', hreflang: 'x-default', href: absoluteUrl(meta.route, 'en') });
  }
  tag('meta', 'og-title', { property: 'og:title', content: meta.title });
  tag('meta', 'og-description', { property: 'og:description', content: meta.description });
  tag('meta', 'og-url', { property: 'og:url', content: url });
  tag('meta', 'og-image', { property: 'og:image', content: meta.image });
  // The fixed 1200×630 size only describes the default share card; a project cover has its own size.
  const sized = /social-preview\.png/.test(meta.image);
  if (sized) {
    tag('meta', 'og-w', { property: 'og:image:width', content: '1200' });
    tag('meta', 'og-h', { property: 'og:image:height', content: '630' });
  } else {
    document.head.querySelectorAll('meta[property="og:image:width"],meta[property="og:image:height"]').forEach((m) => m.remove());
  }
  tag('meta', 'og-locale', { property: 'og:locale', content: locale === 'fa' ? 'fa_IR' : 'en_US' });
  if (meta.jsonLd.length) {
    const s = tag('script', 'jsonld', { type: 'application/ld+json' });
    s.textContent = JSON.stringify(meta.jsonLd.length === 1 ? meta.jsonLd[0] : meta.jsonLd);
  } else drop('jsonld');
}
