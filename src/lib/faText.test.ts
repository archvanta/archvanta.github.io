import { describe, expect, it } from 'vitest';
import { faDigits, formatFa, formatNum, formatYear, joinList, localizeText } from './faText';

describe('Persian text helpers', () => {
  it('converts digits', () => {
    expect(faDigits('Sheets 15 · 2026')).toBe('Sheets ۱۵ · ۲۰۲۶');
    expect(formatYear(2026, 'fa')).toBe('۲۰۲۶');
    expect(formatYear(2026, 'en')).toBe('2026');
    expect(formatNum(1234, 'en')).toBe('1,234');
    expect(formatNum(10, 'fa')).toBe('۱۰');
  });

  it('uses the Persian comma between Persian words only', () => {
    expect(joinList(['برش', 'آخرین سایه‌ی زمان'], 'fa')).toBe('برش، آخرین سایه‌ی زمان');
    expect(joinList(['Section', 'The Last Shadow'], 'en')).toBe('Section, The Last Shadow');
    expect(formatFa('برش, آخرین سایه')).toBe('برش، آخرین سایه');
    expect(formatFa('چرا ?')).toBe('چرا؟');
    expect(localizeText('Revit, AutoCAD', 'fa')).toBe('Revit, AutoCAD');
    expect(localizeText('a, 1', 'en')).toBe('a, 1');
  });
});
