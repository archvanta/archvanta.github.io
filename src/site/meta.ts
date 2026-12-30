import type { AppRoute } from '../lib/unifiedRouter';
import { pc } from './private/copy';
import type { Locale } from '../lib/types';
import { absoluteUrl, SITE_ORIGIN } from '../lib/paths';
import { tr } from '../content/portfolio';
import { copy, person, pick, projects, ventures, type L } from './content';

/** What the <head> says about one page: title, description, share image, robots and structured data. */
export interface PageMeta {
  title: string;
  description: string;
  /** Absolute URL of the share image. */
  image: string;
  /** Route of the page's one address (no language prefix, no query), e.g. `/work/x`. */
  route: string;
  noindex?: boolean;
  jsonLd: object[];
}

const DEFAULT_IMAGE = `${SITE_ORIGIN}/social-preview.png?v=5`;
const SITE: L = { en: 'ARCHVANTA', fa: 'ARCHVANTA' };

const DESCRIPTION: L = {
  en: 'Portfolio of MohammadAmin Sadeghi, architectural designer in Tehran: projects, drawings you can zoom into, BIM and 3D work, and FRONTIER, a bilingual technology-news site.',
  fa: 'پورتفولیوی محمدامین صادقی، طراح معماری در تهران: پروژه‌ها، نقشه‌هایی که می‌شود رویشان زوم کرد، کارهای BIM و سه‌بعدی، و FRONTIER، سایت خبر فناوری دوزبانه.',
};

/** Shortens text for a meta description at a word boundary (about 160 characters). */
export function clip(text: string, max = 160): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 30)).replace(/[,.،؛:\s]+$/, '')}…`;
}

const titled = (name: string, locale: Locale) => `${name} — ${pick(SITE, locale)}`;

function personLd(locale: Locale) {
  return {
    '@type': 'Person',
    '@id': `${SITE_ORIGIN}/#person`,
    name: pick(person.name, locale),
    jobTitle: pick(person.role, locale),
    address: { '@type': 'PostalAddress', addressLocality: locale === 'fa' ? 'تهران' : 'Tehran', addressCountry: 'IR' },
    url: absoluteUrl('/', locale),
    image: SITE_ORIGIN + person.portrait,
    sameAs: [person.linkedin, person.github],
  };
}

function breadcrumbs(locale: Locale, trail: [string, string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, route], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absoluteUrl(route, locale) })),
  };
}

const graph = (...nodes: object[]) => [{ '@context': 'https://schema.org', '@graph': nodes }];

type BrandRoute = Extract<AppRoute, { kind: 'brand' }>;

export function pageMeta(route: AppRoute, locale: Locale): PageMeta {
  const home: [string, string] = [pick(SITE, locale), '/'];
  if (route.kind !== 'brand') {
    return { title: titled('FRONTIER', locale), description: pick(DESCRIPTION, locale), image: DEFAULT_IMAGE, route: '/frontier', noindex: true, jsonLd: [] };
  }
  const r: BrandRoute = route;
  const simple = (name: L, path: string, body: L, extra: object[] = []): PageMeta => ({
    title: titled(pick(name, locale), locale),
    description: clip(pick(body, locale)),
    image: DEFAULT_IMAGE,
    route: path,
    jsonLd: graph(breadcrumbs(locale, [home, [pick(name, locale), path]]), ...extra),
  });
  switch (r.page) {
    case 'home':
      return {
        title: locale === 'fa' ? 'ARCHVANTA — محمدامین صادقی، طراح معماری' : 'ARCHVANTA — MohammadAmin Sadeghi, architectural designer',
        description: pick(DESCRIPTION, locale),
        image: DEFAULT_IMAGE,
        route: '/',
        jsonLd: graph(personLd(locale), {
          '@type': 'WebSite',
          '@id': `${SITE_ORIGIN}/#website`,
          name: 'ARCHVANTA',
          url: absoluteUrl('/', locale),
          inLanguage: locale,
          author: { '@id': `${SITE_ORIGIN}/#person` },
        }),
      };
    case 'guest':
      return simple({ en: 'Home', fa: 'خانه' }, '/guest', DESCRIPTION);
    case 'studio':
      return simple({ en: 'Studio', fa: 'استودیو' }, '/studio', DESCRIPTION);
    case 'work':
    case 'projects':
      return simple(copy.nav.work, '/work', copy.page.workBody);
    case 'project': {
      const pr = projects().find((p) => p.slug === r.slug);
      if (!pr) return notFound(locale);
      const name = tr(pr.title, locale);
      const path = `/work/${pr.slug}`;
      const image = pr.cover ? SITE_ORIGIN + pr.cover.src : DEFAULT_IMAGE;
      return {
        title: titled(name, locale),
        description: clip(tr(pr.summary, locale)),
        image,
        route: path,
        jsonLd: graph(
          {
            '@type': 'CreativeWork',
            name,
            description: tr(pr.summary, locale),
            url: absoluteUrl(path, locale),
            inLanguage: locale,
            ...(pr.cover ? { image } : {}),
            ...(pr.year && /^\d{4}/.test(pr.year) ? { dateCreated: pr.year.slice(0, 4) } : {}),
            about: tr(pr.category, locale),
            creator: { '@id': `${SITE_ORIGIN}/#person`, '@type': 'Person', name: pick(person.name, locale) },
          },
          breadcrumbs(locale, [home, [pick(copy.nav.work, locale), '/work'], [name, path]]),
        ),
      };
    }
    case 'drawings':
      return simple(copy.nav.drawings, '/drawings', copy.drawings.intro);
    case 'about':
    case 'portfolio':
    case 'expertise':
      return simple(copy.nav.about, '/about', copy.about.lede, [personLd(locale)]);
    case 'ventures':
    case 'lab':
      return simple(copy.nav.ventures, '/ventures', copy.ventures.intro);
    case 'venture': {
      const v = ventures.find((x) => x.slug === r.slug);
      if (!v) return simple(copy.nav.ventures, '/ventures', copy.ventures.intro);
      const path = `/ventures/${v.slug}`;
      return {
        ...simple({ en: v.name, fa: v.name }, path, v.body),
        image: v.image ? SITE_ORIGIN + v.image : DEFAULT_IMAGE,
        jsonLd: graph(breadcrumbs(locale, [home, [pick(copy.nav.ventures, locale), '/ventures'], [v.name, path]])),
      };
    }
    case 'model':
      return { ...simple(copy.nav.ventures, `/lab/${r.slug ?? ''}`, copy.ventures.intro), jsonLd: [] };
    case 'contact':
      return simple(copy.nav.contact, '/contact', copy.page.contactBody);
    case 'search':
      return { ...simple(copy.nav.search, '/search', DESCRIPTION), noindex: true, jsonLd: [] };
    case 'private':
      return { ...simple(pc.title, '/private', pc.lede), noindex: true, jsonLd: [] };
    default:
      return notFound(locale);
  }
}

function notFound(locale: Locale): PageMeta {
  return {
    title: titled(locale === 'fa' ? 'صفحه پیدا نشد' : 'Page not found', locale),
    description: pick(DESCRIPTION, locale),
    image: DEFAULT_IMAGE,
    route: '/404',
    noindex: true,
    jsonLd: [],
  };
}
