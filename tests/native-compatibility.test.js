import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const native = JSON.parse(readFileSync(new URL('../native-compatibility.json', import.meta.url), 'utf8'));
const capacitor = readFileSync(new URL('../capacitor.config.ts', import.meta.url), 'utf8');
const publisher = readFileSync(new URL('../scripts/publish-ota.mjs', import.meta.url), 'utf8');

test('native compatibility version is valid and independent of the package/web version', () => {
  assert.match(native.compatibilityVersion, /^\d+\.\d+\.\d+$/);
  assert.match(native.policy, /Bump only when native Android/);
});

test('Capacitor updater and OTA manifest consume the same native compatibility source', () => {
  assert.match(capacitor, /native-compatibility\.json/);
  assert.ok(capacitor.includes(`const nativeCompatibilityVersion = '${native.compatibilityVersion}'`));
  assert.match(capacitor, /version: nativeCompatibilityVersion/);
  assert.match(publisher, /native-compatibility\.json/);
  assert.match(publisher, /nativeMinVersion: nativeCompatibility\.compatibilityVersion/);
});
