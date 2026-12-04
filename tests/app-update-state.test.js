import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APK_UPDATE_CACHE_KEY,
  compareAppVersions,
  persistApkUpdateInfo,
  readCachedApkUpdateInfo,
  clearCachedApkUpdateIfInstalled,
  persistRemoteUpdateInfo,
  readCachedRemoteUpdateInfo,
  REMOTE_UPDATE_CACHE_KEY,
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

test('clears a cached APK marker from the local installed version while offline', () => {
  const storage = createStorage();
  persistApkUpdateInfo(validUpdate, storage);
  assert.equal(clearCachedApkUpdateIfInstalled('1.3.15', storage), true);
  assert.equal(readCachedApkUpdateInfo(storage), null);
});

test('keeps the APK marker when the locally installed version is still older', () => {
  const storage = createStorage();
  persistApkUpdateInfo(validUpdate, storage);
  assert.equal(clearCachedApkUpdateIfInstalled('1.3.14', storage), false);
  assert.equal(readCachedApkUpdateInfo(storage).available, true);
});

test('rejects cached update URLs outside the trusted release path', () => {
  const storage = createStorage();
  persistApkUpdateInfo({ ...validUpdate, apkUrl: 'https://example.com/app-release.apk' }, storage);
  assert.equal(storage.has(APK_UPDATE_CACHE_KEY), false);
  assert.equal(readCachedApkUpdateInfo(storage), null);
});


const validRemoteUpdate = {
  available: true,
  version: '1.3.15.1764860000',
  currentVersion: '1.3.14',
  url: 'https://orhopdlwjosqup05.public.blob.vercel-storage.com/ota/1.3.15.1764860000.zip',
  sha256: 'b'.repeat(64),
  nativeVersion: '1.3.15',
  nativeMinVersion: '1.3.3',
};

test('persists OTA update markers across application restarts', () => {
  const storage = createStorage();
  persistRemoteUpdateInfo(validRemoteUpdate, storage);
  const restored = readCachedRemoteUpdateInfo(storage);
  assert.equal(restored.available, true);
  assert.equal(restored.version, validRemoteUpdate.version);
  assert.equal(restored.cached, true);
});

test('clears OTA marker only after the active bundle is verified as current', () => {
  const storage = createStorage();
  persistRemoteUpdateInfo(validRemoteUpdate, storage);
  persistRemoteUpdateInfo({ available: false }, storage);
  assert.equal(storage.has(REMOTE_UPDATE_CACHE_KEY), false);
  assert.equal(readCachedRemoteUpdateInfo(storage), null);
});

test('rejects OTA cache entries from untrusted hosts or paths', () => {
  const storage = createStorage();
  persistRemoteUpdateInfo({ ...validRemoteUpdate, url: 'https://example.com/ota/latest.zip' }, storage);
  assert.equal(storage.has(REMOTE_UPDATE_CACHE_KEY), false);
  assert.equal(readCachedRemoteUpdateInfo(storage), null);
});
