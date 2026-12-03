import { list, put } from '@vercel/blob';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

function encryptionKey() {
  const key = Buffer.from(process.env.FCM_TOKEN_ENCRYPTION_KEY || '', 'base64');
  if (key.length !== 32) throw new Error('FCM token encryption key is not configured');
  return key;
}
function decryptTokens(envelope) {
  if (!envelope || envelope.version !== 1) throw new Error('Unsupported token store format');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(envelope.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
  const plain = Buffer.concat([decipher.update(Buffer.from(envelope.data, 'base64')), decipher.final()]);
  return JSON.parse(plain.toString('utf8'));
}
function encryptTokens(payload) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  return {
    version: 1, iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: encrypted.toString('base64'),
  };
}

const MAX_TOKENS = 5000;
const TOKEN_PATH = 'push/device-tokens.json';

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
    const { blobs } = await list({ prefix: TOKEN_PATH, token: storageToken });
    const blob = blobs.find(item => item.pathname === TOKEN_PATH);
    let tokens = [];
    if (blob) {
      const response = await fetch(blob.url, { cache: 'no-store' });
      if (!response.ok) throw new Error('Token store unavailable');
      const stored = decryptTokens(await response.json());
      if (Array.isArray(stored.tokens)) tokens = stored.tokens.filter(item =>
        item && typeof item.token === 'string' && typeof item.createdAt === 'string'
      );
    }
    const now = new Date().toISOString();
    const existing = tokens.find(item => item.token === token);
    if (existing) existing.lastSeenAt = now;
    else tokens.push({ token, platform: 'android', createdAt: now, lastSeenAt: now });
    tokens = tokens.slice(-MAX_TOKENS);
    await put(TOKEN_PATH, JSON.stringify(encryptTokens({ tokens, updatedAt: now })), {
      access: 'public', addRandomSuffix: false, allowOverwrite: true,
      contentType: 'application/json; charset=utf-8', token: storageToken,
    });
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('FCM device registration failed:', error);
    return res.status(503).json({ error: 'Push registration temporarily unavailable' });
  }
}
