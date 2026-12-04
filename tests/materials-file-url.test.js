import test from 'node:test';
import assert from 'node:assert/strict';
import { isTrustedPdfMaterial, parseTrustedMaterialUrl } from '../src/materials-file-url.js';

test('accepts trusted HTTPS material URLs and default HTTPS port', () => {
  assert.equal(parseTrustedMaterialUrl('https://orhopdlwjosqup05.public.blob.vercel-storage.com/file.pdf')?.hostname, 'orhopdlwjosqup05.public.blob.vercel-storage.com');
  assert.equal(parseTrustedMaterialUrl('https://orhopdlwjosqup05.public.blob.vercel-storage.com:443/file.pdf')?.protocol, 'https:');
});

test('rejects non-HTTPS, lookalike hosts, credentials, and nonstandard ports', () => {
  for (const url of [
    'http://orhopdlwjosqup05.public.blob.vercel-storage.com/file.pdf',
    'https://orhopdlwjosqup05.public.blob.vercel-storage.com.evil.example/file.pdf',
    'https://user@orhopdlwjosqup05.public.blob.vercel-storage.com/file.pdf',
    'https://user:pass@orhopdlwjosqup05.public.blob.vercel-storage.com/file.pdf',
    'https://orhopdlwjosqup05.public.blob.vercel-storage.com:444/file.pdf',
    '',
    null
  ]) assert.equal(parseTrustedMaterialUrl(url), null, String(url));
});

test('requires PDF content type for internal PDF material operations', () => {
  assert.equal(isTrustedPdfMaterial({ url: 'https://orhopdlwjosqup05.public.blob.vercel-storage.com/a.pdf', contentType: 'application/pdf' }), true);
  assert.equal(isTrustedPdfMaterial({ url: 'https://orhopdlwjosqup05.public.blob.vercel-storage.com/a.pdf', contentType: 'text/html' }), false);
  assert.equal(isTrustedPdfMaterial({ url: 'https://evil.example/a.pdf', contentType: 'application/pdf' }), false);
});
