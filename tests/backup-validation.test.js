import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateFirebaseBackupPayload } from '../supabase/functions/firebase-backup/backup-validation.js';
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

const valid = {
  firebaseUid: 'uid-123',
  appId: 'study-daily-tasks-app',
  tasks: [{ id: 't1' }],
  subjects: [],
  studyLogs: [],
};

test('accepts a non-empty backup with empty individual collections', () => {
  const result = validateFirebaseBackupPayload(valid, 'uid-123');
  assert.deepEqual(result, { ok: true, itemCounts: { tasks: 1, subjects: 0, studyLogs: 0 } });
});

test('rejects a completely empty backup before any database write', () => {
  const result = validateFirebaseBackupPayload({ ...valid, tasks: [], subjects: [], studyLogs: [] }, 'uid-123');
  assert.deepEqual(result, { ok: false, status: 409, error: 'empty_backup_rejected' });
});

test('rejects mismatched Firebase UID and app identity', () => {
  assert.equal(validateFirebaseBackupPayload(valid, 'another-uid').error, 'user_mismatch');
  assert.equal(validateFirebaseBackupPayload({ ...valid, appId: 'other-app' }, 'uid-123').error, 'invalid_app_id');
});

test('rejects malformed or oversized collections', () => {
  assert.equal(validateFirebaseBackupPayload({ ...valid, tasks: null }, 'uid-123').error, 'invalid_tasks');
  assert.equal(validateFirebaseBackupPayload({ ...valid, tasks: Array(10001).fill({}) }, 'uid-123').status, 413);
  assert.equal(validateFirebaseBackupPayload([], 'uid-123').error, 'invalid_payload');
});

test('client skips all-empty daily backups before calling the Edge Function', () => {
  const start = app.indexOf('const todayKey = new Date().toISOString().slice(0, 10);', app.indexOf('firebase-backup'));
  const guard = app.indexOf('if (tasks.length === 0 && customSubjects.length === 0 && studyLogs.length === 0) return;', app.indexOf('firebase-backup'));
  const request = app.indexOf("fetch('https://zcsaxlehefhralunealq.supabase.co/functions/v1/firebase-backup'", app.indexOf('firebase-backup'));
  assert.ok(guard >= 0 && start > guard && request > start);
});
