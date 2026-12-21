import { D } from './dict';

export type Lang = 'en' | 'ur';

/** English is the default language; Urdu (Alvi Nastaleeq) is an optional switch in Settings. */
export function translate(key: string, lang: Lang): string {
  const e = D[key];
  if (!e) return key;
  return e[lang === 'ur' ? 1 : 0] || e[0];
}
export type TFn = (key: string, lang?: Lang) => string;
