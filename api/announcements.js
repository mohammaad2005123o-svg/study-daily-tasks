import { list } from '@vercel/blob';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const { blobs } = await list({ prefix: 'announcements/', token: process.env.BLOB_READ_WRITE_TOKEN });
    const selected = blobs.filter(blob => blob.pathname.endsWith('.json'))
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)).slice(0, 50);
    const items = await Promise.all(selected.map(async blob => {
      const response = await fetch(blob.url);
      return response.ok ? response.json() : null;
    }));
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json({ items: items.filter(Boolean) });
  } catch (error) {
    console.error('Announcements read error:', error);
    return res.status(200).json({ items: [] });
  }
}
