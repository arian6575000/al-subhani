// Printable HTML for prescriptions and bills (expo-print). Every document ends with the RetailX company credit.
import type { BillRow, Patient, Payment, Settings, Visit } from '../db/types';
import { CREDIT } from './brand';
import { Fmt } from './format';
import { Lang, translate } from './i18n';

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const nl = (v: unknown) => esc(v).replace(/\n/g, '<br>');

function head(s: Settings, lang: Lang) {
  const name = lang === 'ur' && s.clinicNameUr ? s.clinicNameUr : s.clinicName;
  const meta = [s.hakimName, s.phone, s.address].filter(Boolean).map(esc).join(' · ');
  return `<div class="head"><div class="clinic">${esc(name)}</div>${meta ? `<div class="meta">${meta}</div>` : ''}</div>`;
}
const foot = (s: Settings, lang: Lang) =>
  `<div class="foot">${esc(lang === 'ur' ? s.footerUr : s.footerEn)}</div><div class="credit">Developed by ${esc(CREDIT)}</div>`;
const shell = (body: string, lang: Lang, width: string, extra = '') => `<!doctype html><html lang="${lang}" dir="${lang === 'ur' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;padding:${width === '100%' ? '28px' : '8px'};width:${width};font-family:${lang === 'ur' ? "'Noto Nastaliq Urdu','Jameel Noori Nastaleeq'," : ''}-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111;font-size:${width === '100%' ? '14px' : '12px'};line-height:${lang === 'ur' ? '2' : '1.45'}}
.head{text-align:center;border-bottom:2px solid #0E7C66;padding-bottom:8px;margin-bottom:10px}.clinic{font-size:24px;font-weight:700;color:#0E7C66}.meta{font-size:12px;color:#444}
.row{display:flex;justify-content:space-between;gap:12px;margin:4px 0}.k{color:#555}.sec{margin-top:12px;font-weight:700;color:#0E7C66}
table{width:100%;border-collapse:collapse;margin-top:6px}th,td{border-bottom:1px solid #ddd;padding:6px 4px;text-align:start;vertical-align:top}th{font-size:12px;color:#555}
.num{text-align:end;white-space:nowrap}.tot td{font-weight:700;border-bottom:0}.bal{color:#B42318;font-weight:700}
.foot{margin-top:18px;text-align:center;color:#444;font-size:12px}.credit{margin-top:6px;text-align:center;color:#777;font-size:10px}${extra}
</style></head><body>${body}</body></html>`;

export function prescriptionHtml(p: { visit: Visit; patient: Patient; settings: Settings; lang: Lang }): string {
  const { visit: v, patient: pt, settings: s, lang } = p; const t = (k: string) => translate(k, lang);
  const rows = v.items.map((i, n) => `<tr><td>${n + 1}</td><td><b>${esc(i.medicine)}</b></td><td>${esc(i.dose)}</td><td>${esc(i.frequency)}</td><td>${i.days ? `${i.days} ${esc(t('days'))}` : ''}</td><td>${esc(i.instructions)}</td></tr>`).join('');
  const body = `${head(s, lang)}
<div class="row"><div><span class="k">${esc(t('patient'))}:</span> <b>${esc(pt.name)}</b>${pt.age ? ` · ${pt.age}` : ''} · ${esc(t(`g_${pt.gender}`))}</div><div>${esc(Fmt.date(v.date, lang))}</div></div>
${pt.allergies ? `<div class="row"><div><span class="k">${esc(t('allergies'))}:</span> ${esc(pt.allergies)}</div></div>` : ''}
${v.complaint ? `<div class="sec">${esc(t('complaint'))}</div><div>${nl(v.complaint)}</div>` : ''}
${v.temperament || v.pulse ? `<div class="row"><div>${v.temperament ? `<span class="k">${esc(t('temperament'))}:</span> ${esc(t(`tm_${v.temperament}`))}` : ''}</div><div>${v.pulse ? `<span class="k">${esc(t('pulse'))}:</span> ${esc(v.pulse)}` : ''}</div></div>` : ''}
${v.diagnosis ? `<div class="sec">${esc(t('diagnosis'))}</div><div>${nl(v.diagnosis)}</div>` : ''}
${rows ? `<div class="sec">℞ ${esc(t('prescription'))}</div><table><tr><th>#</th><th>${esc(t('medicine'))}</th><th>${esc(t('dose'))}</th><th>${esc(t('frequency'))}</th><th>${esc(t('duration'))}</th><th>${esc(t('instructions'))}</th></tr>${rows}</table>` : ''}
${v.diet ? `<div class="sec">${esc(t('diet'))}</div><div>${nl(v.diet)}</div>` : ''}
${v.nextVisit ? `<div class="sec">${esc(t('nextVisit'))}: ${esc(Fmt.date(v.nextVisit, lang))}</div>` : ''}
${foot(s, lang)}`;
  return shell(body, lang, '100%');
}

export function billHtml(p: { bill: BillRow; patient: Patient; visit: Visit | null; payments: Payment[]; settings: Settings; lang: Lang; format?: Settings['receiptFormat'] }): string {
  const { bill: b, patient: pt, visit, payments, settings: s, lang } = p; const t = (k: string) => translate(k, lang);
  const format = p.format || s.receiptFormat;
  const width = format === 'thermal58' ? '58mm' : format === 'thermal80' ? '80mm' : '100%';
  const meds = (visit?.items || []).filter((i) => i.price > 0).map((i) => `<tr><td>${esc(i.medicine)}</td><td class="num">${esc(Fmt.money(i.price))}</td></tr>`).join('');
  const pays = payments.map((y) => `<tr><td>${esc(Fmt.date(y.date, lang, true))} · ${esc(t(y.method === 'online' ? 'online' : 'cash'))}</td><td class="num">${esc(Fmt.money(y.amount))}</td></tr>`).join('');
  const body = `${head(s, lang)}
<div class="row"><div><span class="k">${esc(t('bill'))}:</span> <b>${esc(b.billNumber)}</b></div><div>${esc(Fmt.date(b.date, lang))}</div></div>
<div class="row"><div><span class="k">${esc(t('patient'))}:</span> <b>${esc(pt.name)}</b></div></div>
<table><tr><td>${esc(t('consultationFee'))}</td><td class="num">${esc(Fmt.money(b.fee))}</td></tr>${meds}
${b.medicines > 0 && !meds ? `<tr><td>${esc(t('medicines'))}</td><td class="num">${esc(Fmt.money(b.medicines))}</td></tr>` : ''}
${b.discount > 0 ? `<tr><td>${esc(t('discount'))}</td><td class="num">- ${esc(Fmt.money(b.discount))}</td></tr>` : ''}
<tr class="tot"><td>${esc(t('total'))}</td><td class="num">${esc(Fmt.money(b.total))}</td></tr>
<tr><td>${esc(t('paid'))}</td><td class="num">${esc(Fmt.money(b.paid))}</td></tr>
<tr class="tot ${b.balance > 0 ? 'bal' : ''}"><td>${esc(t('balance'))}</td><td class="num">${esc(Fmt.money(b.balance))}</td></tr></table>
${pays ? `<div class="sec">${esc(t('payments'))}</div><table>${pays}</table>` : ''}
${foot(s, lang)}`;
  return shell(body, lang, width);
}
