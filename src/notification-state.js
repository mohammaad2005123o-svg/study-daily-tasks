export const NOTIFICATION_READ_STORAGE_KEY = 'sdt_announcement_read_ids_v1';
export const NOTIFICATION_HISTORY_RESET_AT = Date.parse('2026-12-04T12:49:00Z');

export function getVisibleAnnouncements(payload) {
  return (Array.isArray(payload?.items) ? payload.items : []).filter(item =>
    item &&
    typeof item.id === 'string' &&
    Number.isFinite(Date.parse(item.publishedAt || '')) &&
    Date.parse(item.publishedAt) >= NOTIFICATION_HISTORY_RESET_AT
  );
}

export function readNotificationIds(storage) {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    const value = JSON.parse(store?.getItem(NOTIFICATION_READ_STORAGE_KEY) || '[]');
    return Array.isArray(value) ? [...new Set(value.filter(item => typeof item === 'string'))] : [];
  } catch {
    return [];
  }
}

export function persistNotificationIds(ids, storage) {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.setItem(NOTIFICATION_READ_STORAGE_KEY, JSON.stringify([...new Set(ids)].slice(-500)));
  } catch {
    // Storage may be unavailable in private or constrained browser contexts.
  }
}

export function countUnreadNotifications(items, readIds) {
  const read = new Set(Array.isArray(readIds) ? readIds : []);
  return (Array.isArray(items) ? items : []).filter(item =>
    item && typeof item.id === 'string' && !read.has(item.id)
  ).length;
}

export async function fetchUnreadNotificationCount({ url, fetchImpl, storage, signal } = {}) {
  if (!url) throw new TypeError('An announcements URL is required.');
  const request = fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
  if (!request) throw new Error('Fetch is unavailable in this environment.');
  const response = await request(url, { cache: 'no-store', signal });
  if (!response.ok) throw new Error('Unable to load unread announcements.');
  const payload = await response.json();
  return countUnreadNotifications(getVisibleAnnouncements(payload), readNotificationIds(storage));
}
