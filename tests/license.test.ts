import assert from 'node:assert/strict';
import { buildPayload, generateKeyPair, signLicense, verifyLicense, formatAppDeviceId } from '../src/license/licenseCore';

const kp = generateKeyPair();
const other = generateKeyPair();
const DEV = 'AAAA-BBBB-CCCC-DDDD-EEEE';
const mk = (project = 'darzihub', expiry: any = { days: 30 }, now?: Date) =>
  signLicense(buildPayload({ machineId: DEV, clientName: 'Test Tailor', planName: 'Pro', maxUsers: 1, features: {}, expiry, idFormat: 'hex20', project: { code: project, legacy: false }, now }), kp.privateKeyHex);
const v = (lic: string, o: any = {}) => verifyLicense(lic, { publicKeyHex: kp.publicKeyHex, machineId: DEV, projectCode: 'darzihub', ...o });

// valid
let r = v(mk()); assert.equal(r.ok, true);
// lifetime
r = v(mk('darzihub', 'lifetime')); assert.equal(r.ok && r.daysLeft, null);
// wrong key
assert.deepEqual(verifyLicense(mk(), { publicKeyHex: other.publicKeyHex, machineId: DEV, projectCode: 'darzihub' }), { ok: false, reason: 'signature' });
// other device
assert.deepEqual(v(mk(), { machineId: '1111-2222-3333-4444-5555' }), { ok: false, reason: 'machine' });
// other project
assert.deepEqual(v(mk('bpjourney')), { ok: false, reason: 'project' });
// expired
assert.deepEqual(v(mk(), { now: Date.now() + 40 * 86400000 }), { ok: false, reason: 'expired' });
// clock rollback
assert.deepEqual(v(mk(), { lastSeen: Date.now() + 3 * 86400000 }), { ok: false, reason: 'clock' });
// tampered payload
const lic = mk(); const [h, sig] = lic.split('.');
const bad = h.slice(0, -4) + (h.endsWith('AAAA') ? 'BBBB' : 'AAAA') + '.' + sig;
assert.equal(v(bad).ok, false);
// garbage
assert.deepEqual(v('hello'), { ok: false, reason: 'format' });

console.log('license tests passed');

// ---- app-specific device IDs: same phone, different app => different ID, and a license for one app never opens another ----
const HEX = '87A9F285E2DF1234ABCD';
assert.equal(formatAppDeviceId('RetailXPOS', HEX), 'RetailXPOS-87A9-F285-E2DF');
assert.notEqual(formatAppDeviceId('DarziHub', HEX), formatAppDeviceId('RetailXPOS', HEX));
assert.throws(() => formatAppDeviceId('Retail X', HEX));
assert.throws(() => formatAppDeviceId('RetailXPOS', 'ABC'));
{
  const idA = 'DarziHub-87A9-F285-E2DF', idB = 'RetailXPOS-87A9-F285-E2DF';
  const licA = signLicense(buildPayload({ machineId: idA, clientName: 'C', planName: 'Pro', maxUsers: 1, features: {}, expiry: { days: 30 }, idFormat: 'any', project: { code: 'darzihub', legacy: false } }), kp.privateKeyHex);
  assert.equal(verifyLicense(licA, { publicKeyHex: kp.publicKeyHex, machineId: idA, projectCode: 'darzihub' }).ok, true);
  assert.deepEqual(verifyLicense(licA, { publicKeyHex: kp.publicKeyHex, machineId: idB, projectCode: 'darzihub' }), { ok: false, reason: 'machine' });
  assert.equal(verifyLicense(licA, { publicKeyHex: kp.publicKeyHex, machineId: idA.toLowerCase(), projectCode: 'darzihub' }).ok, true);
}
console.log('license device-id tests passed');
