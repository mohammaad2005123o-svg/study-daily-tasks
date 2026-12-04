/**
 * Capture only immutable auth identity fields. Firebase User instances may be
 * refreshed or updated in place, so retaining the object itself can erase the
 * previous anonymous/named state before the next observer callback runs.
 */
export function snapshotAuthIdentity(user) {
  if (!user || !user.uid) return null;
  return {
    uid: user.uid,
    isAnonymous: user.isAnonymous === true,
  };
}

/**
 * True only when a signed-in account is linked to the same UID that previously
 * belonged to the app's anonymous session. This is not an account switch.
 */
export function isAnonymousAccountLink(previousUser, currentUser) {
  return Boolean(
    previousUser &&
    currentUser &&
    previousUser.uid &&
    previousUser.uid === currentUser.uid &&
    previousUser.isAnonymous === true &&
    currentUser.isAnonymous === false
  );
}

/**
 * Merge a confirmed cloud snapshot with device-local records.
 * Cloud values win for matching IDs; local-only records are retained.
 * Entries without IDs are retained locally but cannot be uploaded as documents.
 */
export function mergeRemoteWithLocal(remoteItems, localItems) {
  const remote = Array.isArray(remoteItems) ? remoteItems : [];
  const local = Array.isArray(localItems) ? localItems : [];
  const remoteIds = new Set(remote.filter(item => item && item.id != null).map(item => String(item.id)));
  const merged = [...remote];
  for (const item of local) {
    if (!item || typeof item !== 'object') continue;
    if (item.id == null || !remoteIds.has(String(item.id))) {
      merged.push(item);
      if (item.id != null) remoteIds.add(String(item.id));
    }
  }
  return merged;
}

/**
 * Firestore document IDs must be valid UTF-8, at most 1,500 bytes, and cannot
 * contain '/', be exactly '.' or '..', or match the reserved __.*__ pattern.
 * Invalid legacy IDs remain in local storage instead of breaking a whole batch.
 */
function isValidFirestoreDocumentId(id) {
  if (typeof id !== 'string' || id.length === 0) return false;
  if (id.includes('/') || id === '.' || id === '..' || /^__.*__$/.test(id)) return false;
  try {
    return new TextEncoder().encode(id).length <= 1500;
  } catch {
    return false;
  }
}

export function getLocalOnlyRecords(remoteItems, localItems) {
  const remoteIds = new Set(
    (Array.isArray(remoteItems) ? remoteItems : [])
      .filter(item => item && item.id != null)
      .map(item => String(item.id))
  );
  const seenLocalIds = new Set();
  const localOnly = [];
  for (const item of (Array.isArray(localItems) ? localItems : [])) {
    if (!item || typeof item !== 'object' || !isValidFirestoreDocumentId(item.id)) continue;
    if (remoteIds.has(item.id) || seenLocalIds.has(item.id)) continue;
    seenLocalIds.add(item.id);
    localOnly.push(item);
  }
  return localOnly;
}
