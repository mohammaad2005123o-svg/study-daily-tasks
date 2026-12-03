import { list, put } from '@vercel/blob';
import { randomUUID, timingSafeEqual } from 'node:crypto';

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && timingSafeEqual(left, right);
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
  const expected = process.env.ANNOUNCEMENTS_ADMIN_TOKEN;
  const supplied = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!expected || !safeEqual(supplied, expected)) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const { title, body, url } = req.body || {};
    if (typeof title !== 'string' || title.trim().length < 2 || title.length > 100 ||
        typeof body !== 'string' || body.trim().length < 2 || body.length > 2000) {
      return res.status(400).json({ error: 'Invalid announcement content' });
    }
    let safeUrl = null;
    if (url) {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') return res.status(400).json({ error: 'Only HTTPS links are allowed' });
      safeUrl = parsed.href;
    }
    const item = {
      id: randomUUID(), title: title.trim(), body: body.trim(), url: safeUrl,
      dateLabel: new Intl.DateTimeFormat('ar', { dateStyle: 'medium' }).format(new Date()),
      publishedAt: new Date().toISOString(),
    };
    const { blobs } = await list({ prefix: 'announcements/latest.json', token: process.env.BLOB_READ_WRITE_TOKEN });
    const existing = blobs.find(blob => blob.pathname === 'announcements/latest.json');
    let items = [];
    if (existing) {
      const response = await fetch(existing.url, { cache: 'no-store' });
      if (response.ok) {
        const current = await response.json();
        if (Array.isArray(current.items)) items = current.items;
      }
    }
    items = [item, ...items].slice(0, 50);
    await put('announcements/latest.json', JSON.stringify({ items }), {
      access: 'public', addRandomSuffix: false, allowOverwrite: true,
      contentType: 'application/json; charset=utf-8', token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return res.status(201).json({ ok: true, item });
  } catch (error) {
    console.error('Announcement publish failed:', error);
    return res.status(500).json({ error: 'Announcement publish failed' });
  }
}
