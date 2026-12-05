import test from 'node:test';
import assert from 'node:assert/strict';
import { compareNativeVersions, parseNativeVersion, getAndroidVersionCode, isApkUpdateAvailable } from '../src/version-utils.js';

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

test('maps historical and reindexed version names to monotonic Android build codes', () => {
  assert.equal(getAndroidVersionCode('1.3.12'), 1003012);
  assert.equal(getAndroidVersionCode('1.3.14'), 1003014);
  assert.equal(getAndroidVersionCode('0.24.16'), 10024016);
  assert.equal(getAndroidVersionCode('0.25.0'), 10025000);
  assert.equal(getAndroidVersionCode('1.4.0'), 21004000);
});

test('APK update availability follows Android build code across the version reindex', () => {
  assert.equal(isApkUpdateAvailable('0.24.16', '1003012', '1.3.12'), true);
  assert.equal(isApkUpdateAvailable('1.3.12', '10024016', '0.24.16'), false);
  assert.equal(isApkUpdateAvailable('0.24.17', '10024016', '0.24.16'), true);
  assert.equal(isApkUpdateAvailable('0.25.0', '10024999', '0.24.999'), true);
  assert.equal(isApkUpdateAvailable('1.4.0', '10025000', '0.25.0'), true);
});

test('falls back to semantic version comparison when Android build metadata is unavailable', () => {
  assert.equal(isApkUpdateAvailable('1.3.13', '', '1.3.12'), true);
  assert.equal(isApkUpdateAvailable('1.3.11', 'unknown', '1.3.12'), false);
});

test('rejects version values outside the Android versionCode mapping range', () => {
  assert.throws(() => getAndroidVersionCode('0.1000.0'), RangeError);
});
