import { list, put } from '@vercel/blob';
import { createSign, createDecipheriv, createCipheriv, randomBytes } from 'node:crypto';

const ANNOUNCEMENT_PATH = 'announcements/latest.json';
const TOKEN_PATH = 'push/device-tokens.json';
const DEVICE_PREFIX = 'push/devices/';

const welcomeAnnouncement = () => ({
  id: 'study-byorabi-welcome-v1',
  title: 'مرحباً بكم في تطبيقكم',
  body: 'مرحباً بكم في تطبيقكم أتمنى لكم تجربة رائعة ومميزة',
  dateLabel: 'رسالة ترحيبية دائمة',
  publishedAt: '2026-12-03T00:00:00.000Z',
  persistent: true,
});

function encryptionKey() {
  const key = Buffer.from(process.env.FCM_TOKEN_ENCRYPTION_KEY || '', 'base64');
  if (key.length !== 32) throw new Error('Push token encryption is not configured');
  return key;
}
function decryptTokens(envelope) {
  if (!envelope || envelope.version !== 1) throw new Error('Unsupported push token store');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(envelope.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
  const plain = Buffer.concat([decipher.update(Buffer.from(envelope.data, 'base64')), decipher.final()]);
  return JSON.parse(plain.toString('utf8'));
}
function encryptTokens(payload) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  return { version: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: encrypted.toString('base64') };
}
function base64url(value) {
  return Buffer.from(value).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
let cachedAccessToken = null;
let cachedAccessTokenExpiry = 0;
async function getFcmAccessToken() {
  if (cachedAccessToken && cachedAccessTokenExpiry > Date.now() + 60000) return cachedAccessToken;
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '{}');
  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error('Firebase messaging service account is not configured');
  }
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64url(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = header + '.' + claims;
  const signer = createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const assertion = unsigned + '.' + signer.sign(serviceAccount.private_key, 'base64url');
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!response.ok) throw new Error('Firebase authorization failed');
  const token = await response.json();
  cachedAccessToken = token.access_token;
  cachedAccessTokenExpiry = Date.now() + Number(token.expires_in || 3600) * 1000;
  return cachedAccessToken;
}
async function readBlob(path, storageToken) {
  const { blobs } = await list({ prefix: path, token: storageToken });
  const blob = blobs.find(item => item.pathname === path);
  if (!blob) return null;
  const response = await fetch(blob.url, { cache: 'no-store' });
  if (!response.ok) throw new Error('Notification storage unavailable');
  return response.json();
}
async function sendToAllDevices(item, storageToken) {
  const entries = [];
  let cursor;
  do {
    const page = await list({ prefix: DEVICE_PREFIX, token: storageToken, limit: 1000, cursor });
    for (const blob of page.blobs || []) {
      try {
        const response = await fetch(blob.url, { cache: 'no-store' });
        if (!response.ok) continue;
        const value = decryptTokens(await response.json());
        if (typeof value.token === 'string') entries.push({ token: value.token });
      } catch (error) { console.warn('Skipping unreadable device token:', error); }
    }
    cursor = page.cursor;
  } while (cursor);

  // Read legacy aggregate registrations during migration and merge by FCM token.
  try {
    const legacy = await readBlob(TOKEN_PATH, storageToken);
    if (legacy) {
      const value = decryptTokens(legacy);
      for (const entry of Array.isArray(value.tokens) ? value.tokens : []) {
        if (entry?.token) entries.push({ token: entry.token });
      }
    }
  } catch (error) { console.warn('Legacy token store could not be read:', error); }

  const uniqueTokens = [...new Set(entries.map(entry => entry.token))];
  if (!uniqueTokens.length) return { sent: 0, failed: 0, registered: 0 };
  const accessToken = await getFcmAccessToken();
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  const endpoint = 'https://fcm.googleapis.com/v1/projects/' + encodeURIComponent(serviceAccount.project_id) + '/messages:send';
  let sent = 0;
  let failed = 0;
  const sendOne = async token => {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token,
            notification: { title: item.title, body: item.body },
            data: { eventId: item.id, notificationId: item.id, publishedAt: item.publishedAt },
            android: {
              priority: 'HIGH',
              notification: {
                channel_id: 'study_push_v6_signature',
                tag: item.id,
                sound: 'default',
              },
            },
          },
        }),
      });
      if (response.ok) sent += 1;
      else { failed += 1; console.warn('FCM delivery failed for one device:', response.status); }
    } catch { failed += 1; }
  };
  for (let index = 0; index < uniqueTokens.length; index += 25) {
    await Promise.all(uniqueTokens.slice(index, index + 25).map(sendOne));
  }
  return { sent, failed, registered: uniqueTokens.length };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();

  const storageToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (!storageToken) return res.status(503).json({ error: 'Notification service unavailable' });

  if (req.method === 'GET') {
    try {
      const payload = await readBlob(ANNOUNCEMENT_PATH, storageToken);
      if (!payload) return res.status(200).json({ items: [welcomeAnnouncement()] });
      const items = Array.isArray(payload.items) ? payload.items : [];
      const welcome = welcomeAnnouncement();
      return res.status(200).json({ items: [welcome, ...items.filter(item => item.id !== welcome.id)].slice(0, 50) });
    } catch (error) {
      console.error('Announcements read error:', error);
      return res.status(200).json({ items: [welcomeAnnouncement()] });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const adminToken = process.env.ANNOUNCEMENTS_ADMIN_TOKEN;
  if (!adminToken || req.headers.authorization !== 'Bearer ' + adminToken) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const { id, title, body } = req.body || {};
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(id) ||
        typeof title !== 'string' || !title.trim() || title.length > 120 ||
        typeof body !== 'string' || !body.trim() || body.length > 2000) {
      return res.status(400).json({ error: 'Provide a unique id, title and message body' });
    }
    // Atomic create-only claim: concurrent requests with the same event ID cannot
    // both begin FCM fan-out. This intentionally prefers at-most-once attempts over
    // duplicate pushes if the process dies after claiming an event.
    const claimPath = 'push/idempotency/' + id + '.json';
    try {
      await put(claimPath, JSON.stringify({ id, state: 'claimed', claimedAt: new Date().toISOString() }), {
        access: 'private', addRandomSuffix: false, allowOverwrite: false,
        contentType: 'application/json; charset=utf-8', token: storageToken,
      });
    } catch (claimError) {
      console.warn('Announcement event already claimed or claim unavailable:', id, claimError?.name || '');
      return res.status(409).json({ ok: false, duplicate: true, id, message: 'هذا الإشعار قيد المعالجة أو سبق بدء إرساله. لن تتم إعادة الإرسال لتجنب التكرار.' });
    }
    const current = await readBlob(ANNOUNCEMENT_PATH, storageToken);
    const currentItems = Array.isArray(current?.items) ? current.items : [];
    const existing = currentItems.find(item => item.id === id);
    if (existing?.pushDelivered) {
      return res.status(200).json({ ok: true, duplicate: true, id, push: existing.pushResult || null });
    }
    const item = existing || { id, title: title.trim(), body: body.trim(), dateLabel: new Date().toLocaleString('ar'), publishedAt: new Date().toISOString() };
    const items = [item, ...currentItems.filter(entry => entry.id !== welcomeAnnouncement().id && entry.id !== id)].slice(0, 49);
    await put(ANNOUNCEMENT_PATH, JSON.stringify({ items }), {
      access: 'public', addRandomSuffix: false, allowOverwrite: true,
      contentType: 'application/json; charset=utf-8', token: storageToken,
    });
    const push = await sendToAllDevices(item, storageToken);
    item.pushDelivered = push.failed === 0;
    item.pushResult = { sent: push.sent, failed: push.failed, registered: push.registered };
    await put(ANNOUNCEMENT_PATH, JSON.stringify({ items: [item, ...items.filter(entry => entry.id !== id)].slice(0, 49) }), {
      access: 'public', addRandomSuffix: false, allowOverwrite: true,
      contentType: 'application/json; charset=utf-8', token: storageToken,
    });
    return res.status(200).json({ ok: true, id, push });
  } catch (error) {
    console.error('Announcement publish failed:', error);
    return res.status(503).json({ error: 'Could not publish and deliver the announcement' });
  }
}
