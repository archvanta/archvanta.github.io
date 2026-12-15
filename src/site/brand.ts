/** The one place the shell reads the name from. A later rename is a single edit here. */
export const brand = { nameEn: 'Amin Sadeghi', nameFa: 'امین صادقی' } as const;

export const brandName = (locale: 'en' | 'fa') => (locale === 'fa' ? brand.nameFa : brand.nameEn);

/** Lower-case form used by the header mark ("amin sadeghi"); Persian has no case. */
export const brandMark = (locale: 'en' | 'fa') => (locale === 'fa' ? brand.nameFa : brand.nameEn.toLowerCase());
