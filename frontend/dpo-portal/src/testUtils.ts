import en from './i18n/en.json';
import vi from './i18n/vi.json';

const dicts: Record<string, Record<string, string>> = { en, vi };

/** t() equivalent of LanguageContext for tests. */
export const makeT = (lang = 'en') => (key: string, vars?: Record<string, string | number>) => {
  let out = dicts[lang][key] ?? key;
  Object.entries(vars || {}).forEach(([k, v]) => { out = out.replace(new RegExp(`\\{\\{?${k}\\}?\\}`, 'g'), String(v)); });
  return out;
};
