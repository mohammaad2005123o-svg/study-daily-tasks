import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APK_UPDATE_CACHE_KEY,
  compareAppVersions,
  persistApkUpdateInfo,
  readCachedApkUpdateInfo,
} from '../src/app-update-state.js';

function createStorage() {
  const values = new Map();
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
    has: key => values.has(key),
  };
}

const validUpdate = {
  available: true,
  installedVersion: '1.3.14',
  latestVersion: '1.3.15',
  apkUrl: 'https://github.com/mohammaad2005123o-svg/study-daily-tasks/releases/download/v1.3.15/app-release.apk',
  sha256: 'a'.repeat(64),
};

test('compares numeric version segments rather than lexical strings', () => {
  assert.equal(compareAppVersions('1.3.15', '1.3.14'), 1);
  assert.equal(compareAppVersions('1.10.0', '1.9.99'), 1);
  assert.equal(compareAppVersions('1.3.14', '1.3.14'), 0);
  assert.equal(compareAppVersions('1.3.13', '1.3.14'), -1);
});

test('persists a newer APK and restores its badge state', () => {
  const storage = createStorage();
  const saved = persistApkUpdateInfo(validUpdate, storage);
  assert.equal(saved.available, true);
  const restored = readCachedApkUpdateInfo(storage);
  assert.equal(restored.available, true);
  assert.equal(restored.latestVersion, '1.3.15');
  assert.equal(restored.cached, true);
});

test('clears the marker only after the installed version catches up', () => {
  const storage = createStorage();
  persistApkUpdateInfo(validUpdate, storage);
  persistApkUpdateInfo({ ...validUpdate, installedVersion: '1.3.15', available: false }, storage);
  assert.equal(storage.has(APK_UPDATE_CACHE_KEY), false);
  assert.equal(readCachedApkUpdateInfo(storage), null);
});

test('rejects cached update URLs outside the trusted release path', () => {
  const storage = createStorage();
  persistApkUpdateInfo({ ...validUpdate, apkUrl: 'https://example.com/app-release.apk' }, storage);
  assert.equal(storage.has(APK_UPDATE_CACHE_KEY), false);
  assert.equal(readCachedApkUpdateInfo(storage), null);
});
