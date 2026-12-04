import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { zipSync } from 'fflate';
import { list, put } from '@vercel/blob';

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
  releaseNotes: 'إضافة ست مذاكرات جديدة إلى قسم المذاكرات في القسم العملي.', publishedAt: new Date().toISOString(),
};
await put('ota/latest.json', JSON.stringify(manifest), {
  access: 'public', addRandomSuffix: false, allowOverwrite: true,
  contentType: 'application/json; charset=utf-8', token,
});

const announcementId = 'study-pharma-139-' + version;
try {
  const { blobs: announcementBlobs } = await list({ prefix: 'announcements/latest.json', token });
  const previousBlob = announcementBlobs.find(blob => blob.pathname === 'announcements/latest.json');
  let previousItems = [];
  if (previousBlob) {
    const previousResponse = await fetch(previousBlob.url, { cache: 'no-store' });
    if (previousResponse.ok) {
      const previousPayload = await previousResponse.json();
      previousItems = Array.isArray(previousPayload.items) ? previousPayload.items : [];
    }
  }
  const announcement = {
    id: announcementId,
    title: 'تحديث جديد متاح • Study Pharma 1.3.9',
    body: 'أُضيفت ست مذاكرات جديدة إلى القسم العملي. افتح التطبيق ثم اضغط على رمز التحديث للتحقق من التحديث المتاح.',
    dateLabel: 'تحديث الإصدار 1.3.9',
    publishedAt: manifest.publishedAt,
    persistent: false,
  };
  await put('announcements/latest.json', JSON.stringify({
    items: [announcement, ...previousItems.filter(item => item.id !== announcementId)].slice(0, 49),
  }), {
    access: 'public', addRandomSuffix: false, allowOverwrite: true,
    contentType: 'application/json; charset=utf-8', token,
  });
  console.log('Published in-app update announcement after OTA manifest: ' + announcementId);
} catch (error) {
  console.error('OTA is published, but in-app announcement publication failed:', error);
}


const adminToken = process.env.ANNOUNCEMENTS_ADMIN_TOKEN;
if (adminToken) {
  try {
    const pushResponse = await fetch('https://stady-by-orabi-0-1.vercel.app/api/admin/push', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + adminToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'تحديث جديد متاح • Study Pharma 1.3.9',
        body: 'أُضيفت ست مذاكرات جديدة إلى القسم العملي. افتح التطبيق للتحقق من التحديث.',
        data: {
          type: 'app_update',
          nativeVersion: pkg.version,
          bundleVersion: version,
        },
      }),
      signal: AbortSignal.timeout(25000),
    });
    const pushResult = await pushResponse.json().catch(() => ({}));
    if (!pushResponse.ok || pushResult.ok !== true) {
      throw new Error('Push endpoint returned HTTP ' + pushResponse.status + ': ' + String(pushResult.error || pushResult.message || 'no diagnostic returned'));
    }
    console.log('Published update notification after OTA manifest: sent=' + pushResult.sent + ', failed=' + pushResult.failed);
  } catch (error) {
    console.error('OTA bundle is published, but update notification delivery failed:', error);
  }
} else {
  console.warn('OTA bundle is published; ANNOUNCEMENTS_ADMIN_TOKEN is unavailable, so no push notification was sent.');
}

console.log('Published OTA bundle ' + version + ' with SHA-256 ' + checksum);
