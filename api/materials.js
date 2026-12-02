import { list } from '@vercel/blob';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  // The Capacitor Android WebView uses https://localhost, so allow this public read-only endpoint cross-origin access.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Accept, Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'Blob storage is not configured' });
  }
  try {
    const result = await list({ limit: 100 });
    const files = (result.blobs || [])
      .filter(blob => /\.pdf$/i.test(blob.pathname || blob.url || ''))
      .map(blob => ({
        pathname: blob.pathname,
        name: (blob.pathname || '').split('/').pop() || 'document.pdf',
        url: blob.url,
        size: blob.size,
        uploadedAt: blob.uploadedAt,
        contentType: 'application/pdf'
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    return res.status(200).json({ files, count: files.length });
  } catch (error) {
    console.error('Blob materials list failed:', error);
    return res.status(500).json({ error: 'Unable to read PDF materials' });
  }
}
