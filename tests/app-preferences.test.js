import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_PREFERENCES_KEY, normalizeAppPreferences, readAppPreferences, writeAppPreferences, resolveThemeMode } from '../src/app-preferences.js';
function createStorage(initial = {}) { const data = new Map(Object.entries(initial)); return { getItem: key => data.has(key) ? data.get(key) : null, setItem: (key, value) => data.set(key, String(value)) }; }
test('migrates legacy theme and sound without touching task data', () => { const storage = createStorage({ sdt_theme: 'dark', sdt_sound_enabled: 'false', sdt_tasks: '[{"id":"keep"}]' }); const value = readAppPreferences(storage); assert.equal(value.themeMode, 'dark'); assert.equal(value.soundEnabled, false); assert.equal(storage.getItem('sdt_tasks'), '[{"id":"keep"}]'); });
test('writes normalized preferences and mirrors legacy keys', () => { const storage = createStorage({ sdt_subjects: '[{"name":"Pharmacy"}]' }); const value = writeAppPreferences({ themeMode: 'system', fontScale: 1.1, reducedMotion: true }, storage); assert.equal(value.themeMode, 'system'); assert.equal(value.fontScale, 1.1); assert.equal(value.reducedMotion, true); assert.equal(JSON.parse(storage.getItem(APP_PREFERENCES_KEY)).themeMode, 'system'); assert.equal(storage.getItem('sdt_sound_enabled'), 'true'); assert.equal(storage.getItem('sdt_subjects'), '[{"name":"Pharmacy"}]'); });
test('bounds font scaling and rejects unknown theme modes', () => { const value = normalizeAppPreferences({ themeMode: 'sepia', fontScale: 8, reducedMotion: 1 }); assert.equal(value.themeMode, 'light'); assert.equal(value.fontScale, 1.15); assert.equal(value.reducedMotion, false); });
test('resolves system theme from the operating-system preference', () => { assert.equal(resolveThemeMode('system', true), true); assert.equal(resolveThemeMode('system', false), false); assert.equal(resolveThemeMode('dark', false), true); });
test('recovers from malformed persisted JSON', () => { const value = readAppPreferences(createStorage({ [APP_PREFERENCES_KEY]: 'null' })); assert.equal(value.themeMode, 'light'); assert.equal(value.fontScale, 1); });
test('persists bounded timer durations without changing task records', () => { const storage = createStorage({ sdt_tasks: '[{"id":"preserve"}]' }); const value = writeAppPreferences({ focusDuration: 150, breakDuration: 0 }, storage); assert.equal(value.focusDuration, 120); assert.equal(value.breakDuration, 5); assert.equal(storage.getItem('sdt_tasks'), '[{"id":"preserve"}]'); assert.deepEqual(readAppPreferences(storage), value); });
test('normalizes null and array payloads safely', () => { assert.equal(normalizeAppPreferences(null).themeMode, 'light'); assert.equal(normalizeAppPreferences([]).focusDuration, 25); });

test('clock sound preferences default off and retain bounded volume and mode', () => {
  const storage = createStorage();
  const defaults = readAppPreferences(storage);
  assert.equal(defaults.clockSoundEnabled, false);
  assert.equal(defaults.clockSoundVolume, 0.18);
  assert.equal(defaults.clockSoundMode, 'gentle');
  const value = writeAppPreferences({ clockSoundEnabled: true, clockSoundVolume: 1.8, clockSoundMode: 'digital' }, storage);
  assert.equal(value.clockSoundEnabled, true);
  assert.equal(value.clockSoundVolume, 1);
  assert.equal(value.clockSoundMode, 'gentle');
  assert.deepEqual(readAppPreferences(storage), value);
});
test('clock sound settings reject unsupported modes and clamp volume', () => {
  const value = normalizeAppPreferences({ clockSoundEnabled: true, clockSoundVolume: -2, clockSoundMode: 'radio' });
  assert.equal(value.clockSoundEnabled, true);
  assert.equal(value.clockSoundVolume, 0);
  assert.equal(value.clockSoundMode, 'gentle');
});

test('migrates old ticking sound modes to a gentle timer pulse', () => { const value = normalizeAppPreferences({ clockSoundMode: 'mechanical', clockSoundVolume: 0.9 }); assert.equal(value.clockSoundMode, 'gentle'); assert.equal(value.clockSoundVolume, 0.9); });
