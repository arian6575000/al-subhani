// Al Subhani data layer on relational SQLite.
import type { Db } from './schema';
import { migrate } from './schema';
import {
  Bill, BillRow, DEFAULT_SETTINGS, Patient, PatientSummary, Payment, RxItem, Settings, Temperament, Visit, billTotal, rxTotal,
} from './types';
import { addDays, todayStr } from '../lib/dates';

let db: Db;
export async function initRepo(d: Db) { db = d; await migrate(d); }
export const getDb = () => db;

const num = (v: any) => Number(v) || 0;
const parseJson = <T,>(s: any, fallback: T): T => { try { return s ? JSON.parse(s) : fallback; } catch { return fallback; } };

// ---------- row mappers ----------
const toPatient = (r: any): Patient => ({
  id: r.id, name: r.name, phone: r.phone || '', gender: r.gender === 'female' || r.gender === 'other' ? r.gender : 'male',
  age: r.age == null ? null : num(r.age), address: r.address || '', allergies: r.allergies || '', chronic: r.chronic || '',
  notes: r.notes || '', createdAt: r.created_at,
});
const toItem = (r: any): RxItem => ({
  id: r.id, medicine: r.medicine, dose: r.dose || '', frequency: r.frequency || '', days: num(r.days),
  instructions: r.instructions || '', price: num(r.price),
});
const toVisit = (r: any, items: RxItem[]): Visit => ({
  id: r.id, patientId: r.patient_id, date: r.visit_date, complaint: r.complaint || '', temperament: (r.temperament || '') as Temperament,
  pulse: r.pulse || '', diagnosis: r.diagnosis || '', diet: r.diet || '', nextVisit: r.next_visit || '', notes: r.notes || '',
  createdAt: r.created_at, items,
});
const toBill = (r: any): Bill => ({
  id: r.id, billNumber: r.bill_number, patientId: r.patient_id, visitId: r.visit_id ?? null, date: r.bill_date,
  fee: num(r.fee), medicines: num(r.medicines), discount: num(r.discount), notes: r.notes || '', createdAt: r.created_at,
});
const toPayment = (r: any): Payment => ({
  id: r.id, patientId: r.patient_id, billId: r.bill_id ?? null, amount: num(r.amount), date: r.date,
  method: r.method === 'online' ? 'online' : 'cash', note: r.note || '', createdAt: r.created_at,
});
const toBillRow = (r: any): BillRow => {
  const b = toBill(r); const total = billTotal(b); const paid = num(r.paid);
  return { ...b, patientName: r.patient_name || '', total, paid, balance: total - paid };
};

const BILL_SELECT = `SELECT b.*, p.name AS patient_name,
  COALESCE((SELECT SUM(y.amount) FROM payments y WHERE y.bill_id = b.id), 0) AS paid
  FROM bills b JOIN patients p ON p.id = b.patient_id`;

export interface PatientInput { id?: number; name: string; phone?: string; gender?: Patient['gender']; age?: number | null; address?: string; allergies?: string; chronic?: string; notes?: string }
export interface VisitInput {
  id?: number; patientId: number; date: string; complaint?: string; temperament?: Temperament; pulse?: string;
  diagnosis?: string; diet?: string; nextVisit?: string; notes?: string; items: RxItem[];
}
export interface BillingInput { fee: number; discount: number; paidNow: number; method: 'cash' | 'online' }

export const Repo = {
  // ---------------- Settings ----------------
  async getSettings(): Promise<Settings> {
    const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM settings WHERE id = ?', ['main']);
    if (!row) { await db.runAsync('INSERT INTO settings (id, data) VALUES (?, ?)', ['main', JSON.stringify(DEFAULT_SETTINGS)]); return { ...DEFAULT_SETTINGS }; }
    return { ...DEFAULT_SETTINGS, ...parseJson<Partial<Settings>>(row.data, {}) };
  },
  async saveSettings(s: Settings): Promise<Settings> {
    await db.runAsync('INSERT OR REPLACE INTO settings (id, data) VALUES (?, ?)', ['main', JSON.stringify(s)]);
    return s;
  },

  // ---------------- Patients ----------------
  async listPatients(): Promise<PatientSummary[]> {
    const rows = await db.getAllAsync<any>(
      `SELECT p.*,
        COALESCE((SELECT MAX(v.visit_date) FROM visits v WHERE v.patient_id = p.id), '') AS last_visit,
        COALESCE((SELECT SUM(MAX(0, b.fee + b.medicines - b.discount)) FROM bills b WHERE b.patient_id = p.id), 0)
          - COALESCE((SELECT SUM(y.amount) FROM payments y WHERE y.patient_id = p.id), 0) AS balance
       FROM patients p ORDER BY p.name COLLATE NOCASE`);
    return rows.map((r) => ({ ...toPatient(r), lastVisit: r.last_visit || '', balance: num(r.balance) }));
  },
  async getPatient(id: number): Promise<PatientSummary | null> {
    return (await Repo.listPatients()).find((p) => p.id === id) || null;
  },
  async savePatient(p: PatientInput): Promise<number> {
    const f = [p.name.trim(), (p.phone || '').trim(), p.gender || 'male', p.age ?? null, (p.address || '').trim(), (p.allergies || '').trim(), (p.chronic || '').trim(), (p.notes || '').trim()];
    if (p.id) {
      await db.runAsync('UPDATE patients SET name=?, phone=?, gender=?, age=?, address=?, allergies=?, chronic=?, notes=? WHERE id=?', [...f, p.id]);
      return p.id;
    }
    const r = await db.runAsync('INSERT INTO patients (name, phone, gender, age, address, allergies, chronic, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?)', [...f, Date.now()]);
    return r.lastInsertRowId;
  },
  async deletePatient(id: number) { await db.runAsync('DELETE FROM patients WHERE id = ?', [id]); },

  // ---------------- Visits + prescription ----------------
  async listVisits(patientId: number): Promise<Visit[]> {
    const rows = await db.getAllAsync<any>('SELECT * FROM visits WHERE patient_id = ? ORDER BY visit_date DESC, id DESC', [patientId]);
    const out: Visit[] = [];
    for (const r of rows) out.push(toVisit(r, await Repo.visitItems(r.id)));
    return out;
  },
  async visitItems(visitId: number): Promise<RxItem[]> {
    return (await db.getAllAsync<any>('SELECT * FROM rx_items WHERE visit_id = ? ORDER BY position, id', [visitId])).map(toItem);
  },
  async getVisit(id: number): Promise<Visit | null> {
    const r = await db.getFirstAsync<any>('SELECT * FROM visits WHERE id = ?', [id]);
    return r ? toVisit(r, await Repo.visitItems(id)) : null;
  },
  async lastVisitItems(patientId: number): Promise<RxItem[]> {
    const r = await db.getFirstAsync<any>('SELECT id FROM visits v WHERE patient_id = ? AND EXISTS (SELECT 1 FROM rx_items x WHERE x.visit_id = v.id) ORDER BY visit_date DESC, id DESC LIMIT 1', [patientId]);
    return r ? Repo.visitItems(r.id) : [];
  },
  async nextBillNumber(): Promise<string> {
    const s = await Repo.getSettings();
    const y = new Date().getFullYear();
    const pre = `${(s.billPrefix || 'BILL').replace(/[%_]/g, '')}-${y}-`;
    const rows = await db.getAllAsync<{ bill_number: string }>('SELECT bill_number FROM bills WHERE bill_number LIKE ?', [pre + '%']);
    const nums = rows.map((r) => parseInt(r.bill_number.slice(pre.length), 10)).filter((n) => !isNaN(n));
    return pre + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
  },
  /** Create or update a visit with its prescription. `billing` (create only) also makes the bill and the payment received now. */
  async saveVisit(v: VisitInput, billing?: BillingInput): Promise<{ visitId: number; billId: number | null }> {
    let visitId = v.id || 0; let billId: number | null = null;
    const number = !v.id && billing ? await Repo.nextBillNumber() : '';
    await db.withTransactionAsync(async () => {
      const f = [v.date, (v.complaint || '').trim(), v.temperament || '', (v.pulse || '').trim(), (v.diagnosis || '').trim(), (v.diet || '').trim(), v.nextVisit || '', (v.notes || '').trim()];
      if (v.id) {
        await db.runAsync('UPDATE visits SET visit_date=?, complaint=?, temperament=?, pulse=?, diagnosis=?, diet=?, next_visit=?, notes=? WHERE id=?', [...f, v.id]);
        await db.runAsync('DELETE FROM rx_items WHERE visit_id = ?', [v.id]);
      } else {
        const r = await db.runAsync('INSERT INTO visits (patient_id, visit_date, complaint, temperament, pulse, diagnosis, diet, next_visit, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)', [v.patientId, ...f, Date.now()]);
        visitId = r.lastInsertRowId;
      }
      let pos = 0;
      for (const it of v.items) {
        if (!it.medicine.trim()) continue;
        await db.runAsync('INSERT INTO rx_items (visit_id, position, medicine, dose, frequency, days, instructions, price) VALUES (?,?,?,?,?,?,?,?)',
          [visitId, pos++, it.medicine.trim(), (it.dose || '').trim(), (it.frequency || '').trim(), Math.max(0, Math.round(num(it.days))), (it.instructions || '').trim(), Math.max(0, num(it.price))]);
      }
      if (!v.id && billing) {
        const b = await db.runAsync('INSERT INTO bills (bill_number, patient_id, visit_id, bill_date, fee, medicines, discount, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
          [number, v.patientId, visitId, v.date, Math.max(0, num(billing.fee)), rxTotal(v.items.filter((i) => i.medicine.trim())), Math.max(0, num(billing.discount)), '', Date.now()]);
        billId = b.lastInsertRowId;
        if (num(billing.paidNow) > 0) {
          await db.runAsync('INSERT INTO payments (patient_id, bill_id, amount, date, method, note, created_at) VALUES (?,?,?,?,?,?,?)',
            [v.patientId, billId, num(billing.paidNow), v.date, billing.method, '', Date.now()]);
        }
      }
    });
    return { visitId, billId };
  },
  async deleteVisit(id: number) { await db.runAsync('DELETE FROM visits WHERE id = ?', [id]); },

  // ---------------- Bills + payments ----------------
  async listBills(opts: { patientId?: number; outstandingOnly?: boolean } = {}): Promise<BillRow[]> {
    const rows = await db.getAllAsync<any>(`${BILL_SELECT} ${opts.patientId ? 'WHERE b.patient_id = ?' : ''} ORDER BY b.bill_date DESC, b.id DESC`, opts.patientId ? [opts.patientId] : []);
    const list = rows.map(toBillRow);
    return opts.outstandingOnly ? list.filter((b) => b.balance > 0) : list;
  },
  async getBill(id: number): Promise<BillRow | null> {
    const r = await db.getFirstAsync<any>(`${BILL_SELECT} WHERE b.id = ?`, [id]);
    return r ? toBillRow(r) : null;
  },
  async billForVisit(visitId: number): Promise<BillRow | null> {
    const r = await db.getFirstAsync<any>(`${BILL_SELECT} WHERE b.visit_id = ? ORDER BY b.id LIMIT 1`, [visitId]);
    return r ? toBillRow(r) : null;
  },
  async updateBill(id: number, f: { fee: number; discount: number; notes: string }) {
    await db.runAsync('UPDATE bills SET fee=?, discount=?, notes=? WHERE id=?', [Math.max(0, num(f.fee)), Math.max(0, num(f.discount)), (f.notes || '').trim(), id]);
  },
  async deleteBill(id: number) { await db.runAsync('DELETE FROM bills WHERE id = ?', [id]); },
  async listPayments(opts: { billId?: number; patientId?: number }): Promise<Payment[]> {
    const where = opts.billId ? 'bill_id = ?' : 'patient_id = ?';
    return (await db.getAllAsync<any>(`SELECT * FROM payments WHERE ${where} ORDER BY date DESC, id DESC`, [opts.billId || opts.patientId || 0])).map(toPayment);
  },
  async addPayment(p: { patientId: number; billId?: number | null; amount: number; date: string; method: 'cash' | 'online'; note?: string }) {
    if (!(num(p.amount) > 0)) throw new Error('amountRequired');
    await db.runAsync('INSERT INTO payments (patient_id, bill_id, amount, date, method, note, created_at) VALUES (?,?,?,?,?,?,?)',
      [p.patientId, p.billId ?? null, num(p.amount), p.date, p.method, (p.note || '').trim(), Date.now()]);
  },
  async deletePayment(id: number) { await db.runAsync('DELETE FROM payments WHERE id = ?', [id]); },

  // ---------------- Dashboard ----------------
  /** Latest visit of each patient whose follow-up date is within `days` days (overdue ones included). */
  async upcomingFollowUps(days = 7): Promise<{ visitId: number; patientId: number; name: string; phone: string; date: string }[]> {
    const rows = await db.getAllAsync<any>(
      `SELECT v.id, v.patient_id, v.next_visit, p.name, p.phone FROM visits v JOIN patients p ON p.id = v.patient_id
       WHERE v.next_visit <> '' AND v.next_visit <= ?
         AND NOT EXISTS (SELECT 1 FROM visits v2 WHERE v2.patient_id = v.patient_id AND (v2.visit_date > v.visit_date OR (v2.visit_date = v.visit_date AND v2.id > v.id)))
       ORDER BY v.next_visit, p.name COLLATE NOCASE`, [addDays(days)]);
    return rows.map((r) => ({ visitId: r.id, patientId: r.patient_id, name: r.name, phone: r.phone || '', date: r.next_visit }));
  },
  async dashboardStats() {
    const today = todayStr();
    const todayVisits = (await db.getAllAsync<any>(
      `SELECT v.id, v.patient_id, v.complaint, v.diagnosis, p.name FROM visits v JOIN patients p ON p.id = v.patient_id WHERE v.visit_date = ? ORDER BY v.id DESC`, [today]))
      .map((r) => ({ id: r.id as number, patientId: r.patient_id as number, name: r.name as string, text: (r.complaint || r.diagnosis || '') as string }));
    const income = async (from: string, to: string) =>
      num((await db.getFirstAsync<{ s: number }>('SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE date >= ? AND date <= ?', [from, to]))?.s);
    const week: { date: string; amount: number }[] = [];
    for (let i = 6; i >= 0; i--) { const d = addDays(-i); week.push({ date: d, amount: await income(d, d) }); }
    const patients = (await Repo.listPatients());
    return {
      todayVisits,
      todayIncome: week[6].amount,
      week,
      outstanding: patients.reduce((s, p) => s + Math.max(0, p.balance), 0),
      debtors: patients.filter((p) => p.balance > 0).length,
      patientCount: patients.length,
      followUps: await Repo.upcomingFollowUps(7),
    };
  },
  async monthIncome(y: number, m: number): Promise<number> {
    const pre = `${y}-${String(m + 1).padStart(2, '0')}`;
    return num((await db.getFirstAsync<{ s: number }>('SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE date >= ? AND date <= ?', [`${pre}-01`, `${pre}-31`]))?.s);
  },

  // ---------------- Maintenance ----------------
  async wipeAll() {
    await db.withTransactionAsync(async () => {
      for (const t of ['payments', 'bills', 'rx_items', 'visits', 'patients']) await db.runAsync(`DELETE FROM ${t}`);
      await db.runAsync("DELETE FROM settings WHERE id = 'main'");
    });
  },
  async markBackup() { const s = await Repo.getSettings(); s.lastBackupAt = Date.now(); await Repo.saveSettings(s); },
};
