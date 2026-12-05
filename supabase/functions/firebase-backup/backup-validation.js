const EXPECTED_APP_ID = 'study-daily-tasks-app';
const COLLECTIONS = ['tasks', 'subjects', 'studyLogs'];

export function validateFirebaseBackupPayload(body, authenticatedUid) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'invalid_payload' };
  }
  if (typeof authenticatedUid !== 'string' || !authenticatedUid || body.firebaseUid !== authenticatedUid) {
    return { ok: false, status: 403, error: 'user_mismatch' };
  }
  if (body.appId !== EXPECTED_APP_ID) {
    return { ok: false, status: 400, error: 'invalid_app_id' };
  }

  const itemCounts = {};
  for (const key of COLLECTIONS) {
    if (!Array.isArray(body[key])) return { ok: false, status: 400, error: `invalid_${key}` };
    if (body[key].length > 10000) return { ok: false, status: 413, error: `too_many_${key}` };
    itemCounts[key] = body[key].length;
  }

  if (Object.values(itemCounts).every(count => count === 0)) {
    return { ok: false, status: 409, error: 'empty_backup_rejected' };
  }

  return { ok: true, itemCounts };
}
