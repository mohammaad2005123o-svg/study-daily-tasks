import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  PREFERENCE_KEYS,
  getPreference,
  setPreference,
  getJsonPreference,
  setJsonPreference,
  getBooleanPreference,
  setBooleanPreference,
  subscribePreference,
} from './app-preferences.js';
import {
  snapshotAuthIdentity,
  isAnonymousAccountLink,
  mergeRemoteWithLocal,
  getLocalOnlyRecords,
} from './data-sync.js';
import { normalizeExactAlarmPermission } from './exact-alarm.js';

function installStorage() {
  const values = new Map();
  const listeners = new Map();
  const storage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
    clear() { values.clear(); },
  };
  globalThis.window = {
    localStorage: storage,
    addEventListener(type, callback) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(callback);
    },
    removeEventListener(type, callback) {
      listeners.get(type)?.delete(callback);
    },
    dispatchEvent(event) {
      for (const callback of [...(listeners.get(event.type) ?? [])]) callback(event);
      return true;
    },
  };
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, options = {}) { this.type = type; this.detail = options.detail; }
  };
  return { storage, listeners };
}

let originalWindow;
let originalCustomEvent;

beforeEach(() => {
  originalWindow = globalThis.window;
  originalCustomEvent = globalThis.CustomEvent;
  installStorage();
});

afterEach(() => {
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
  if (originalCustomEvent === undefined) delete globalThis.CustomEvent;
  else globalThis.CustomEvent = originalCustomEvent;
});

test('scalar preferences preserve the established storage keys and string format', () => {
  assert.equal(setPreference(PREFERENCE_KEYS.theme, 'dark'), true);
  assert.equal(getPreference(PREFERENCE_KEYS.theme), 'dark');
  assert.equal(setPreference(PREFERENCE_KEYS.theme, 'system'), false);
  assert.equal(getPreference(PREFERENCE_KEYS.theme), 'dark');
});

test('unknown preference keys cannot be read or written', () => {
  assert.equal(setPreference('unregistered-key', 'value'), false);
  assert.equal(getPreference('unregistered-key', 'fallback'), 'fallback');
});

test('JSON preferences round-trip arrays and reject invalid shapes', () => {
  const tasks = [{ id: 'task-1', title: 'Review' }];
  assert.equal(setJsonPreference(PREFERENCE_KEYS.tasks, tasks), true);
  assert.deepEqual(getJsonPreference(PREFERENCE_KEYS.tasks, []), tasks);
  assert.equal(setJsonPreference(PREFERENCE_KEYS.tasks, { id: 'wrong-shape' }), false);
  assert.deepEqual(getJsonPreference(PREFERENCE_KEYS.tasks, []), tasks);
});

test('JSON fallbacks are cloned so callers cannot mutate shared defaults', () => {
  const fallback = [{ id: 'default' }];
  const first = getJsonPreference(PREFERENCE_KEYS.tasks, fallback);
  first.push({ id: 'mutated' });
  assert.deepEqual(getJsonPreference(PREFERENCE_KEYS.tasks, fallback), fallback);
});

test('malformed stored JSON safely falls back without deleting the original value', () => {
  window.localStorage.setItem(PREFERENCE_KEYS.tasks, '{broken');
  assert.deepEqual(getJsonPreference(PREFERENCE_KEYS.tasks, []), []);
  assert.equal(getPreference(PREFERENCE_KEYS.tasks), '{broken');
});

test('boolean preferences accept booleans only and preserve false distinctly', () => {
  assert.equal(setBooleanPreference(PREFERENCE_KEYS.reminderEnabled, false), true);
  assert.equal(getBooleanPreference(PREFERENCE_KEYS.reminderEnabled, true), false);
  assert.equal(setBooleanPreference(PREFERENCE_KEYS.reminderEnabled, 'true'), false);
});

test('same-tab preference subscribers receive writes and can unsubscribe', () => {
  const received = [];
  const unsubscribe = subscribePreference(PREFERENCE_KEYS.theme, value => received.push(value));
  setPreference(PREFERENCE_KEYS.theme, 'dark');
  unsubscribe();
  setPreference(PREFERENCE_KEYS.theme, 'light');
  assert.deepEqual(received, ['dark']);
});

test('storage subscribers receive cross-tab events and clean up listeners', () => {
  const received = [];
  const unsubscribe = subscribePreference(PREFERENCE_KEYS.theme, value => received.push(value));
  window.dispatchEvent({ type: 'storage', key: PREFERENCE_KEYS.theme, newValue: 'dark' });
  unsubscribe();
  window.dispatchEvent({ type: 'storage', key: PREFERENCE_KEYS.theme, newValue: 'light' });
  assert.deepEqual(received, ['dark']);
});

test('auth identity snapshots retain immutable UID and anonymous state only', () => {
  const user = { uid: 'u1', isAnonymous: true, displayName: 'Student' };
  const snapshot = snapshotAuthIdentity(user);
  assert.deepEqual(snapshot, { uid: 'u1', isAnonymous: true });
  user.isAnonymous = false;
  assert.deepEqual(snapshot, { uid: 'u1', isAnonymous: true });
  assert.deepEqual(snapshotAuthIdentity(user), { uid: 'u1', isAnonymous: false });
  assert.equal(snapshotAuthIdentity(null), null);
});

test('anonymous-to-named linking is recognized only for the same UID', () => {
  assert.equal(
    isAnonymousAccountLink({ uid: 'same', isAnonymous: true }, { uid: 'same', isAnonymous: false }),
    true,
  );
  assert.equal(
    isAnonymousAccountLink({ uid: 'old', isAnonymous: true }, { uid: 'new', isAnonymous: false }),
    false,
  );
  assert.equal(
    isAnonymousAccountLink({ uid: 'same', isAnonymous: false }, { uid: 'same', isAnonymous: false }),
    false,
  );
});

test('cloud records win on matching IDs while local-only records remain', () => {
  const merged = mergeRemoteWithLocal(
    [{ id: 'a', title: 'cloud' }],
    [{ id: 'a', title: 'stale local' }, { id: 'b', title: 'local only' }],
  );
  assert.deepEqual(merged, [
    { id: 'a', title: 'cloud' },
    { id: 'b', title: 'local only' },
  ]);
});

test('local-only upload candidates exclude invalid, duplicate, and remote IDs', () => {
  const candidates = getLocalOnlyRecords(
    [{ id: 'already-cloud' }],
    [
      { id: 'already-cloud' },
      { id: 'new', title: 'valid' },
      { id: 'new', title: 'duplicate' },
      { id: 'bad/id' },
      { id: '__reserved__' },
      { title: 'missing id' },
      null,
    ],
  );
  assert.deepEqual(candidates, [{ id: 'new', title: 'valid' }]);
});

test('Firestore document ID byte limit is enforced without dropping valid Unicode IDs', () => {
  assert.deepEqual(
    getLocalOnlyRecords([], [{ id: 'مهمة-١' }, { id: 'x'.repeat(1501) }]),
    [{ id: 'مهمة-١' }],
  );
});

test('exact-alarm permission normalization accepts only documented states', () => {
  for (const state of ['prompt', 'prompt-with-rationale', 'granted', 'denied']) {
    assert.equal(normalizeExactAlarmPermission({ exact_alarm: state }), state);
  }
  assert.equal(normalizeExactAlarmPermission({ exact_alarm: 'unknown-state' }), 'unknown');
  assert.equal(normalizeExactAlarmPermission(null), 'unknown');
});

import { parseDailyReminderTime } from './notification-time.js';
import { createSerialQueue } from './serial-queue.js';

test('daily reminder time parser accepts strict 24-hour HH:mm values', () => {
  assert.deepEqual(parseDailyReminderTime('00:00'), { hour: 0, minute: 0 });
  assert.deepEqual(parseDailyReminderTime('19:05'), { hour: 19, minute: 5 });
  assert.deepEqual(parseDailyReminderTime('23:59'), { hour: 23, minute: 59 });
});

test('daily reminder time parser rejects malformed and out-of-range values', () => {
  for (const value of [null, 1900, '', '9:05', '24:00', '12:60', '12:5', '12:00 ', 'noon']) {
    assert.equal(parseDailyReminderTime(value), null, String(value));
  }
});

test('serial queue preserves invocation order and continues after a rejected operation', async () => {
  const enqueue = createSerialQueue();
  const events = [];
  const first = enqueue(async () => {
    events.push('first-start');
    await new Promise(resolve => setTimeout(resolve, 15));
    events.push('first-end');
    throw new Error('expected test failure');
  });
  const second = enqueue(async () => {
    events.push('second');
    return 'recovered';
  });
  await assert.rejects(first, /expected test failure/);
  assert.equal(await second, 'recovered');
  assert.deepEqual(events, ['first-start', 'first-end', 'second']);
});
