import type { Locale } from './types';

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** Latin digits → Persian digits. Leaves every other character alone. */
export function faDigits(s: string): string {
  return s.replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]!);
}

/** A number in the reader's numerals: `1,234` in English, `۱٬۲۳۴` in Persian. */
export function formatNum(n: number, locale: Locale): string {
  return n.toLocaleString(locale === 'fa' ? 'fa-IR' : 'en-US');
}

/** A year or other bare number shown as text, without a thousands separator. */
export function formatYear(y: number | string, locale: Locale): string {
  const s = String(y);
  return locale === 'fa' ? faDigits(s) : s;
}

/** Joins list items with the reader's comma: `a, b` / `a، b`. */
export function joinList(items: readonly string[], locale: Locale): string {
  return items.filter(Boolean).join(locale === 'fa' ? '، ' : ', ');
}

/**
 * Persian display clean-up for UI strings: Persian digits, and Persian comma/semicolon/question
 * mark where the Latin one follows a Persian letter. Latin runs such as `GPT-5, Claude` keep theirs.
 */
export function formatFa(s: string): string {
  return faDigits(s)
    .replace(/([؀-ۿ])\s*,/g, '$1،')
    .replace(/([؀-ۿ])\s*;/g, '$1؛')
    .replace(/([؀-ۿ])\s*\?/g, '$1؟');
}

/** `formatFa` in Persian, the string unchanged in English. */
export function localizeText(s: string, locale: Locale): string {
  return locale === 'fa' ? formatFa(s) : s;
}
