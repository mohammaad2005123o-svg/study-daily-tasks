import test from 'node:test';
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
} from '../src/app-preferences.js';
import { mergeRemoteWithLocal, getLocalOnlyRecords, isAnonymousAccountLink, snapshotAuthIdentity } from '../src/data-sync.js';
import { getWholeElapsedMinutes, getRemainingTimerSeconds, removeCommittedTimerSegment } from '../src/timer-state.js';
import { createSerialQueue } from '../src/serial-queue.js';
import { parseDailyReminderTime } from '../src/notification-time.js';
import { resolveNotificationChannel } from '../src/notification-sound-channel.js';

function installStorage() {
  const values = new Map();
  const handlers = new Map();
  globalThis.window = {
    localStorage: {
      getItem: key => values.has(key) ? values.get(key) : null,
      setItem: (key, value) => values.set(key, String(value)),
    },
    addEventListener: (name, callback) => {
      if (!handlers.has(name)) handlers.set(name, new Set());
      handlers.get(name).add(callback);
    },
    removeEventListener: (name, callback) => handlers.get(name)?.delete(callback),
    dispatchEvent: () => true,
  };
  return { values, handlers };
}

test('preserves legacy keys and scalar values', () => {
  const { values } = installStorage();
  values.set('sdt_theme', 'dark');
  assert.equal(getPreference(PREFERENCE_KEYS.theme, 'light'), 'dark');
  assert.equal(setPreference(PREFERENCE_KEYS.theme, 'light'), true);
  assert.equal(values.get('sdt_theme'), 'light');
});

test('rejects unknown keys and invalid typed scalar values', () => {
  const { values } = installStorage();
  assert.equal(setPreference('unregistered_key', 'value'), false);
  assert.equal(setPreference(PREFERENCE_KEYS.theme, 'blue'), false);
  assert.equal(setPreference(PREFERENCE_KEYS.reminderTime, '25:90'), false);
  assert.equal(setPreference(PREFERENCE_KEYS.reminderTime, '19:30'), true);
  assert.equal(setBooleanPreference(PREFERENCE_KEYS.soundEnabled, 'true'), false);
  assert.equal(setBooleanPreference(PREFERENCE_KEYS.soundEnabled, true), true);
  assert.equal(getBooleanPreference(PREFERENCE_KEYS.soundEnabled, false), true);
  values.set('sdt_sound_enabled', 'not-a-boolean');
  assert.equal(getBooleanPreference(PREFERENCE_KEYS.soundEnabled, true), true);
});

test('round-trips JSON without changing the legacy key', () => {
  const { values } = installStorage();
  const tasks = [{ id: 'task-1', title: 'Study' }];
  assert.equal(setJsonPreference(PREFERENCE_KEYS.tasks, tasks), true);
  assert.deepEqual(getJsonPreference(PREFERENCE_KEYS.tasks, []), tasks);
  assert.equal(values.has('sdt_tasks'), true);
  assert.equal(setJsonPreference(PREFERENCE_KEYS.theme, tasks), false);
  assert.equal(setJsonPreference(PREFERENCE_KEYS.tasks, { unexpected: true }), false);
  assert.equal(setJsonPreference(PREFERENCE_KEYS.soundChoices, []), false);
});

test('uses fallback for corrupt or null JSON values', () => {
  const { values } = installStorage();
  values.set('sdt_tasks', '{invalid');
  assert.deepEqual(getJsonPreference(PREFERENCE_KEYS.tasks, []), []);
  values.set('sdt_tasks', 'null');
  assert.deepEqual(getJsonPreference(PREFERENCE_KEYS.tasks, []), []);
  values.set('sdt_tasks', '{"not":"an array"}');
  assert.deepEqual(getJsonPreference(PREFERENCE_KEYS.tasks, []), []);
  values.set('sdt_sound_choices', '[]');
  assert.deepEqual(getJsonPreference(PREFERENCE_KEYS.soundChoices, { tap: 'soft-click' }), { tap: 'soft-click' });
});

test('notifies same-tab subscribers and unsubscribes cleanly', () => {
  installStorage();
  const updates = [];
  const unsubscribe = subscribePreference(PREFERENCE_KEYS.theme, value => updates.push(value));
  assert.equal(setPreference(PREFERENCE_KEYS.theme, 'dark'), true);
  assert.deepEqual(updates, ['dark']);
  unsubscribe();
  setPreference(PREFERENCE_KEYS.theme, 'light');
  assert.deepEqual(updates, ['dark']);
});

test('receives cross-tab storage events', () => {
  const { handlers } = installStorage();
  const updates = [];
  const unsubscribe = subscribePreference(PREFERENCE_KEYS.theme, value => updates.push(value));
  for (const callback of handlers.get('storage') || []) {
    callback({ key: 'sdt_theme', newValue: 'dark' });
  }
  assert.deepEqual(updates, ['dark']);
  unsubscribe();
});

test('snapshots Firebase identity so in-place User updates cannot erase the previous auth state', () => {
  const firebaseUser = { uid: 'linked-uid', isAnonymous: true };
  const previousIdentity = snapshotAuthIdentity(firebaseUser);

  // Simulate Firebase refreshing the same User object before the next observer callback.
  firebaseUser.isAnonymous = false;

  assert.deepEqual(previousIdentity, { uid: 'linked-uid', isAnonymous: true });
  assert.equal(
    isAnonymousAccountLink(previousIdentity, snapshotAuthIdentity(firebaseUser)),
    true
  );
  assert.equal(snapshotAuthIdentity(null), null);
});

test('recognizes anonymous-to-named linking only when the Firebase UID is unchanged', () => {
  const anonymous = { uid: 'same-uid', isAnonymous: true };
  const linked = { uid: 'same-uid', isAnonymous: false };

  assert.equal(isAnonymousAccountLink(anonymous, linked), true);
  assert.equal(isAnonymousAccountLink(anonymous, { uid: 'different-uid', isAnonymous: false }), false);
  assert.equal(isAnonymousAccountLink({ uid: 'same-uid', isAnonymous: false }, linked), false);
  assert.equal(isAnonymousAccountLink(null, linked), false);
  assert.equal(isAnonymousAccountLink(anonymous, null), false);
});

test('preserves local-only records while cloud values win on matching IDs', () => {
  const remote = [
    { id: 'same', title: 'Cloud version' },
    { id: 'cloud-only', title: 'Cloud record' },
  ];
  const local = [
    { id: 'same', title: 'Older local version' },
    { id: 'local-only', title: 'Unsynced local record' },
  ];
  assert.deepEqual(mergeRemoteWithLocal(remote, local), [
    { id: 'same', title: 'Cloud version' },
    { id: 'cloud-only', title: 'Cloud record' },
    { id: 'local-only', title: 'Unsynced local record' },
  ]);
});

test('only uploads valid local records that are absent from the cloud snapshot', () => {
  const remote = [{ id: 'present', title: 'Already synced' }];
  const local = [
    { id: 'present', title: 'Old local copy' },
    { id: 'missing', title: 'Needs sync' },
    { id: 'مهمة-١', title: 'Valid Unicode document ID' },
    { title: 'Legacy item without an ID' },
    { id: 'bad/id', title: 'Slash is not allowed' },
    { id: '.', title: 'Single dot is not allowed' },
    { id: '..', title: 'Double dot is not allowed' },
    { id: '__reserved__', title: 'Reserved ID pattern' },
    { id: 'é'.repeat(751), title: 'Exceeds 1500 UTF-8 bytes' },
  ];
  assert.deepEqual(getLocalOnlyRecords(remote, local), [
    { id: 'missing', title: 'Needs sync' },
    { id: 'مهمة-١', title: 'Valid Unicode document ID' },
  ]);
});


test('deduplicates local upload candidates by ID and preserves the first record', () => {
  const local = [
    { id: 'duplicate', title: 'First local copy' },
    { id: 'duplicate', title: 'Second local copy' },
    { id: 'another', title: 'Another record' },
    { id: 'another', title: 'Duplicate another record' },
  ];
  assert.deepEqual(getLocalOnlyRecords([], local), [
    { id: 'duplicate', title: 'First local copy' },
    { id: 'another', title: 'Another record' },
  ]);
});


test('enforces Firestore document ID byte limit at the exact boundary', () => {
  const atLimit = 'a'.repeat(1500);
  const overLimit = 'a'.repeat(1501);
  assert.deepEqual(getLocalOnlyRecords([], [
    { id: atLimit, title: 'At the documented byte limit' },
    { id: overLimit, title: 'Over the documented byte limit' },
  ]), [
    { id: atLimit, title: 'At the documented byte limit' },
  ]);
});

test('merges malformed and repeated local entries without duplicating valid IDs', () => {
  const local = [
    null,
    'not a record',
    { id: 'local-1', title: 'First copy' },
    { id: 'local-1', title: 'Repeated copy' },
    { title: 'Legacy record without an ID' },
  ];
  assert.deepEqual(mergeRemoteWithLocal([], local), [
    { id: 'local-1', title: 'First copy' },
    { title: 'Legacy record without an ID' },
  ]);
});


test('removes only the committed timer segment and preserves elapsed time accumulated during save', () => {
  assert.deepEqual(removeCommittedTimerSegment(1510, 1500, 1500), {
    elapsedSeconds: 10,
    elapsedBaseSeconds: 0,
  });
  assert.deepEqual(removeCommittedTimerSegment(1525, 1520, 1500), {
    elapsedSeconds: 25,
    elapsedBaseSeconds: 20,
  });
});

test('timer segment accounting safely clamps invalid and negative values', () => {
  assert.deepEqual(removeCommittedTimerSegment(-1, Number.NaN, 60), {
    elapsedSeconds: 0,
    elapsedBaseSeconds: 0,
  });
  assert.deepEqual(removeCommittedTimerSegment(30, 20, Number.POSITIVE_INFINITY), {
    elapsedSeconds: 30,
    elapsedBaseSeconds: 20,
  });
});


test('timer completion records whole minutes without rounding a committed partial remainder upward', () => {
  assert.equal(getWholeElapsedMinutes(1500), 25);
  assert.equal(getWholeElapsedMinutes(59), 0);
  assert.equal(getWholeElapsedMinutes(60), 1);
  assert.equal(getWholeElapsedMinutes(-10), 0);
  assert.equal(getWholeElapsedMinutes(Number.NaN), 0);
});


test('preserves uncommitted partial minutes when a manual log commits only whole minutes', () => {
  assert.deepEqual(removeCommittedTimerSegment(1500, 1470, 1440), {
    elapsedSeconds: 60,
    elapsedBaseSeconds: 30,
  });
});


test('serial notification queue preserves invocation order when operations overlap', async () => {
  const enqueue = createSerialQueue();
  const order = [];
  let releaseFirst;
  const first = enqueue(async () => {
    order.push('first:start');
    await new Promise(resolve => { releaseFirst = resolve; });
    order.push('first:end');
  });
  const second = enqueue(async () => { order.push('second'); });
  await Promise.resolve();
  assert.deepEqual(order, ['first:start']);
  releaseFirst();
  await Promise.all([first, second]);
  assert.deepEqual(order, ['first:start', 'first:end', 'second']);
});

test('serial notification queue continues after a failed operation', async () => {
  const enqueue = createSerialQueue();
  const first = enqueue(async () => { throw new Error('expected failure'); });
  const second = enqueue(async () => 'next operation');
  await assert.rejects(first, /expected failure/);
  assert.equal(await second, 'next operation');
});


test('parses valid daily reminder times without accepting normalized invalid values', () => {
  assert.deepEqual(parseDailyReminderTime('00:00'), { hour: 0, minute: 0 });
  assert.deepEqual(parseDailyReminderTime('19:05'), { hour: 19, minute: 5 });
  assert.deepEqual(parseDailyReminderTime('23:59'), { hour: 23, minute: 59 });
  for (const value of ['', '9:05', '24:00', '12:60', '12:5', '12:30:00', ' 12:30', '12:30x', null, 123]) {
    assert.equal(parseDailyReminderTime(value), null, String(value));
  }
});


test('reconciles timer remaining time from a wall-clock deadline', () => {
  assert.equal(getRemainingTimerSeconds(10_000, 1_000), 9);
  assert.equal(getRemainingTimerSeconds(10_000, 9_001), 1);
  assert.equal(getRemainingTimerSeconds(10_000, 10_000), 0);
  assert.equal(getRemainingTimerSeconds(10_000, 12_000), 0);
  assert.equal(getRemainingTimerSeconds(Number.NaN, 1_000), 0);
  assert.equal(getRemainingTimerSeconds(10_000, Number.POSITIVE_INFINITY), 0);
});


test('notification sound channels fall back to a channel that is guaranteed to exist', () => {
  assert.deepEqual(resolveNotificationChannel('focus', 'focus-bell'), {
    id: 'study_focus_v3_focus-bell',
    name: 'رنين انتهاء جلسة التركيز — focus-bell',
    sound: 'focus_bell',
  });
  assert.deepEqual(resolveNotificationChannel('focus', 'unknown-choice'), {
    id: 'study_focus_v3_classic',
    name: 'رنين انتهاء جلسة التركيز — classic',
    sound: 'focus_complete',
  });
  assert.deepEqual(resolveNotificationChannel('task', null), {
    id: 'study_tasks_v3_classic',
    name: 'إنجاز المهام — classic',
    sound: 'task_complete',
  });
  assert.deepEqual(resolveNotificationChannel('reminder', '__proto__'), {
    id: 'study_reminders_v3_classic',
    name: 'التذكيرات والاستراحة — classic',
    sound: 'reminder',
  });
});

// Regression coverage for notification channel fallback on invalid persisted sound choices.
