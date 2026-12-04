import { put } from '@vercel/blob';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';

function encryptionKey() {
  const key = Buffer.from(process.env.FCM_TOKEN_ENCRYPTION_KEY || '', 'base64');
  if (key.length !== 32) throw new Error('FCM token encryption key is not configured');
  return key;
}
function encrypt(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return { version: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64') };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const { token, appId, platform } = req.body || {};
    if (appId !== 'com.study.dailytasks' || platform !== 'android' ||
        typeof token !== 'string' || token.length < 80 || token.length > 4096 ||
        !/^[A-Za-z0-9_:-]+$/.test(token)) {
      return res.status(400).json({ error: 'Invalid device registration' });
    }
    const storageToken = process.env.BLOB_READ_WRITE_TOKEN;
    if (!storageToken) return res.status(503).json({ error: 'Push registration unavailable' });
    const path = 'push/devices/' + createHash('sha256').update(token).digest('hex') + '.json';
    const now = new Date().toISOString();
    await put(path, JSON.stringify(encrypt({ token, platform: 'android', lastSeenAt: now })), {
      access: 'public', addRandomSuffix: false, allowOverwrite: true,
      contentType: 'application/json; charset=utf-8', token: storageToken,
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('FCM device registration failed:', error);
    return res.status(503).json({ error: 'Push registration temporarily unavailable' });
  }
}
