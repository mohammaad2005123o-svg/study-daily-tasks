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

export function getLocalOnlyRecords(remoteItems, localItems) {
  const remoteIds = new Set(
    (Array.isArray(remoteItems) ? remoteItems : [])
      .filter(item => item && item.id != null)
      .map(item => String(item.id))
  );
  return (Array.isArray(localItems) ? localItems : []).filter(
    item => item && typeof item === 'object' && typeof item.id === 'string' &&
      item.id.length > 0 && !item.id.includes('/') && !remoteIds.has(item.id)
  );
}
