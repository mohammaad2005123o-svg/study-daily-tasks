import { list } from '@vercel/blob';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const { blobs } = await list({ prefix: 'ota/latest.json', token: process.env.BLOB_READ_WRITE_TOKEN });
    const manifestBlob = blobs.find(blob => blob.pathname === 'ota/latest.json');
    if (!manifestBlob) return res.status(200).json({ available: false });
    const response = await fetch(manifestBlob.url, { cache: 'no-store' });
    if (!response.ok) throw new Error('Manifest storage unavailable');
    const manifest = await response.json();
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json(manifest);
  } catch (error) {
    console.error('OTA manifest error:', error);
    return res.status(503).json({ error: 'Update service temporarily unavailable' });
  }
}
