import { put } from '@vercel/blob';
import { randomUUID, timingSafeEqual } from 'node:crypto';

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && timingSafeEqual(left, right);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const expected = process.env.ANNOUNCEMENTS_ADMIN_TOKEN;
  const supplied = (req.headers.authorization || '').replace(/^Bearer\\s+/i, '');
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
    await put('announcements/' + Date.now() + '-' + item.id + '.json', JSON.stringify(item), {
      access: 'public', addRandomSuffix: false, contentType: 'application/json; charset=utf-8',
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return res.status(201).json({ ok: true, item });
  } catch (error) {
    console.error('Announcement publish failed:', error);
    return res.status(500).json({ error: 'Announcement publish failed' });
  }
}
