// Backup / restore. JSON: {app, version, data:{patients, visits, bills, payments, settings}}.
import { getDb, Repo } from './repo';
import { DEFAULT_SETTINGS } from './types';

const n = (v: any) => Number(v) || 0;
const s = (v: any) => (v == null ? '' : String(v));

export const BACKUP_APP = 'AlSubhani';

export async function exportAll() {
  const db = getDb();
  const [pat, vis, items, bills, pays, settings] = await Promise.all([
    db.getAllAsync<any>('SELECT * FROM patients ORDER BY id'),
    db.getAllAsync<any>('SELECT * FROM visits ORDER BY id'),
    db.getAllAsync<any>('SELECT * FROM rx_items ORDER BY visit_id, position, id'),
    db.getAllAsync<any>('SELECT * FROM bills ORDER BY id'),
    db.getAllAsync<any>('SELECT * FROM payments ORDER BY id'),
    Repo.getSettings(),
  ]);
  return {
    app: BACKUP_APP, by: 'RetailX Solution 03286575000', version: 1, exportedAt: new Date().toISOString(),
    data: {
      patients: pat.map((p) => ({ id: p.id, name: p.name, phone: p.phone, gender: p.gender, age: p.age, address: p.address, allergies: p.allergies, chronic: p.chronic, notes: p.notes, createdAt: p.created_at })),
      visits: vis.map((v) => ({
        id: v.id, patientId: v.patient_id, date: v.visit_date, complaint: v.complaint, temperament: v.temperament, pulse: v.pulse, diagnosis: v.diagnosis,
        diet: v.diet, nextVisit: v.next_visit, notes: v.notes, createdAt: v.created_at,
        items: items.filter((i) => i.visit_id === v.id).map((i) => ({ medicine: i.medicine, dose: i.dose, frequency: i.frequency, days: i.days, instructions: i.instructions, price: i.price })),
      })),
      bills: bills.map((b) => ({ id: b.id, billNumber: b.bill_number, patientId: b.patient_id, visitId: b.visit_id, date: b.bill_date, fee: b.fee, medicines: b.medicines, discount: b.discount, notes: b.notes, createdAt: b.created_at })),
      payments: pays.map((p) => ({ id: p.id, patientId: p.patient_id, billId: p.bill_id, amount: p.amount, date: p.date, method: p.method, note: p.note, createdAt: p.created_at })),
      settings: [{ id: 'main', ...settings }],
    },
  };
}

export function validateBackup(payload: any): boolean {
  return !!payload && typeof payload === 'object' && payload.app === BACKUP_APP && !!payload.data && typeof payload.data === 'object';
}

export async function importAll(payload: any, mode: 'merge' | 'replace') {
  if (!validateBackup(payload)) throw new Error('invalidBackup');
  const d = payload.data;
  const patients: any[] = d.patients || [], visits: any[] = d.visits || [], bills: any[] = d.bills || [], payments: any[] = d.payments || [], settings: any[] = d.settings || [];
  const db = getDb();
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    await db.execAsync('PRAGMA defer_foreign_keys = ON;');
    if (mode === 'replace') for (const t of ['payments', 'bills', 'rx_items', 'visits', 'patients']) await db.runAsync(`DELETE FROM ${t}`);
    for (const p of patients) {
      await db.runAsync(
        `INSERT INTO patients (id, name, phone, gender, age, address, allergies, chronic, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET name=excluded.name, phone=excluded.phone, gender=excluded.gender, age=excluded.age, address=excluded.address,
         allergies=excluded.allergies, chronic=excluded.chronic, notes=excluded.notes, created_at=excluded.created_at`,
        [n(p.id), s(p.name) || '—', s(p.phone), p.gender === 'female' || p.gender === 'other' ? p.gender : 'male', p.age == null || p.age === '' ? null : n(p.age), s(p.address), s(p.allergies), s(p.chronic), s(p.notes), n(p.createdAt) || now]);
    }
    for (const v of visits) {
      const id = n(v.id);
      await db.runAsync(
        `INSERT INTO visits (id, patient_id, visit_date, complaint, temperament, pulse, diagnosis, diet, next_visit, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET patient_id=excluded.patient_id, visit_date=excluded.visit_date, complaint=excluded.complaint, temperament=excluded.temperament,
         pulse=excluded.pulse, diagnosis=excluded.diagnosis, diet=excluded.diet, next_visit=excluded.next_visit, notes=excluded.notes, created_at=excluded.created_at`,
        [id, n(v.patientId), s(v.date), s(v.complaint), s(v.temperament), s(v.pulse), s(v.diagnosis), s(v.diet), s(v.nextVisit), s(v.notes), n(v.createdAt) || now]);
      await db.runAsync('DELETE FROM rx_items WHERE visit_id = ?', [id]);
      let pos = 0;
      for (const it of v.items || []) {
        await db.runAsync('INSERT INTO rx_items (visit_id, position, medicine, dose, frequency, days, instructions, price) VALUES (?,?,?,?,?,?,?,?)',
          [id, pos++, s(it.medicine) || '—', s(it.dose), s(it.frequency), n(it.days), s(it.instructions), n(it.price)]);
      }
    }
    for (const b of bills) {
      const id = n(b.id);
      let number = s(b.billNumber) || `BILL-${id}`;
      const clash = await db.getFirstAsync<{ id: number }>('SELECT id FROM bills WHERE bill_number = ? AND id <> ?', [number, id]);
      if (clash) number = `${number}-${id}`;
      await db.runAsync(
        `INSERT INTO bills (id, bill_number, patient_id, visit_id, bill_date, fee, medicines, discount, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET bill_number=excluded.bill_number, patient_id=excluded.patient_id, visit_id=excluded.visit_id, bill_date=excluded.bill_date,
         fee=excluded.fee, medicines=excluded.medicines, discount=excluded.discount, notes=excluded.notes, created_at=excluded.created_at`,
        [id, number, n(b.patientId), b.visitId ? n(b.visitId) : null, s(b.date), n(b.fee), n(b.medicines), n(b.discount), s(b.notes), n(b.createdAt) || now]);
    }
    for (const p of payments) {
      await db.runAsync('INSERT OR REPLACE INTO payments (id, patient_id, bill_id, amount, date, method, note, created_at) VALUES (?,?,?,?,?,?,?,?)',
        [n(p.id), n(p.patientId), p.billId ? n(p.billId) : null, n(p.amount), s(p.date), p.method === 'online' ? 'online' : 'cash', s(p.note), n(p.createdAt) || now]);
    }
    if (settings.length) {
      const { id: _id, lastBackupAt: _l, ...rest } = settings[0];
      await db.runAsync('INSERT OR REPLACE INTO settings (id, data) VALUES (?, ?)', ['main', JSON.stringify({ ...DEFAULT_SETTINGS, ...rest })]);
    }
  });
  return { patients: patients.length, visits: visits.length };
}
