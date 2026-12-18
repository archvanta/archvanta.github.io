/**
 * Glass chrome added in the liquid-glass round (2026-12-18), after the owner's references:
 *   - SearchOverlay: a full-screen frosted sheet that searches the whole site and FRONTIER as you type;
 *   - MobileTabBar: a floating glass tab bar on phones (Home, Work, Search, Feed, More);
 *   - FrontierStories: the top FRONTIER stories as glass cards, used on Home and on the Feed page;
 *   - FeedPage: one stream of the newest FRONTIER stories and the latest projects.
 * Styles are in liquid.css under "Glass chrome".
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { useData } from '../lib/dataContext';
import { useAsync } from '../lib/hooks';
import { brandHref } from '../lib/unifiedRouter';
import { localSearch } from '../content/search';
import { searchEntries, filtersFromParams } from '../lib/search';
import type { Article, Locale, SearchEntry } from '../lib/types';
import { pick } from './content';
import { tr, portfolio } from '../content/portfolio';
import { I, type IconName } from './icons';
import { PageHead } from './shared';
import { GlassLayer } from './GlassLayer';

const t = (en: string, fa: string) => ({ en, fa });
const words = {
  searchTitle: t('Search everything', 'جستجو در همه‌چیز'),
  placeholder: t('Projects, drawings, skills, FRONTIER news…', 'پروژه، نقشه، مهارت، خبرهای FRONTIER…'),
  hint: t('Start typing. Results come from this site and from FRONTIER.', 'شروع به تایپ کنید. نتیجه‌ها از همین سایت و از FRONTIER می‌آیند.'),
  site: t('On this site', 'در این سایت'),
  news: t('FRONTIER', 'FRONTIER'),
  none: t('Nothing matches yet. Try another word.', 'هنوز چیزی پیدا نشد. کلمهٔ دیگری را امتحان کنید.'),
  all: t('See every result', 'دیدن همهٔ نتیجه‌ها'),
  close: t('Close search', 'بستن جستجو'),
  try: t('Try', 'امتحان کنید'),
  home: t('Home', 'خانه'),
  work: t('Work', 'پروژه‌ها'),
  search: t('Search', 'جستجو'),
  feed: t('Feed', 'تازه‌ها'),
  more: t('More', 'بیشتر'),
  tabs: t('Sections', 'بخش‌ها'),
  frontierKicker: t('From FRONTIER', 'از FRONTIER'),
  frontierTitle: t('What matters in tech today', 'مهم‌ترین خبرهای امروز فناوری'),
  frontierBody: t(
    'FRONTIER is my news desk for AI, chips and data centres. These are its top stories right now.',
    'FRONTIER میز خبر من برای هوش مصنوعی، تراشه و دیتاسنتر است. این‌ها مهم‌ترین خبرهای آن در این لحظه‌اند.',
  ),
  frontierOpen: t('Open FRONTIER', 'باز کردن FRONTIER'),
  frontierEmpty: t('FRONTIER could not be reached just now.', 'الان به FRONTIER دسترسی نبود.'),
  feedTitle: t('Feed', 'تازه‌ها'),
  feedBody: t(
    'Everything new in one place: the latest FRONTIER stories and my most recent projects.',
    'همهٔ تازه‌ها یک‌جا: آخرین خبرهای FRONTIER و تازه‌ترین پروژه‌هایم.',
  ),
  feedProjects: t('Latest projects', 'تازه‌ترین پروژه‌ها'),
};
const suggestions = ['data center', 'BIM', 'Revit', 'ECHORA', 'FRONTIER'];

export const storyHref = (day: string, id: string) => `/frontier/#/story/${day}/${id}`;
const fmtDay = (day: string, locale: Locale) => {
  const d = new Date(`${day}T12:00:00Z`);
  return Number.isNaN(d.valueOf()) ? day : d.toLocaleDateString(locale === 'fa' ? 'fa-IR' : 'en-GB', { day: 'numeric', month: 'short' });
};

/* ---------- Opening the search sheet from anywhere ---------- */

const OPEN_EVENT = 'lg:search';
export const openSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

export function SearchOverlay() {
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const data = useData();

  useEffect(() => {
    const show = () => setOpen(true);
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener(OPEN_EVENT, show);
      window.removeEventListener('keydown', key);
    };
  }, []);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      requestAnimationFrame(() => input.current?.focus());
    }
    if (!open && d.open) d.close();
  }, [open]);

  // The FRONTIER index loads on first open only.
  const news = useAsync(() => (open ? data.searchIndex() : Promise.resolve(null)), [data, open]);
  const query = q.trim();
  const local = useMemo(() => (query ? localSearch(query, locale).slice(0, 6) : []), [query, locale]);
  const stories: SearchEntry[] =
    query && news.status === 'ready' && news.data ? searchEntries(news.data.entries, filtersFromParams(new URLSearchParams({ q: query }))).slice(0, 5) : [];

  return (
    <dialog ref={dialog} className="lg-search" aria-label={pick(words.searchTitle, locale)} onClose={() => setOpen(false)}>
      <div className="lg-search-sheet">
        <div className="lg-search-top">
          <h2>{pick(words.searchTitle, locale)}</h2>
          <button type="button" className="sx-icon-btn" onClick={() => setOpen(false)} aria-label={pick(words.close, locale)}>
            <I name="close" />
          </button>
        </div>
        <form
          className="lg-search-field"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (query) window.location.href = brandHref('/search', { q: query });
          }}
        >
          <I name="search" />
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={pick(words.placeholder, locale)}
            aria-label={pick(words.searchTitle, locale)}
            autoComplete="off"
            enterKeyHint="search"
          />
          <kbd aria-hidden="true">Esc</kbd>
        </form>
        {!query ? (
          <div className="lg-search-empty">
            <p>{pick(words.hint, locale)}</p>
            <div className="lg-chips" aria-label={pick(words.try, locale)}>
              {suggestions.map((s) => (
                <button key={s} type="button" className="lg-chip" onClick={() => setQ(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="lg-search-results" aria-live="polite">
            {local.length > 0 && (
              <section>
                <h3>{pick(words.site, locale)}</h3>
                <ul>
                  {local.map((x) => (
                    <li key={x.href}>
                      <a href={x.href} onClick={() => setOpen(false)}>
                        <strong>{x.title}</strong>
                        <span>{x.description}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {stories.length > 0 && (
              <section>
                <h3>{pick(words.news, locale)}</h3>
                <ul>
                  {stories.map((a) => (
                    <li key={a.id}>
                      <a href={storyHref(a.d, a.id)} dir="auto">
                        <strong>{locale === 'fa' && a.tf ? a.tf : a.t}</strong>
                        <span>
                          {a.sn} · {fmtDay(a.d, locale)}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {!local.length && !stories.length && news.status !== 'loading' && <p className="lg-search-none">{pick(words.none, locale)}</p>}
            <a className="sx-link lg-search-all" href={brandHref('/search', { q: query })}>
              {pick(words.all, locale)} <I name="arrow" className="sx-flip" size={16} />
            </a>
          </div>
        )}
      </div>
    </dialog>
  );
}

/* ---------- Phone tab bar ---------- */

export type TabKey = 'home' | 'work' | 'feed' | null;

export function MobileTabBar({ active, onMore, moreOpen }: { active: TabKey; onMore: () => void; moreOpen: boolean }) {
  const { locale } = useI18n();
  const tab = (key: Exclude<TabKey, null>, href: string, icon: IconName) => (
    <a href={href} className="lg-tab" aria-current={active === key ? 'page' : undefined}>
      <I name={icon} />
      <span>{pick(words[key], locale)}</span>
    </a>
  );
  return (
    <nav className="lg-tabbar" aria-label={pick(words.tabs, locale)}>
      {tab('home', brandHref('/'), 'home')}
      {tab('work', brandHref('/work'), 'grid')}
      <button type="button" className="lg-tab lg-tab--search" onClick={openSearch}>
        <I name="search" />
        <span>{pick(words.search, locale)}</span>
      </button>
      {tab('feed', brandHref('/feed'), 'feed')}
      <button type="button" className="lg-tab" onClick={onMore} aria-haspopup="dialog" aria-expanded={moreOpen}>
        <I name="settings" />
        <span>{pick(words.more, locale)}</span>
      </button>
    </nav>
  );
}

/* ---------- FRONTIER stories ---------- */

type Story = { id: string; day: string; title: string; excerpt: string; source: string };

function toStory(a: Article, locale: Locale): Story {
  const tr = a.tr?.[locale];
  return { id: a.id, day: a.day, title: tr?.title || a.title, excerpt: tr?.excerpt || a.excerpt, source: a.sourceName };
}

function useTopStories(count: number) {
  const { locale } = useI18n();
  const data = useData();
  const picks = useAsync(() => data.picks(), [data]);
  const stories: Story[] =
    picks.status === 'ready' && picks.data
      ? (picks.data.windows.daily?.picks.length ? picks.data.windows.daily.picks : picks.data.windows.weekly?.picks ?? [])
          .slice(0, count)
          .map((p) => toStory(p.article, locale))
      : [];
  return { stories, status: picks.status };
}

export function FrontierStories({ count = 2, head = true }: { count?: number; head?: boolean }) {
  const { locale } = useI18n();
  const { stories, status } = useTopStories(count);
  return (
    <section className="lg-frontier sx-wrap" aria-labelledby="lg-frontier-title">
      {head && (
        <div className="lg-frontier-head">
          <p className="lg-kicker">{pick(words.frontierKicker, locale)}</p>
          <h2 id="lg-frontier-title">{pick(words.frontierTitle, locale)}</h2>
          <p>{pick(words.frontierBody, locale)}</p>
          <a className="sx-btn" href="/frontier/"><GlassLayer />
            {pick(words.frontierOpen, locale)} <I name="arrow" className="sx-flip" />
          </a>
        </div>
      )}
      {!head && <h2 id="lg-frontier-title" className="sx-visually-hidden">FRONTIER</h2>}
      <ol className="lg-stories" data-count={count}>
        {status === 'loading' &&
          Array.from({ length: count }, (_, i) => (
            <li key={i} className="lg-story lg-story--wait" aria-hidden="true">
              <span />
              <span />
              <span />
            </li>
          ))}
        {status !== 'loading' && !stories.length && <li className="lg-story lg-story--none">{pick(words.frontierEmpty, locale)}</li>}
        {stories.map((s, i) => (
          <li key={s.id} className="lg-story" data-lead={i === 0 ? 'true' : undefined}>
            <a href={storyHref(s.day, s.id)}>
              <span className="lg-story-meta">
                <span className="lg-dots-num">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  {s.source} · {fmtDay(s.day, locale)}
                </span>
              </span>
              <strong dir="auto">{s.title}</strong>
              {s.excerpt && <span className="lg-story-excerpt" dir="auto">{s.excerpt}</span>}
              <span className="lg-story-go" aria-hidden="true">
                <I name="arrow" className="sx-flip" size={18} />
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- Feed page ---------- */

export function FeedPage() {
  const { locale } = useI18n();
  return (
    <div className="sx-wrap lg-feed">
      <PageHead title={words.feedTitle} body={words.feedBody} />
      <FrontierStories count={6} head={false} />
      <section className="lg-feed-projects" aria-labelledby="lg-feed-projects">
        <h2 id="lg-feed-projects">{pick(words.feedProjects, locale)}</h2>
        <ul>
          {portfolio.projects.slice(0, 6).map((p) => (
            <li key={p.slug}>
              <a href={brandHref(`/work/${p.slug}`)}>
                <strong>{tr(p.title, locale)}</strong>
                <span>
                  {tr(p.category, locale)}
                  {p.year ? ` · ${p.year}` : ''}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
