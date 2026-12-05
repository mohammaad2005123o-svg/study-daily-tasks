import test from 'node:test';
import assert from 'node:assert/strict';
import { compareNativeVersions, parseNativeVersion } from '../src/version-utils.js';

test('compares Android native versionName values numerically', () => {
  assert.equal(compareNativeVersions('1.3.14', '1.3.13'), 1);
  assert.equal(compareNativeVersions('1.3.14', '1.3.14'), 0);
  assert.equal(compareNativeVersions('1.3.9', '1.3.10'), -1);
});

test('accepts a v-prefixed release tag without mixing in OTA versions', () => {
  assert.equal(compareNativeVersions('v1.3.14', '1.3.14'), 0);
  assert.deepEqual(parseNativeVersion('1.3.14'), [1, 3, 14]);
});

test('rejects missing, malformed, or incomplete native version values', () => {
  for (const value of ['', null, '0.24.2.171', '1.3', 'latest', '1.x.4']) {
    assert.throws(() => parseNativeVersion(value), TypeError);
  }
});
