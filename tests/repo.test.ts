// Repo + backup round-trip against node:sqlite (same SQL as the app).
import assert from 'node:assert/strict';
import { createNodeDb } from './nodeDb';
import { initRepo, Repo } from '../src/db/repo';
import { exportAll, importAll, validateBackup } from '../src/db/backupCore';
import { todayStr, addDays } from '../src/lib/dates';

(async () => {
  await initRepo(createNodeDb());
  const s = await Repo.getSettings();
  assert.equal(s.language, 'en'); assert.equal(s.clinicName, 'Al Subhani');

  const a = await Repo.savePatient({ name: 'Ahmed Ali', phone: '0300-1234567', gender: 'male', age: 45, allergies: 'None', chronic: 'Sugar' });
  const b = await Repo.savePatient({ name: 'Fatima Bibi', gender: 'female', age: 28 });
  assert.equal((await Repo.listPatients()).length, 2);

  const today = todayStr();
  const r1 = await Repo.saveVisit({
    patientId: a, date: addDays(-10), complaint: 'Gas', temperament: 'hotWet', nextVisit: addDays(-3),
    items: [{ medicine: 'Jawarish Kamooni', dose: '1 spoon', frequency: '2x daily', days: 7, instructions: 'after meals', price: 600 }, { medicine: '', dose: '', frequency: '', days: 0, instructions: '', price: 99 }],
  }, { fee: 500, discount: 100, paidNow: 1000, method: 'cash' });
  assert.ok(r1.billId);
  let bill = (await Repo.getBill(r1.billId!))!;
  assert.equal(bill.billNumber.endsWith('-001'), true);
  assert.equal(bill.medicines, 600); // blank medicine line ignored
  assert.equal(bill.total, 1000); assert.equal(bill.paid, 1000); assert.equal(bill.balance, 0);

  // second visit, partial payment -> outstanding balance
  const r2 = await Repo.saveVisit({ patientId: a, date: today, complaint: 'Joint pain', nextVisit: addDays(5), items: [{ medicine: 'Roghan Badam', dose: '', frequency: '', days: 5, instructions: '', price: 800 }] },
    { fee: 500, discount: 0, paidNow: 300, method: 'online' });
  bill = (await Repo.getBill(r2.billId!))!;
  assert.equal(bill.balance, 1000);
  assert.equal((await Repo.getBill(r2.billId!))!.billNumber.endsWith('-002'), true);
  const pa = (await Repo.getPatient(a))!;
  assert.equal(pa.balance, 1000); assert.equal(pa.lastVisit, today);
  assert.equal((await Repo.getPatient(b))!.balance, 0);

  // follow-ups: only the latest visit of a patient counts (the -3 follow-up was superseded)
  const fu = await Repo.upcomingFollowUps(7);
  assert.equal(fu.length, 1); assert.equal(fu[0].date, addDays(5));

  await Repo.addPayment({ patientId: a, billId: r2.billId, amount: 1000, date: today, method: 'cash' });
  assert.equal((await Repo.getBill(r2.billId!))!.balance, 0);
  await assert.rejects(() => Repo.addPayment({ patientId: a, billId: r2.billId, amount: 0, date: today, method: 'cash' }), /amountRequired/);

  const st = await Repo.dashboardStats();
  assert.equal(st.todayVisits.length, 1); assert.equal(st.todayIncome, 1300); assert.equal(st.outstanding, 0); assert.equal(st.week.length, 7);
  assert.equal(st.patientCount, 2);

  // edit visit keeps its bill, replaces prescription lines
  await Repo.saveVisit({ id: r2.visitId, patientId: a, date: today, complaint: 'Joint pain 2', items: [{ medicine: 'X', dose: '', frequency: '', days: 1, instructions: '', price: 1 }] });
  assert.equal((await Repo.getVisit(r2.visitId))!.items.length, 1);
  assert.equal((await Repo.billForVisit(r2.visitId))!.id, r2.billId);
  assert.equal((await Repo.lastVisitItems(a))[0].medicine, 'X');

  // backup round trip
  const payload = await exportAll();
  assert.equal(validateBackup(payload), true); assert.equal(payload.app, 'AlSubhani');
  assert.equal(payload.data.patients.length, 2); assert.equal(payload.data.visits.length, 2); assert.equal(payload.data.payments.length, 3);
  await Repo.wipeAll();
  assert.equal((await Repo.listPatients()).length, 0);
  const res = await importAll(JSON.parse(JSON.stringify(payload)), 'replace');
  assert.deepEqual(res, { patients: 2, visits: 2 });
  assert.equal((await Repo.getPatient(a))!.name, 'Ahmed Ali');
  assert.equal((await Repo.listBills()).length, 2);
  assert.equal(validateBackup({ app: 'DarziHub', data: {} }), false);

  // deleting a patient cascades visits / bills / payments
  await Repo.deletePatient(a);
  assert.equal((await Repo.listBills()).length, 0);
  console.log('repo tests ok');
})().catch((e) => { console.error(e); process.exit(1); });
