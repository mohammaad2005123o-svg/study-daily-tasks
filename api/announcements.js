import { list } from '@vercel/blob';

const welcomeAnnouncement = () => ({\n  id: 'study-byorabi-welcome-v1',\n  title: 'مرحباً بكم في تطبيقكم',\n  body: 'مرحباً بكم في تطبيقكم أتمنى لكم تجربة رائعة ومميزة',\n  dateLabel: 'رسالة ترحيبية دائمة',\n  publishedAt: '2026-12-03T00:00:00.000Z',\n  persistent: true,\n});\n\nexport default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const { blobs } = await list({ prefix: 'announcements/latest.json', token: process.env.BLOB_READ_WRITE_TOKEN });
    const blob = blobs.find(item => item.pathname === 'announcements/latest.json');
    if (!blob) return res.status(200).json({ items: [welcomeAnnouncement()] });
    const response = await fetch(blob.url, { cache: 'no-store' });
    if (!response.ok) throw new Error('Announcement store unavailable');
    const payload = await response.json();
    const items = Array.isArray(payload.items) ? payload.items : [];\n    const welcome = welcomeAnnouncement();\n    return res.status(200).json({ items: [welcome, ...items.filter(item => item.id !== welcome.id)].slice(0, 50) });
  } catch (error) {
    console.error('Announcements read error:', error);
    return res.status(200).json({ items: [welcomeAnnouncement()] });
  }
}
