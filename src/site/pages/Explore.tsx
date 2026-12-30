import { mountJourney } from '../journey';
import { hallFallback, hallSrcSet } from '../dataHall';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useI18n } from '../../lib/i18n';
import { brandHref } from '../../lib/unifiedRouter';
import { tr, type PortfolioProject } from '../../content/portfolio';
import { person, pick, projects } from '../content';
import { I, type IconName } from '../icons';
import { responsive, SIZES } from '../responsive';
import { useScrollReveal } from '../shared';
import { pc } from '../private/copy';

const featured = 'the-last-shadow-of-time';
const faculty = 'physical-education-faculty';
const covers = ['/work-media/images/v43.webp', '/work-media/images/v29.webp'] as const;
function useWords() {
  const { locale } = useI18n();
  return (en: string, fa: string) => locale === 'fa' ? fa : en;
}
function FeatureName() {
  const { locale } = useI18n();
  return <>{tr(projects().find(p => p.slug === featured)?.title ?? 'The Last Shadow of Time', locale)}</>;
}

export function Entry() {
  const t = useWords();
  const { locale } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) return mountJourney(ref.current);
  }, [locale]);
  return <div className="av av-journey" ref={ref}>
    <div className="av-stage" aria-hidden="true">
      <canvas />
      <picture>
        <source type="image/webp" srcSet={hallSrcSet('aisle')} sizes="100vw" />
        <img src={hallFallback('aisle')} alt="" loading="lazy" fetchPriority="low" />
      </picture>
    </div>
    <section className="av-chapter av-first">
      <div>
        <span className="av-coordinates">{t('Architecture  /  Infrastructure','معماری  /  زیرساخت')}</span>
        <h1 dir="ltr">ARCHVANTA</h1>
        <p>{t('Architecture, data centers and urban research by MohammadAmin Sadeghi.', 'معماری، دیتاسنتر و پژوهش شهری از محمدامین صادقی.')}</p>
        <div className="av-actions">
          <a className="av-btn av-solid" href={brandHref('/guest')}>{t('Continue as guest','ادامه به‌عنوان مهمان')} <I name="arrow" /></a>
          <a className="av-btn" href={brandHref('/private',{ next:'home' })}><I name="lock" />{t('Sign in','ورود')}</a>
        </div>
        <small>{t('Sign in with an invitation to see private work.', 'برای دیدن آثار خصوصی با دعوت‌نامه وارد شوید.')}</small>
        <a href="#av-form" className="av-scroll">{t('Scroll to explore','کاوش با پیمایش')} <I name="arrow" size={16} /></a>
      </div>
    </section>
    <section className="av-chapter" id="av-form">
      <div>
        <span className="av-coordinates">{t('01  /  Architecture','۰۱  /  معماری')}</span>
        <h2>{t('From line to volume','از خط تا حجم')}</h2>
        <p>{t('In a museum or a faculty building, the section shows how light reaches a room and how people move between floors. I use drawings and models to study both.', 'در طراحی موزه یا دانشکده، مقطع نشان می‌دهد نور چطور به اتاق می‌رسد و آدم‌ها چطور میان طبقات حرکت می‌کنند. برای بررسی هر دو از نقشه و مدل استفاده می‌کنم.')}</p>
        <small>{t('Conceptual massing study','مطالعهٔ مفهومی حجم')}</small>
      </div>
    </section>
    <section className="av-chapter av-racks">
      <div>
        <span className="av-coordinates">{t('02  /  Data centers','۰۲  /  دیتاسنتر')}</span>
        <h2>{t('Inside the aisle','میان دو ردیف رک')}</h2>
        <p>{t('The space between racks has to carry air and leave room for maintenance. My data center work brings rack layouts, cooling and service routes together in BIM.', 'فاصلهٔ میان رک‌ها باید هم مسیر هوا را باز نگه دارد و هم فضای تعمیرات را فراهم کند. در طراحی دیتاسنتر، چیدمان رک‌ها، سرمایش و مسیرهای سرویس را در مدل BIM هماهنگ می‌کنم.')}</p>
        <small>{t('AI concept image · No client installation shown','تصویر مفهومی هوش مصنوعی · بدون نمایش تأسیسات کارفرما')}</small>
      </div>
    </section>
    <section className="av-chapter av-end">
      <div>
        <span className="av-coordinates">{t('03  /  FRONTIER','۰۳  /  FRONTIER')}</span>
        <h2>{t('Beyond the building','فراتر از ساختمان')}</h2>
        <p>{t('FRONTIER follows the technology inside these buildings, with news about artificial intelligence and data centers in English and Persian.', 'فرانتیر به فناوری درون این ساختمان‌ها می‌پردازد و خبرهای هوش مصنوعی و دیتاسنتر را به فارسی و انگلیسی دنبال می‌کند.')}</p>
        <div className="av-actions">
          <a className="av-btn av-solid" href={brandHref('/guest')}>{t('Enter Home','ورود به خانه')} <I name="arrow" /></a>
          <a className="av-btn" href="/frontier/">FRONTIER <I name="arrowUpRight" /></a>
        </div>
      </div>
    </section>
  </div>;
}

export function RequestProject() {
  const t = useWords();
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState('');
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const body = String(fields.get('brief')).trim() + '\n\n' + String(fields.get('reply')).trim();
    setDraft('mailto:' + person.email + '?subject=' + encodeURIComponent(t('Project request','درخواست پروژه')) + '&body=' + encodeURIComponent(body));
  }
  return <>
    <button type="button" className="av-btn" onClick={() => ref.current?.showModal()}>{t('Request a Project','درخواست پروژه')} <I name="send" /></button>
    <dialog className="av-request" aria-labelledby="av-request-title" ref={ref}
      onClose={() => { setDraft(''); ref.current?.querySelector('form')?.reset(); }}>
      <div className="av-row">
        <h2 id="av-request-title">{t('Request a Project','درخواست پروژه')}</h2>
        <button type="button" className="av-icon" aria-label={t('Close','بستن')} onClick={() => ref.current?.close()}><I name="close" /></button>
      </div>
      <p>{t('Review your brief here, then send it from your email app. This site does not store your message.', 'متن را مرور کنید و در برنامهٔ ایمیل خود بفرستید. پیام در سایت ذخیره نمی‌شود.')}</p>
      <form onSubmit={review} onChange={() => setDraft('')}>
        <label>{t('Reply email','ایمیل پاسخ')}<input type="email" autoComplete="email" dir="ltr" name="reply" required maxLength={150} /></label>
        <label>{t('Project brief','شرح پروژه')}<textarea dir="auto" rows={4} name="brief" required maxLength={600} /></label>
        {draft ? <>
          <p role="status"><I name="check" /> {t('Draft ready. Not sent yet.', 'پیش‌نویس آماده است. هنوز ارسال نشده است.')}</p>
          <a className="av-btn av-solid" href={draft}>{t('Open email app','باز کردن ایمیل')} <I name="mail" /></a>
          <a className="av-btn" href={brandHref('/contact')}>{t('Other contact options','راه‌های دیگر تماس')}</a>
        </> : <button type="submit" className="av-btn av-solid">{t('Review request','مرور درخواست')} <I name="arrow" /></button>}
      </form>
    </dialog>
  </>;
}

function category(p: PortfolioProject) {
  return p.category === 'Data Center Design' ? 'dc' : p.category === 'Urban Planning' ? 'urban' : 'architecture';
}
function normalize(s: string) {
  return s.toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\s\u200c-]/g, '');
}
const savedKey = 'archvanta:guest:stars';
function readStars(): string[] {
  try {
    const values: unknown = JSON.parse(sessionStorage.getItem(savedKey) || '[]');
    return projects().filter(p => Array.isArray(values) && values.includes(p.slug)).map(p => p.slug);
  } catch { return []; }
}
const rank = (p: PortfolioProject) => p.slug === featured ? 0 : p.slug === 'modular-data-centre' ? 1 : p.slug === faculty ? 2 : category(p) === 'urban' ? 3 : 4;

export function Explore() {
  const t = useWords();
  const { locale } = useI18n();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [list, setList] = useState(false);
  const [stars, setStars] = useState<string[] | null>(null);
  // The initial HTML is identical for all visitors. Read tab preferences only after hydration.
  useEffect(() => { setStars(readStars()); }, []);
  const saved = stars ?? [];
  const filters: [string, string, IconName][] = [
    ['all',t('All work','همهٔ آثار'),'grid'],
    ['architecture',t('Architecture','معماری'),'building'],
    ['dc',t('Data centers','دیتاسنتر'),'rack'],
    ['urban',t('Urban studies','مطالعات شهری'),'pin'],
    ['saved',t('Saved','ذخیره‌شده‌ها'),'heart'],
  ];
  const key = normalize(query);
  const results = [...projects()].sort((a,b) => rank(a) - rank(b)).filter(p => {
    if (filter === 'saved' ? !saved.includes(p.slug) : filter !== 'all' && category(p) !== filter) return false;
    return !key || [p.title, p.category, p.summary, p.slug].some(s => normalize(s).includes(key) || normalize(tr(s, 'fa')).includes(key));
  });
  function toggle(slug: string) {
    const next = saved.includes(slug) ? saved.filter(s => s !== slug) : saved.concat(slug);
    setStars(next);
    try { sessionStorage.setItem(savedKey, JSON.stringify(next)); } catch { /* In-memory selection remains available. */ }
  }
  function choose(id: string) {
    setFilter(id);
    setQuery('');
  }
  const search = t('Filter projects','جستجو در پروژه‌ها');
  return <div className="av av-dashboard">

    <div className="av-body">
      <div className="av-bar">
        <nav aria-label={t('Breadcrumb','مسیر صفحه')}><a href={brandHref('/guest')}>{t('Home','خانه')}</a> / {t('Explore','کاوش')}</nav>
        <form role="search" aria-label={search} action={brandHref('/search')} className="av-search">
          <I name="search" />
          <input type="search" name="q" id="work-query" aria-label={search} placeholder={search} value={query}
            onChange={e => {setQuery(e.target.value);setFilter('all');}} />
          <button type="submit" aria-label={t('Search entire site','جستجو در کل سایت')}><I name="arrow" /></button>
        </form>
      </div>
      {key && <a className="av-all" href={brandHref('/search',{ q: query })}>{t('Search the entire site for','جستجو در کل سایت برای')} «<bdi>{query}</bdi>»</a>}
      <section className="av-feature" aria-label={t('Featured project','پروژهٔ منتخب')}>
        <img src={covers[1]} {...responsive(covers[1],SIZES.full)} alt="" />
        <span>{t('Featured project','پروژهٔ منتخب')}</span>
        <strong className="av-title"><FeatureName /></strong>
        <div className="av-actions">
          <a className="av-btn av-solid" href={brandHref('/work/' + featured)}>{t('See the Work','مشاهدهٔ اثر')} <I name="arrow" /></a>
          <RequestProject />
        </div>
      </section>
      <div className="av-row">
        <h1>{t('Explore Work','کاوش در پروژه‌ها')}</h1>
        <span aria-live="polite">{results.length.toLocaleString(locale)}</span>
        <button type="button" className="av-icon" aria-label={t('List view','نمای فهرستی')} aria-pressed={list} onClick={() => setList(!list)}>
          <I key={String(list)} name={list ? 'grid' : 'list'} />
        </button>
      </div>
      <div className="av-filters sx-filter">
        {filters.map(([id,label,icon]) => <button type="button" key={id} className="av-btn"
          aria-pressed={filter === id} onClick={() => choose(id)}>{id !== 'all' && <I name={icon} size={16} />}{label}</button>)}
      </div>
      {!results.length && <p>{filter === 'saved' ? t('Tap a heart to save a project in this tab.', 'برای ذخیرهٔ پروژه در این تب، قلب را بزنید.') : t('No matching projects.', 'پروژه‌ای پیدا نشد.')} <button className="av-btn" type="button" onClick={() => choose('all')}>{t('Show all','همهٔ آثار')}</button></p>}
      <div className={list ? 'av-list' : 'av-grid'}>
        {results.map(p => <article key={p.slug}>
          <a data-testid="work-card" href={brandHref('/work/' + p.slug)}>
            <div className="av-photo">
              {p.cover ? <img src={p.cover.src} {...responsive(p.cover.src, SIZES.card)} alt="" loading="lazy" /> :
                <div className="av-plate"><I name="rack" size={28} />{tr(p.kicker ?? p.status,locale)}</div>}
            </div>
            <div className="av-caption">
              <h2>{tr(p.title,locale)}</h2>
              <small>{tr(p.category,locale)}{/AI-generated/i.test(p.cover?.label ?? '') && <> · <span data-testid="ai-cover">{t('AI concept image','تصویر مفهومی هوش مصنوعی')}</span></>}</small>
            </div>
          </a>
          <button type="button" className="av-save" aria-pressed={saved.includes(p.slug)}
            aria-label={t('Save ','ذخیرهٔ ') + tr(p.title,locale)} onClick={() => toggle(p.slug)}><I name="heart" /></button>
        </article>)}
      </div>
      <div className="av-links">
      <a className="av-btn" href={brandHref('/work',{view:'archive'})}>{t('Project archive','آرشیو پروژه‌ها')}</a>
      <a className="av-btn" data-testid="private-entry" href={brandHref('/private')}><I name="lock" />{pick(pc.crumb,locale)}</a>
      <a className="av-btn av-more" href={brandHref('/work',{view:'data-hall'})}><I name="rack" />{t('Inside a data hall · AI concept views','درون سالن داده · تصاویر مفهومی هوش مصنوعی')}</a>
      </div>
    </div>
  </div>;
}

export function Welcome() {
  const t = useWords();
  const { locale } = useI18n();
  useScrollReveal(locale);
  const areas: [string, string, string, IconName][] = [
    [t('Architecture','معماری'),t('A museum shaped by light and a faculty arranged around a courtyard.', 'موزه‌ای با محوریت نور و دانشکده‌ای پیرامون یک حیاط.'),brandHref('/work'),'building'],
    [t('Data centers','دیتاسنتر'),t('Rack layouts, cooling and service access, coordinated in BIM.', 'چیدمان رک‌ها، سرمایش و دسترسی برای تعمیرات با هماهنگی در مدل BIM.'),brandHref('/work',{view:'data-hall'}),'rack'],
    [t('Urban studies','مطالعات شهری'),t('Reading Ramsar from the Caspian coast to the mountains through GIS.', 'شناخت رامسر از ساحل خزر تا ارتفاعات با تحلیل داده‌های مکانی.'),brandHref('/work/ramsar-urban-baseline-study'),'pin'],
  ];
  return <div className="av av-home">
    <section className="av-lead">
      <div>
        <span className="av-label" dir="ltr">ARCHVANTA</span>
        <h1>{t('Architecture and infrastructure','معماری و زیرساخت')}</h1>
        <p>{t('I’m MohammadAmin Sadeghi, an architectural designer in Tehran. ARCHVANTA brings together my design work, technical drawings and urban research.', 'من محمدامین صادقی، طراح معماری در تهران هستم. آرک‌ونتا مجموعه‌ای از پروژه‌های طراحی، نقشه‌های فنی و پژوهش‌های شهری من است.')}</p>
        <div className="av-actions">
          <a className="av-btn av-solid" href={brandHref('/work')}>{t('See the Work','مشاهدهٔ پروژه‌ها')} <I name="arrow" /></a>
          <RequestProject />
        </div>
      </div>
      <figure>
        <img src={covers[1]} {...responsive(covers[1], SIZES.half)} alt="" fetchPriority="high" />
        <figcaption><FeatureName /></figcaption>
      </figure>
    </section>
    <div className="av-editorial">
      <div className="sx-reveal">
        <h2>{t('Fields of practice','زمینه‌های فعالیت')}</h2>
        {areas.map(([label,desc,href,icon]) => <a key={label} href={href}>
          <I name={icon} /><div><h3>{label}</h3><p>{desc}</p></div><I name="arrow" />
        </a>)}
      </div>
      <div className="sx-reveal">
        <a className="av-author" href={brandHref('/about')}>
          <img src={person.portrait} {...responsive(person.portrait, SIZES.thumb)} alt="" loading="lazy" />
          <div><h2>{pick(person.name,locale)}</h2><p>{pick(person.role,locale)}</p></div><I name="arrow" />
        </a>
        <a href={brandHref('/studio')}><I name="layers" /><span>{t('Inside the studio','در استودیو')}</span><I name="arrow" /></a>
        <a href="/frontier/"><I name="news" /><div><h2 dir="ltr">FRONTIER</h2>
          <p>{t('A bilingual news desk for AI, data centers and technology.', 'خبرهای هوش مصنوعی، دیتاسنتر و فناوری به فارسی و انگلیسی.')}</p></div><I name="arrowUpRight" /></a>
      </div>
    </div>
  </div>;
}
