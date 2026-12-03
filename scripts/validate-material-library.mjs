const api = process.env.VITE_MATERIALS_API_BASE_URL || 'https://study-daily-tasks.vercel.app';
const response = await fetch(new URL('/api/materials', api), { headers: { Accept: 'application/json' } });
if (!response.ok) throw new Error(`Materials API returned ${response.status}`);
const payload = await response.json();
if (!Array.isArray(payload.files) || payload.files.length !== 6) {
  throw new Error(`Expected six microbiology PDFs, received ${payload.files?.length ?? 'invalid response'}`);
}
const allowedHost = 'orhopdlwjosqup05.public.blob.vercel-storage.com';
for (const file of payload.files) {
  const name = String(file.pathname || file.name || '');
  let url;
  try { url = new URL(file.url); } catch { throw new Error(`Invalid PDF URL: ${name}`); }
  if (!/أحياء دقيقة|الأحياء الدقيقة|الاحياء الدقيقة|احياء دقيقة|الأحياء الدقيقه/.test(name)) {
    throw new Error(`Non-microbiology file found in the microbiology library: ${name}`);
  }
  if (file.contentType !== 'application/pdf' || url.protocol !== 'https:' || url.hostname !== allowedHost || !Number(file.size)) {
    throw new Error(`Unsafe or invalid PDF metadata: ${name}`);
  }
  const head = await fetch(url, { method: 'HEAD' });
  if (!head.ok || !String(head.headers.get('content-type') || '').toLowerCase().includes('application/pdf')) {
    throw new Error(`PDF storage check failed for: ${name} (HTTP ${head.status})`);
  }
}
console.log('Verified six HTTPS microbiology-only PDF files and their remote PDF content types.');
