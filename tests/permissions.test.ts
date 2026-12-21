import assert from 'node:assert/strict';
import { FEATURE_DEFAULTS, featureOn } from '../src/license/permissions';
import spec from '../src/license/permissions.json';
assert.equal(featureOn({}, 'accounts.billing'), true);                         // not mentioned -> schema default
assert.equal(featureOn({ 'accounts.billing': false }, 'accounts.billing'), false); // license says no
assert.equal(featureOn({ 'backup.export': true }, 'backup.export'), true);
assert.equal(featureOn(undefined, 'print.documents'), true);
assert.equal(spec.project.code, 'alsubhani');
assert.ok(Object.keys(FEATURE_DEFAULTS).length >= 4);
console.log('permissions tests passed');
