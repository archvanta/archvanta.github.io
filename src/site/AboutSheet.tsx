import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { brandHref } from '../lib/unifiedRouter';
import { pick, type L } from './content';
import { I } from './icons';

const t = (en: string, fa: string): L => ({ en, fa });

/** Copy of Sheet A-02, from the poster Amin supplied (references/04-about-amin.png). */
export const sheetCopy = {
  label: t('Sheet A-02, how I work', 'شیت A-02، روش کار من'),
  status: t('Confirmed / open', 'تأییدشده / نیازمند بررسی'),
  head1: t('nothing', 'هیچ‌چیز را'),
  head2: t('assumed', 'فرض نمی‌کنم'),
  stamp: t('Confirmed vs open', 'تأییدشده یا باز'),
  para: {
    before: t(
      'My work includes data centers and plant rooms, where a single wrong dimension can affect the entire layout. I mark what I can verify and ',
      'در طراحی دیتاسنتر و اتاق‌های تأسیسات، یک اندازهٔ اشتباه می‌تواند کل چیدمان را تغییر دهد. روی نقشه مشخص می‌کنم کدام اطلاعات تأیید شده‌اند و ',
    ),
    mark: t('flag what still needs checking', 'کدام موارد هنوز به بررسی نیاز دارند'),
    after: t('. The drawing makes that distinction clear.', '.'),
  },
  lines: {
    en: ['Every line is either', 'confirmed,', 'or it is', 'marked open.'],
    fa: ['هر خط', 'یا تأیید شده است', 'یا مشخص کرده‌ام', 'که هنوز به بررسی نیاز دارد.'],
  } as Record<'en' | 'fa', string[]>,
  city: t('Tehran', 'تهران'),
  portraitAlt: t(
    'MohammadAmin Sadeghi in profile, facing right, printed as orange and charcoal halftone dots.',
    'محمدامین صادقی از نیم‌رخ، رو به راست، چاپ‌شده با نقطه‌های هافتون نارنجی و زغالی.',
  ),
  original: t('View original sheet', 'دیدن شیت اصلی'),
  originalTitle: t('Sheet A-02, the original poster', 'شیت A-02، پوستر اصلی'),
  originalAlt: t(
    'The original poster: on warm paper, a halftone portrait of MohammadAmin Sadeghi facing right; the words “nothing assumed” in heavy orange type; a black label “confirmed vs open”; a paragraph about working in technical spaces; the statement “Every line is either confirmed, or it is marked open.”; Tehran.',
    'پوستر اصلی: روی کاغذ کرم، پرترهٔ هافتون محمدامین صادقی رو به راست؛ عبارت «nothing assumed» با حروف درشت نارنجی؛ برچسب مشکی «confirmed vs open»؛ یک بند دربارهٔ کار در فضاهای فنی؛ جملهٔ «هر خط یا تأیید شده است یا علامت باز دارد»؛ تهران.',
  ),
  close: t('Close the original sheet', 'بستن شیت اصلی'),
  crumb: t('About', 'درباره من'),
};

function OriginalSheet({ onClose }: { onClose: () => void }) {
  const { locale } = useI18n();
  const d = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = d.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog ref={d} className="sx-lightbox sx-a02-original" onClose={onClose} aria-label={pick(sheetCopy.originalTitle, locale)}>
      <div className="sx-lightbox-in">
        <div className="sx-lightbox-bar">
          <span className="sx-mono sx-fa-ok">{pick(sheetCopy.originalTitle, locale)}</span>
          <button type="button" className="sx-icon-btn" onClick={() => d.current?.close()} aria-label={pick(sheetCopy.close, locale)} autoFocus>
            <I name="close" />
          </button>
        </div>
        <figure>
          <img src="/images/about/amin-sheet-a02.png" alt={pick(sheetCopy.originalAlt, locale)} width={1182} height={742} />
        </figure>
        <figcaption>
          <a className="sx-link" href="/images/about/amin-sheet-a02.png" target="_blank" rel="noopener noreferrer">1182 × 742 PNG</a>
        </figcaption>
      </div>
    </dialog>
  );
}

/**
 * About cover, built as a live architectural sheet from the supplied A-02 poster: real text, and a
 * halftone print of Amin's studio portrait (scripts/portrait-halftone.py) in a light and a dark ink.
 * The portrait stays on the physical left in both languages so the gaze always points into the sheet.
 */
export function AboutMethodSheet() {
  const { locale } = useI18n();
  const [orig, setOrig] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const s = sheetCopy;
  const lines = s.lines[locale];
  return (
    <section className="sx-a02-wrap sx-wrap" aria-labelledby="sx-a02-title">
      <nav className="sx-crumbs sx-mono sx-fa-ok" aria-label={locale === 'fa' ? 'مسیر' : 'Breadcrumb'}>
        <a href={brandHref('/')}>ARCHVANTA</a>
        <span aria-hidden="true">/</span>
        <span>{pick(s.crumb, locale)}</span>
      </nav>
      <div className="sx-a02" data-testid="about-sheet" dir="ltr">
        <p className="sx-a02-tag sx-a02-tag--label" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          {locale === 'fa' ? <>شیت <bdi>A-02</bdi>، روش کار من</> : pick(s.label, locale)}
        </p>
        <p className="sx-a02-tag sx-a02-tag--status" dir={locale === 'fa' ? 'rtl' : 'ltr'}>{pick(s.status, locale)}</p>
        <h1 id="sx-a02-title" className="sx-a02-head" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          <span className="sx-visually-hidden">{locale === 'fa' ? 'درباره من: ' : 'About me: '}</span>
          <span>{pick(s.head1, locale)}</span>
          <span>{pick(s.head2, locale)}</span>
        </h1>
        <span className="sx-a02-stamp" dir={locale === 'fa' ? 'rtl' : 'ltr'}>{pick(s.stamp, locale)}</span>
        <figure className="sx-a02-portrait">
          <img className="sx-ht-light" src="/images/about/amin-halftone-light.webp" alt={pick(s.portraitAlt, locale)} width={1400} height={1460} fetchPriority="high" decoding="async" />
          <img className="sx-ht-dark" src="/images/about/amin-halftone-dark.webp" alt={pick(s.portraitAlt, locale)} width={1400} height={1460} decoding="async" />
        </figure>
        <p className="sx-a02-para" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          {pick(s.para.before, locale)}
          <mark>{pick(s.para.mark, locale)}</mark>
          {pick(s.para.after, locale)}
        </p>
        <p className="sx-a02-lines" dir={locale === 'fa' ? 'rtl' : 'ltr'}>
          {lines.map((l, i) => (
            <span key={l} className={i === lines.length - 1 ? 'is-last' : undefined}>{l}</span>
          ))}
        </p>
        <p className="sx-a02-city" dir={locale === 'fa' ? 'rtl' : 'ltr'}>{pick(s.city, locale)}</p>
      </div>
      <p className="sx-a02-tools">
        <button ref={opener} type="button" className="sx-link sx-link-btn" onClick={() => setOrig(true)} data-testid="original-sheet">
          {pick(s.original, locale)}
        </button>
      </p>
      {orig && (
        <OriginalSheet
          onClose={() => {
            setOrig(false);
            opener.current?.focus();
          }}
        />
      )}
    </section>
  );
}
