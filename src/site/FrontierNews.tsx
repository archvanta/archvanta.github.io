import { useData } from '../lib/dataContext';
import { useAsync } from '../lib/hooks';
import { useI18n } from '../lib/i18n';
import { displayExcerpt, displayTitle } from '../lib/article';
import { relativeTime } from '../lib/dates';
import { frontierUrl, FRONTIER_HOME } from '../lib/frontierLink';
import { genuineImage } from '../lib/heroStories';
import { resolveImageUrl } from '../components/StoryImage';
import type { Article, Locale } from '../lib/types';
import { pick, type L } from './content';
import { Arrow, SecHead } from './shared';

/** How many FRONTIER stories Home shows: one lead and three in a list. */
export const NEWS_COUNT = 4;

const t = (en: string, fa: string): L => ({ en, fa });
const copy = {
  label: t('Live · FRONTIER', 'زنده · FRONTIER'),
  title: t('Latest from FRONTIER', 'تازه‌ترین‌ها از FRONTIER'),
  intro: t(
    'FRONTIER is my bilingual technology-news site. These are today’s top-ranked and newest stories, straight from its feed.',
    'FRONTIER سایت خبری دوزبانهٔ فناوری من است. این‌ها مهم‌ترین و تازه‌ترین خبرهای امروز هستند، مستقیم از خوراک آن.',
  ),
  open: t('Open FRONTIER', 'باز کردن FRONTIER'),
  machine: t('machine translation', 'ترجمهٔ ماشینی'),
  failed: t('The latest stories could not be loaded right now.', 'خبرهای تازه الان بارگیری نشدند.'),
};

interface NewsData {
  stories: Article[];
}

/** Today's ranked picks first, then the newest stories, all from data FRONTIER already published. Nothing is invented. */
async function loadNews(data: ReturnType<typeof useData>): Promise<NewsData> {
  const [meta, picks] = await Promise.all([data.meta(), data.picks().catch(() => null)]);
  const day = meta?.latestDay ? await data.day(meta.latestDay) : null;
  const newest = (day?.articles ?? []).slice().sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const ranked = (picks?.windows.daily.picks ?? []).slice().sort((a, b) => a.rank - b.rank).map((p) => p.article);
  const seen = new Set<string>();
  const ordered = [...ranked, ...newest].filter((a) => !seen.has(a.id) && !!seen.add(a.id));
  // The lead is the most important story that has its own picture; the list follows in rank, then time, order.
  const lead = ordered.find((a) => genuineImage(a)) ?? ordered[0];
  const rest = ordered.filter((a) => a !== lead).slice(0, NEWS_COUNT - 1);
  return { stories: lead ? [lead, ...rest] : [] };
}

function Story({ a, locale, lead }: { a: Article; locale: Locale; lead?: boolean }) {
  const title = displayTitle(a, locale);
  const excerpt = lead ? displayExcerpt(a, locale) : null;
  const img = genuineImage(a);
  const src = img ? resolveImageUrl(img.url) : null;
  return (
    <li className={lead ? 'sx-news-item sx-news-lead' : 'sx-news-item'}>
      <a href={frontierUrl(`/story/${a.day}/${a.id}`)}>
        {src && (
          <span className="sx-news-media">
            <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
          </span>
        )}
        <span className="sx-news-text">
          <span className="sx-news-meta sx-mono sx-fa-ok">
            <span lang="en" dir="ltr">{a.sourceName}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={a.publishedAt}>{relativeTime(a.publishedAt, new Date(), locale)}</time>
            {title.translated && <span className="sx-news-mt">{pick(copy.machine, locale)}</span>}
          </span>
          <strong lang={title.lang} dir={title.lang === 'fa' ? 'rtl' : 'ltr'}>{title.text}</strong>
          {excerpt?.text && <span className="sx-news-ex" lang={excerpt.lang} dir={excerpt.lang === 'fa' ? 'rtl' : 'ltr'}>{excerpt.text}</span>}
        </span>
      </a>
    </li>
  );
}

/** Home: a live strip of FRONTIER's top and newest stories, each opening on FRONTIER itself. */
export function FrontierNews() {
  const { locale } = useI18n();
  const data = useData();
  const news = useAsync(() => loadNews(data), [data]);
  const stories = news.status === 'ready' ? news.data.stories : [];
  return (
    <section className="sx-section sx-wrap sx-news" aria-labelledby="sx-news" data-testid="home-frontier">
      <SecHead
        id="sx-news"
        label={copy.label}
        title={copy.title}
        action={<a className="sx-link" href={FRONTIER_HOME}>{pick(copy.open, locale)} <Arrow /></a>}
      />
      <p className="sx-sec-intro">{pick(copy.intro, locale)}</p>
      {news.status === 'error' && <p className="sx-news-note">{pick(copy.failed, locale)}</p>}
      {news.status === 'loading' && <div className="sx-news-skeleton" aria-hidden="true" />}
      {stories.length > 0 && (
        <ul className="sx-news-grid">
          {stories.map((a, i) => <Story key={a.id} a={a} locale={locale} lead={i === 0} />)}
        </ul>
      )}
    </section>
  );
}
