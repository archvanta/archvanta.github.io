import { portfolio, tr, type PortfolioProject } from '../content/portfolio';
import type { Locale } from '../lib/types';
import { sheets, type L } from './content';

/** One picture in a featured card. Plans and slides are shown whole on a mat (`contain`). */
export interface Scene {
  src: string;
  alt: L;
  w: number;
  h: number;
  fit: 'cover' | 'contain';
}

export interface Featured {
  slug: string;
  project: PortfolioProject;
  scenes: Scene[];
}

const t = (en: string, fa: string): L => ({ en, fa });

/**
 * The three home-page selections, by slug. Every picture belongs to the project it is listed under
 * (no borrowed imagery) and is already published in that project's own record.
 */
const PICKS: Record<string, Scene[]> = {
  'the-last-shadow-of-time': [
    { src: '/work-media/images/v29.webp', alt: t('The museum seen from the plaza', 'موزه از سمت میدان'), w: 1500, h: 894, fit: 'cover' },
    { src: '/work-media/images/v31.webp', alt: t('The fin colonnade along the glazed face', 'ردیف ستون‌های تیغه‌ای کنار نمای شیشه‌ای'), w: 1445, h: 1066, fit: 'cover' },
    { src: '/work-media/images/v38.webp', alt: t('Section through the central void', 'برش از میان حیاط مرکزی'), w: 1500, h: 478, fit: 'contain' },
    { src: '/work-media/images/ls-exploded.webp', alt: t('Exploded diagram: kinetic façade skin over the main volume (AI-generated concept visual)', 'دیاگرام انفجاری: پوستهٔ متحرک نما روی حجم اصلی (تصویر مفهومی ساخته‌شده با هوش مصنوعی)'), w: 2000, h: 972, fit: 'contain' },
  ],
  'tennis-volleyball-complex': [
    { src: '/work-media/images/tv-01.webp', alt: t('Aerial from the south-east, volleyball court in front', 'نمای هوایی از جنوب‌شرق، زمین والیبال در جلو'), w: 1600, h: 1079, fit: 'cover' },
    { src: '/work-media/images/tv-02.webp', alt: t('Aerial from the south-west along the player approach', 'نمای هوایی از جنوب‌غرب در امتداد ورودی بازیکنان'), w: 1500, h: 1014, fit: 'cover' },
    { src: '/work-media/images/tv-04.webp', alt: t('Site plan', 'پلان سایت'), w: 1100, h: 1713, fit: 'contain' },
    { src: '/work-media/images/tv-05.webp', alt: t('Section A–A through both courts', 'برش A–A از میان هر دو زمین'), w: 1800, h: 332, fit: 'contain' },
  ],
  'ramsar-urban-baseline-study': [
    { src: '/work-media/images/cv-ramsar2.webp', alt: t('Hypsometry and hillshade of Ramsar county', 'هیپسومتری و سایه‌روشن شهرستان رامسر'), w: 1635, h: 1128, fit: 'cover' },
    { src: '/work-media/images/pp-ramsar-urban-baseline-study-09.webp', alt: t('Study slide: the built-up footprint between sea and mountain', 'اسلاید مطالعه: لکهٔ ساخته‌شده میان دریا و کوه'), w: 1500, h: 843, fit: 'contain' },
    { src: '/work-media/images/pp-ramsar-urban-baseline-study-14.webp', alt: t('Study slide: slope analysis', 'اسلاید مطالعه: تحلیل شیب'), w: 1500, h: 843, fit: 'contain' },
    { src: '/work-media/images/pp-ramsar-urban-baseline-study-37.webp', alt: t('Study slide: final site strategy', 'اسلاید مطالعه: راهبرد نهایی سایت'), w: 1500, h: 843, fit: 'contain' },
  ],
};

export function featured(): Featured[] {
  return Object.entries(PICKS)
    .map(([slug, scenes]) => ({ slug, scenes, project: portfolio.projects.find((p) => p.slug === slug) }))
    .filter((f): f is Featured => !!f.project);
}

export interface Stat {
  value: string;
  label: string;
  /** Shown on the resting face only; the open face keeps three. */
  restOnly?: boolean;
}

const num = (n: number, locale: Locale) => n.toLocaleString(locale === 'fa' ? 'fa-IR' : 'en-US');

/** Year, typology, tools and the project's published sheets, from the project record itself. */
export function statsFor(p: PortfolioProject, locale: Locale): Stat[] {
  const fa = locale === 'fa';
  const out: Stat[] = [];
  if (p.year) out.push({ value: fa ? num(Number(p.year), locale).replace(/٬/g, '') : p.year, label: fa ? 'سال' : 'Year' });
  out.push({ value: tr(p.category, locale), label: fa ? 'نوع' : 'Type' });
  const n = sheets().filter((s) => s.project === p.slug).length;
  const pages = p.proposal?.pages ?? 0;
  if (n) out.push({ value: num(n, locale), label: fa ? 'شیت منتشرشده' : 'Sheets online' });
  else if (pages) out.push({ value: num(pages, locale), label: fa ? 'اسلاید مطالعه' : 'Study slides' });
  const tool = (p.tools ?? [])[0];
  if (tool) out.push({ value: tr(tool, locale), label: fa ? 'ابزار اصلی' : 'Main tool', restOnly: true });
  return out.slice(0, 4);
}

/** First sentence of the project's own summary, so the card never invents a synopsis. */
export function synopsisFor(p: PortfolioProject, locale: Locale): string {
  const s = tr(p.summary, locale);
  const m = s.match(/^(.+?[.!؟?])(\s|$)/);
  return m?.[1] ?? s;
}
