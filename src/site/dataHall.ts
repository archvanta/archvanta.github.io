import type { L } from './content';

/**
 * Four AI-generated concept views of a data hall (Gemini images supplied by the owner, 2026-12-15).
 * They illustrate the data-center practice as a category. They are not photographs of a built
 * installation or of any client project, and they never enter project counts, the drawing room or FRONTIER.
 * Reading order 04 → 03 → 01 → 02 of the original attachments: entrance, aisle, overview, overhead.
 */
export interface HallView {
  id: 'entrance' | 'aisle' | 'overview' | 'overhead';
  /** The number of the original attachment (dc-0N.jpg). */
  original: string;
  w: number;
  h: number;
  /** object-position for cover-cropped thumbnails. */
  focal: string;
  caption: L;
  alt: L;
}

export const HALL_WIDTHS = [480, 960, 1440, 1920] as const;
export const HALL_FULL = 2336;
const base = '/images/data-hall/';
export const hallSrc = (id: HallView['id'], w: number) => `${base}${id}-${w}.webp`;
export const hallSrcSet = (id: HallView['id'], widths: readonly number[] = HALL_WIDTHS) => widths.map((w) => `${hallSrc(id, w)} ${w}w`).join(', ');
export const hallFallback = (id: HallView['id']) => `${base}${id}-960.jpg`;

export const hallViews: HallView[] = [
  {
    id: 'entrance',
    original: '04',
    w: 2336,
    h: 1752,
    focal: '50% 55%',
    caption: { en: 'The glazed entrance', fa: 'ورودی شیشه‌ای' },
    alt: {
      en: 'Glass doors frame a server aisle between black cabinets with red geometric panels.',
      fa: 'درهای شیشه‌ای در مرکز تصویر، میان دو پنل قرمز با نقش هندسی، به راهروی رک‌ها باز می‌شوند.',
    },
  },
  {
    id: 'aisle',
    original: '03',
    w: 2336,
    h: 1752,
    focal: '50% 50%',
    caption: { en: 'Between the rows', fa: 'میان ردیف‌های رک' },
    alt: {
      en: 'A grated walkway runs between two rows of dark server cabinets beneath a line of ceiling lights.',
      fa: 'راهرویی با کف مشبک بین دو ردیف رک تیره، زیر چراغ‌های خطی سقف امتداد دارد.',
    },
  },
  {
    id: 'overview',
    original: '01',
    w: 2336,
    h: 1752,
    focal: '54% 50%',
    caption: { en: 'Rack layout and circulation', fa: 'چیدمان رک‌ها و مسیرهای رفت‌وآمد' },
    alt: {
      en: 'An elevated view shows parallel rows of black cabinets and a tiled passage beside a white wall.',
      fa: 'نمایی از بالا که ردیف‌های موازی رک‌های مشکی و مسیر کنار دیوار سفید را نشان می‌دهد.',
    },
  },
  {
    id: 'overhead',
    original: '02',
    w: 2336,
    h: 1752,
    focal: '56% 40%',
    caption: { en: 'Cable routes above the racks', fa: 'مسیر کابل‌ها بالای رک‌ها' },
    alt: {
      en: 'Bundled cables follow curved metal trays over the cabinets beside a red end panel.',
      fa: 'دسته‌های کابل روی سینی‌های فلزی منحنی، بالای رک‌ها و کنار پنل قرمز انتهایی دیده می‌شوند.',
    },
  },
];

export const hallCopy = {
  heading: { en: 'Inside a data hall', fa: 'درون سالن سرور' },
  label: { en: 'AI-generated concept views', fa: 'تصاویر مفهومی ساخته‌شده با هوش مصنوعی' },
  intro: {
    en: 'Follow the aisle from the glazed entrance to the rows of cabinets, then look up at the cable trays that cross the room.',
    fa: 'از ورودی شیشه‌ای به راهروی بین رک‌ها نگاه کنید. در نماهای بعدی، چیدمان ردیف‌ها و مسیر سینی‌های کابل را بالای رک‌ها دنبال کنید.',
  },
  note: {
    en: 'Concept images made with AI to show the kind of space I plan. They are not photographs of a client project.',
    fa: 'تصاویر مفهومی ساخته‌شده با هوش مصنوعی برای نشان دادن نوع فضایی که طراحی می‌کنم؛ عکس پروژهٔ کارفرما نیستند.',
  },
  viewAll: { en: 'View all four images', fa: 'مشاهدهٔ هر چهار تصویر' },
  prev: { en: 'Previous view', fa: 'نمای قبلی' },
  next: { en: 'Next view', fa: 'نمای بعدی' },
  open: { en: 'Open full size', fa: 'نمایش در اندازهٔ کامل' },
  close: { en: 'Close viewer', fa: 'بستن نمایشگر' },
  views: { en: 'Views', fa: 'نماها' },
} satisfies Record<string, L>;

/** The work-page query that opens the sequence: #/work?view=data-hall (no second hash fragment). */
export const HALL_QUERY = { view: 'data-hall' } as const;

/** "01 / 04", in the locale's digits. */
export function position(i: number, n: number, locale: 'en' | 'fa') {
  const f = (k: number) => String(k).padStart(2, '0').replace(/\d/g, (d) => (locale === 'fa' ? '۰۱۲۳۴۵۶۷۸۹'[Number(d)]! : d));
  return `${f(i + 1)} / ${f(n)}`;
}

let selected: HallView['id'] = 'entrance';
/** The chosen view survives re-renders, locale and theme changes, and leaving and coming back. */
export const hallSelection = {
  get: () => selected,
  set: (id: HallView['id']) => {
    selected = id;
  },
};
