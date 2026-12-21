// WhatsApp / share text builders (templates live in Settings).
import { Lang, translate } from './i18n';
import type { BillRow, Patient, Settings, Visit } from '../db/types';
import { Linking } from 'react-native';
import { Fmt, waNumber } from './format';

const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_m, k) => v[k] ?? '');
const clinic = (s: Settings, lang: Lang) => (lang === 'ur' && s.clinicNameUr ? s.clinicNameUr : s.clinicName);

export const followUpMessage = (s: Settings, lang: Lang, name: string, date: string) =>
  fill(lang === 'ur' ? s.followUpMsgUr : s.followUpMsgEn, { name, clinic: clinic(s, lang), date: Fmt.date(date, lang) });
export const dueMessage = (s: Settings, lang: Lang, name: string, balance: number) =>
  fill(lang === 'ur' ? s.dueMsgUr : s.dueMsgEn, { name, clinic: clinic(s, lang), balance: Fmt.money(balance) });

/** Opens WhatsApp with the text prefilled. Returns false when the patient has no phone / WhatsApp is unavailable. */
export async function openWhatsApp(phone: string, text: string, countryCode: string): Promise<boolean> {
  const n = waNumber(phone, countryCode);
  if (!n) return false;
  try { await Linking.openURL(`https://wa.me/${n}?text=${encodeURIComponent(text)}`); return true; } catch { return false; }
}


/** Plain-text prescription for sharing over WhatsApp. */
export function prescriptionText(visit: Visit, patient: Patient, s: Settings, lang: Lang): string {
  const t = (k: string) => translate(k, lang);
  const L: string[] = [`${clinic(s, lang)}${s.hakimName ? ` · ${s.hakimName}` : ''}`, `${t('patient')}: ${patient.name} · ${Fmt.date(visit.date, lang)}`];
  if (visit.diagnosis) L.push(`${t('diagnosis')}: ${visit.diagnosis}`);
  if (visit.items.length) {
    L.push('', `℞ ${t('prescription')}`);
    visit.items.forEach((i, n) => L.push(`${n + 1}. ${i.medicine}${[i.dose, i.frequency, i.days ? `${i.days} ${t('days')}` : '', i.instructions].filter(Boolean).length ? ` — ${[i.dose, i.frequency, i.days ? `${i.days} ${t('days')}` : '', i.instructions].filter(Boolean).join(', ')}` : ''}`));
  }
  if (visit.diet) L.push('', `${t('diet')}: ${visit.diet}`);
  if (visit.nextVisit) L.push('', `${t('nextVisit')}: ${Fmt.date(visit.nextVisit, lang)}`);
  return L.join('\n');
}

export function billText(b: BillRow, patient: Patient, s: Settings, lang: Lang): string {
  const t = (k: string) => translate(k, lang);
  return [`${clinic(s, lang)} · ${t('bill')} ${b.billNumber}`, `${t('patient')}: ${patient.name} · ${Fmt.date(b.date, lang)}`,
    `${t('total')}: ${Fmt.money(b.total)}`, `${t('paid')}: ${Fmt.money(b.paid)}`, `${t('balance')}: ${Fmt.money(b.balance)}`].join('\n');
}
