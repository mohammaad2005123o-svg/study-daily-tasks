const api = process.env.VITE_MATERIALS_API_BASE_URL || 'https://study-daily-tasks.vercel.app';
const response = await fetch(new URL('/api/materials', api), { headers: { Accept: 'application/json' } });
if (!response.ok) throw new Error(`Materials API returned ${response.status}`);
const payload = await response.json();
if (!Array.isArray(payload.files) || payload.files.length !== 6) {
  throw new Error(`Expected six microbiology PDFs, received ${payload.files?.length ?? 'invalid response'}`);
}
const allowedHost = 'orhopdlwjosqup05.public.blob.vercel-storage.com';
const accessFailures = [];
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
  // Some object stores deny HEAD while allowing public GET. Probe only the
  // first five bytes so CI verifies real readability without downloading PDFs.
  const probe = await fetch(url, { headers: { Range: 'bytes=0-4' } });
  const contentType = String(probe.headers.get('content-type') || '').toLowerCase();
  if (!probe.ok || !contentType.includes('application/pdf')) {
    accessFailures.push(`${name}: HTTP ${probe.status}, content-type ${contentType || 'missing'}`);
    await probe.body?.cancel();
    continue;
  }
  const reader = probe.body?.getReader();
  if (!reader) {
    accessFailures.push(`${name}: response body missing`);
    continue;
  }
  const { value } = await reader.read();
  await reader.cancel();
  const signature = new TextDecoder().decode((value || new Uint8Array()).slice(0, 5));
  if (signature !== '%PDF-') accessFailures.push(`${name}: invalid PDF signature`);
}
if (accessFailures.length) throw new Error(`PDF storage access failed for ${accessFailures.length}/${payload.files.length} files: ${accessFailures.join(' | ')}`);
console.log('Verified six HTTPS microbiology-only PDF files and their remote PDF content types.');
