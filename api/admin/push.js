import { list, del } from '@vercel/blob';
import { createSign, timingSafeEqual, createDecipheriv, randomBytes } from 'node:crypto';

function encryptionKey() {
  const key = Buffer.from(process.env.FCM_TOKEN_ENCRYPTION_KEY || '', 'base64');
  if (key.length !== 32) throw new Error('FCM token encryption key is not configured');
  return key;
}
function decryptDevice(envelope) {
  if (!envelope || envelope.version !== 1) throw new Error('Unsupported device token format');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(envelope.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
  const plain = Buffer.concat([decipher.update(Buffer.from(envelope.data, 'base64')), decipher.final()]);
  return JSON.parse(plain.toString('utf8'));
}

const ADMIN_TOKEN = () => process.env.ANNOUNCEMENTS_ADMIN_TOKEN;
const safeEqual = (a, b) => {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length > 0 && left.length === right.length && timingSafeEqual(left, right);
};
function b64url(value) {
  return Buffer.from(value).toString('base64url');
}
async function getAccessToken(account) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3500,
  }));
  const unsigned = header + '.' + claims;
  const signer = createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const assertion = unsigned + '.' + signer.sign(account.private_key, 'base64url');
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const payload = await response.json();
  if (!response.ok || !payload.access_token) throw new Error('Google OAuth token exchange failed');
  return payload.access_token;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const expected = ADMIN_TOKEN();
  const supplied = (req.headers.authorization || '').replace(/^Bearer\\s+/i, '');
  if (!expected || !safeEqual(supplied, expected)) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const { title, body, data } = req.body || {};
    if (typeof title !== 'string' || title.trim().length < 2 || title.length > 100 ||
        typeof body !== 'string' || body.trim().length < 1 || body.length > 2000) {
      return res.status(400).json({ error: 'Invalid notification content' });
    }
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) return res.status(503).json({ error: 'FCM sender is not configured' });
    const account = JSON.parse(raw);
    if (account.project_id !== 'study-by-orabi' || !account.client_email || !account.private_key) {
      return res.status(503).json({ error: 'Firebase service account configuration is invalid' });
    }
    const storageToken = process.env.BLOB_READ_WRITE_TOKEN;
    if (!storageToken) return res.status(503).json({ error: 'Push storage is not configured' });

    // Registration stores one AES-256-GCM encrypted blob per device under
    // push/devices/<sha256(token)>.json. Read that exact namespace rather than
    // the obsolete aggregate push/device-tokens.json format.
    const blobs = [];
    let cursor;
    let hasMore = true;
    while (hasMore) {
      const page = await list({ prefix: 'push/devices/', limit: 1000, cursor, token: storageToken });
      blobs.push(...page.blobs);
      hasMore = page.hasMore;
      cursor = page.cursor;
    }
    const devices = [];
    for (const blob of blobs) {
      if (!blob.pathname.endsWith('.json')) continue;
      const storedResponse = await fetch(blob.url, { cache: 'no-store' });
      if (!storedResponse.ok) {
        console.warn('Skipping unavailable encrypted FCM device record');
        continue;
      }
      try {
        const device = decryptDevice(await storedResponse.json());
        if (device?.platform === 'android' && typeof device.token === 'string' && device.token.length >= 80) {
          devices.push({ token: device.token, blobUrl: blob.url });
        }
      } catch (error) {
        console.warn('Skipping invalid encrypted FCM device record:', error?.message || 'invalid record');
      }
    }
    if (!devices.length) return res.status(200).json({ ok: true, sent: 0, failed: 0, registered: 0 });

    const accessToken = await getAccessToken(account);
    const safeData = data && typeof data === 'object' && !Array.isArray(data)
      ? Object.fromEntries(Object.entries(data).filter(([key, value]) =>
          /^[a-zA-Z0-9_]{1,40}$/.test(key) && ['string', 'number', 'boolean'].includes(typeof value)
        ).map(([key, value]) => [key, String(value)]))
      : {};
    let sent = 0;
    const invalidBlobs = [];
    for (const device of devices) {
      const response = await fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token: device.token,
            notification: { title: title.trim(), body: body.trim() },
            data: safeData,
            android: { priority: 'HIGH', notification: { channel_id: 'study_push_v6_signature' } },
          },
        }),
      });
      if (response.ok) sent += 1;
      else {
        const failure = await response.json().catch(() => ({}));
        const details = failure?.error?.details || [];
        const invalid = details.some(detail =>
          detail.errorCode === 'UNREGISTERED'
        );
        if (invalid) invalidBlobs.push(device.blobUrl);
        else console.error('FCM send failed:', response.status, failure?.error?.status || 'UNKNOWN');
      }
    }
    for (let index = 0; index < invalidBlobs.length; index += 1000) {
      await del(invalidBlobs.slice(index, index + 1000), { token: storageToken });
    }
    return res.status(200).json({
      ok: true,
      registered: devices.length,
      sent,
      failed: devices.length - sent,
      removedInvalid: invalidBlobs.length,
    });
  } catch (error) {
    console.error('FCM send failed:', error);
    return res.status(500).json({ error: 'Push send failed' });
  }
}
