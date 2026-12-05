import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTIFICATION_READ_STORAGE_KEY,
  countUnreadNotifications,
  fetchUnreadNotificationCount,
  getVisibleAnnouncements,
  persistNotificationIds,
  readNotificationIds,
} from '../src/notification-state.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, value),
  };
}

test('read notification IDs persist without being cleared on a new view', () => {
  const storage = memoryStorage();
  persistNotificationIds(['notice-a', 'notice-b', 'notice-a'], storage);
  assert.deepEqual(readNotificationIds(storage), ['notice-a', 'notice-b']);
  assert.equal(storage.getItem(NOTIFICATION_READ_STORAGE_KEY), '["notice-a","notice-b"]');
});

test('malformed read state safely falls back to an empty list', () => {
  const storage = memoryStorage({ [NOTIFICATION_READ_STORAGE_KEY]: '{broken' });
  assert.deepEqual(readNotificationIds(storage), []);
});

test('only announcements at or after the existing history cutoff are visible', () => {
  const visible = getVisibleAnnouncements({ items: [
    { id: 'old', publishedAt: '2026-12-04T12:48:59Z' },
    { id: 'new', publishedAt: '2026-12-04T12:49:00Z' },
    { id: 'invalid', publishedAt: 'not-a-date' },
    { publishedAt: '2026-12-05T00:00:00Z' },
  ] });
  assert.deepEqual(visible.map(item => item.id), ['new']);
});

test('unread count excludes IDs already marked as read', () => {
  assert.equal(countUnreadNotifications([{ id: 'a' }, { id: 'b' }, { id: 'c' }], ['b']), 2);
});

test('fetchUnreadNotificationCount uses live announcements and stored read IDs', async () => {
  const storage = memoryStorage({ [NOTIFICATION_READ_STORAGE_KEY]: '["read-1"]' });
  let requestedUrl = '';
  const count = await fetchUnreadNotificationCount({
    url: 'https://example.invalid/api/announcements',
    storage,
    fetchImpl: async (url, options) => {
      requestedUrl = url;
      assert.equal(options.cache, 'no-store');
      return {
        ok: true,
        json: async () => ({ items: [
          { id: 'read-1', publishedAt: '2026-12-05T00:00:00Z' },
          { id: 'unread-1', publishedAt: '2026-12-05T00:01:00Z' },
        ] }),
      };
    },
  });
  assert.equal(requestedUrl, 'https://example.invalid/api/announcements');
  assert.equal(count, 1);
});
