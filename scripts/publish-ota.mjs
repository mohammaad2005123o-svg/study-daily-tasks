import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { zipSync } from 'fflate';
import { put } from '@vercel/blob';

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
  console.log('Skipping OTA publication for non-production Vercel deployment.');
  process.exit(0);
}
const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) { console.log('Skipping OTA publication: BLOB_READ_WRITE_TOKEN is not configured in this environment.'); process.exit(0); }
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const commit = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || 'local-build').slice(0, 8);
const version = pkg.version + '.' + Date.now();

async function collect(dir, prefix = '') {
  const result = {};
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) Object.assign(result, await collect(full, relative));
    else result[relative] = new Uint8Array(await readFile(full));
  }
  return result;
}

const files = await collect('dist');
if (!files['index.html']) throw new Error('dist/index.html missing; refusing to publish an invalid OTA bundle.');
const archive = zipSync(files, { level: 6 });
const checksum = createHash('sha256').update(archive).digest('hex');
const bundle = await put('ota/' + version + '.zip', archive, {
  access: 'public', addRandomSuffix: false, allowOverwrite: true,
  contentType: 'application/zip', token,
});
const manifest = {
  version, url: bundle.url, sha256: checksum, nativeVersion: pkg.version, nativeMinVersion: '1.3.3',
  releaseNotes: 'تحسينات في الأداء والاستقرار والواجهة.', publishedAt: new Date().toISOString(),
};
await put('ota/latest.json', JSON.stringify(manifest), {
  access: 'public', addRandomSuffix: false, allowOverwrite: true,
  contentType: 'application/json; charset=utf-8', token,
});
console.log('Published OTA bundle ' + version + ' with SHA-256 ' + checksum);
