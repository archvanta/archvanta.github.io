import type { L } from '../content';

const l = (en: string, fa: string): L => ({ en, fa });

export const shell = {
  nav: {
    work: l('Work', 'کارها'),
    drawings: l('Drawings', 'نقشه‌ها'),
    about: l('About', 'درباره'),
    frontier: l('Frontier', 'فرانتیر'),
    contact: l('Contact', 'تماس'),
  },
  skipLabel: l('Skip to content', 'پرش به محتوا'),
  homeLabel: l('Home', 'صفحه اصلی'),
  menu: l('Menu', 'منو'),
  close: l('Close menu', 'بستن منو'),
  mainNav: l('Main', 'اصلی'),
  lang: l('فا', 'EN'),
  langLabel: l('Switch language to Persian', 'تغییر زبان به انگلیسی'),
  footer: {
    place: l('Tehran, Iran', 'تهران، ایران'),
    year: l('2026', '۱۴۰۵'),
    credit: l('Drawn and built by Amin', 'طراحی و ساخته‌شده به دست امین'),
    resume: l('Résumé (PDF)', 'رزومه (PDF)'),
  },
};

export const home = {
  title: l('Amin Sadeghi | Architectural designer, Tehran', 'امین صادقی | طراح معماری، تهران'),
  hero: {
    sr: l('Amin Sadeghi, architectural designer in Tehran: plan, model, build. Spaces that work.', 'امین صادقی، طراح معماری در تهران: طرح، مدل، ساخت. فضاهایی که کار می‌کنند.'),
    stackA: [l('Plan', 'طرح'), l('Model', 'مدل'), l('Build', 'ساخت')],
    stackB: [l('Spaces', 'فضاهایی'), l('that', 'که'), l('work', 'کار می‌کنند')],
    portrait: l('Portrait of Amin Sadeghi, halftone print', 'پرتره امین صادقی، چاپ هافتون'),
    stickers: [l('Revit + BIM', 'رویت + BIM'), l('Data centers', 'دیتاسنتر'), l('Tehran', 'تهران')],
    hand: l('Correct first, then clear.', 'اول درست، بعد زیبا.'),
    role: l('Architectural designer in Tehran. Technical spaces, data centers, BIM and visualization.', 'طراح معماری در تهران. فضاهای فنی، دیتاسنتر، BIM و تجسم.'),
    seeWork: l('See the work', 'دیدن کارها'),
    write: l('Write to me', 'برایم بنویسید'),
    scroll: l('Scroll', 'ادامه'),
  },
  statement: {
    big: [l('nothing', 'حدس'), l('assumed', 'ممنوع')],
    metaTl: l('Sheet A-02, how I work', 'برگه A-02، شیوه کار'),
    metaTr: l('Confirmed / open', 'تأییدشده / باز'),
    metaBl: l('Scale 1:5', 'مقیاس ۱:۵'),
    metaBr: l('Tehran', 'تهران'),
    portrait: l('Amin Sadeghi, close crop, halftone print', 'امین صادقی، نمای نزدیک، چاپ هافتون'),
    before: l(
      'My work lives in technical spaces: data centers, plant rooms, anywhere a wrong dimension travels a long way. So every line I draw is either ',
      'کار من در فضاهای فنی می‌گذرد: دیتاسنتر، موتورخانه، جاهایی که یک عدد غلط تا آخر کار همراه می‌ماند. برای همین هر خط روی نقشه یا ',
    ),
    mark: l('confirmed or marked open', 'تأییدشده است یا صریحاً باز'),
    after: l('. The drawing says which is which, and nothing sits in between.', ' علامت خورده. نقشه می‌گوید کدام کدام است، و چیزی میانه‌ی این دو نیست.'),
    lines: [
      l('Every line is either', 'هر خط یا'),
      l('confirmed,', 'تأییدشده است،'),
      l('or it is', 'یا صریحاً'),
      l('marked open.', 'باز مانده.'),
    ],
    sticker: l('Confirmed vs open', 'تأییدشده یا باز'),
  },
  what: {
    title: l('What I do', 'کار من'),
    meta: l('Sheet A-03, four disciplines, one drawing set', 'برگه A-03، چهار حوزه، یک مجموعه نقشه'),
    rows: [
      { no: 'A-31', word: l('plan', 'نقشه'), kind: l('Architecture and planning', 'معماری و برنامه‌ریزی'), body: l('Layouts, circulation and the first honest drawings: what fits, what does not, and what it costs to change later.', 'چیدمان، مسیر حرکت و نخستین نقشه‌های صادقانه: چه چیزی جا می‌شود، چه چیزی نه، و عوض‌کردنش بعداً چقدر خرج دارد.') },
      { no: 'A-32', word: l('rooms', 'رک'), kind: l('Technical spaces', 'فضاهای فنی'), body: l('Data centers, plant and rack rooms. Clearances, cooling paths and service access drawn so the people who build them do not have to guess.', 'دیتاسنتر، موتورخانه و اتاق رک. فاصله‌ها، مسیر خنک‌کاری و دسترسی سرویس را طوری می‌کشم که سازنده مجبور به حدس نشود.') },
      { no: 'A-33', word: l('model', 'مدل'), kind: l('BIM and Revit coordination', 'هماهنگی BIM و Revit'), body: l('Models the other disciplines can really work in: clean families, named parameters, clashes found before the site finds them.', 'مدلی که بقیه‌ی رشته‌ها بتوانند در آن کار کنند: فمیلی‌های تمیز، پارامترهای نام‌دار و تداخل‌هایی که پیش از کارگاه پیدا شده‌اند.') },
      { no: 'A-34', word: l('show', 'تصویر'), kind: l('Visualization and digital tools', 'تصویرسازی و ابزار دیجیتال'), body: l('Enscape, D5, Unreal and Blender for how it looks. Small tools I write myself for how it works.', 'Enscape، D5، Unreal و Blender برای اینکه چطور دیده شود. ابزارهای کوچکی که خودم می‌نویسم برای اینکه چطور کار کند.') },
    ],
  },
  contact: {
    metaTl: l('Sheet A-05, contact', 'برگه A-05، تماس'),
    metaTr: l('Replies in English or Persian', 'پاسخ به فارسی یا انگلیسی'),
    big: [l('let’s', 'بیایید'), l('draw it.', 'بکشیمش.')],
    body: l('Have a room that has to be drawn right? Tell me what it has to do.', 'اتاقی دارید که باید درست کشیده شود؟ بگویید قرار است چه کار کند.'),
    write: l('Write to me', 'برایم بنویسید'),
    handleLabel: l('Telegram, LinkedIn', 'تلگرام، لینکدین'),
    handle: 'aminetun',
  },
};
