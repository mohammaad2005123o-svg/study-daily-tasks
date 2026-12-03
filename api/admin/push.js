import { list, put } from '@vercel/blob';
import { createSign } from 'node:crypto';

const TOKEN_PATH = 'push/device-tokens.json';
const ADMIN_TOKEN = () => process.env.ANNOUNCEMENTS_ADMIN_TOKEN;
const safeEqual = (a, b) => {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && left.length > 0 && (awaitTimingSafeEqual(left, right));
};
function awaitTimingSafeEqual(a, b) {
  return import('node:crypto').then(({ timingSafeEqual }) => timingSafeEqual(a, b));
}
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
    const { blobs } = await list({ prefix: TOKEN_PATH, token: storageToken });
    const blob = blobs.find(item => item.pathname === TOKEN_PATH);
    if (!blob) return res.status(200).json({ ok: true, sent: 0, failed: 0 });
    const storedResponse = await fetch(blob.url, { cache: 'no-store' });
    if (!storedResponse.ok) throw new Error('Token store unavailable');
    const stored = await storedResponse.json();
    const tokens = Array.isArray(stored.tokens) ? stored.tokens : [];
    const accessToken = await getAccessToken(account);
    const safeData = data && typeof data === 'object' && !Array.isArray(data)
      ? Object.fromEntries(Object.entries(data).filter(([key, value]) =>
          /^[a-zA-Z0-9_]{1,40}$/.test(key) && ['string', 'number', 'boolean'].includes(typeof value)
        ).map(([key, value]) => [key, String(value)]))
      : {};
    let sent = 0;
    const invalid = new Set();
    for (let index = 0; index < tokens.length; index += 1) {
      const item = tokens[index];
      if (!item || typeof item.token !== 'string') continue;
      const response = await fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token: item.token,
            notification: { title: title.trim(), body: body.trim() },
            data: safeData,
            android: { priority: 'HIGH', notification: { channel_id: 'study_reminders_v3_classic' } },
          },
        }),
      });
      if (response.ok) sent += 1;
      else {
        const failure = await response.json().catch(() => ({}));
        const code = failure?.error?.details?.find(detail => detail.errorCode)?.errorCode;
        if (['UNREGISTERED', 'INVALID_ARGUMENT'].includes(code)) invalid.add(item.token);
        else console.error('FCM send failed:', response.status, failure?.error?.status || 'UNKNOWN');
      }
    }
    if (invalid.size) {
      const cleaned = tokens.filter(item => !invalid.has(item.token));
      await put(TOKEN_PATH, JSON.stringify({ tokens: cleaned, updatedAt: new Date().toISOString() }), {
        access: 'public', addRandomSuffix: false, allowOverwrite: true,
        contentType: 'application/json; charset=utf-8', token: storageToken,
      });
    }
    return res.status(200).json({ ok: true, sent, failed: tokens.length - sent, removedInvalid: invalid.size });
  } catch (error) {
    console.error('FCM send failed:', error);
    return res.status(500).json({ error: 'Push send failed' });
  }
}
