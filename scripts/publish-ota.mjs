import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { zipSync } from 'fflate';
import { list, put } from '@vercel/blob';
import { shouldPublishOta, shouldSendUpdateAnnouncement } from './ota-policy.js';

if (!shouldPublishOta({
  explicitOptIn: process.env.PUBLISH_OTA,
  vercelEnv: process.env.VERCEL_ENV,
  githubActions: process.env.GITHUB_ACTIONS,
  githubRef: process.env.GITHUB_REF,
})) {
  console.log('Skipping OTA publication: set PUBLISH_OTA=true in an approved production context to publish intentionally.');
  process.exit(0);
}
const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) { console.log('Skipping OTA publication: BLOB_READ_WRITE_TOKEN is not configured in this environment.'); process.exit(0); }
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const nativeCompatibility = JSON.parse(await readFile('native-compatibility.json', 'utf8'));
if (!/^\\d+\\.\\d+\\.\\d+$/.test(nativeCompatibility.compatibilityVersion || '')) {
  throw new Error('native-compatibility.json must contain a valid compatibilityVersion.');
}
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
  version, url: bundle.url, sha256: checksum, webVersion: pkg.version, nativeVersion: nativeCompatibility.compatibilityVersion, nativeMinVersion: nativeCompatibility.compatibilityVersion,
  releaseNotes: process.env.OTA_RELEASE_NOTES?.trim() || 'تحسينات في الأداء والاستقرار وتجربة الاستخدام.', publishedAt: new Date().toISOString(),
};
await put('ota/latest.json', JSON.stringify(manifest), {
  access: 'public', addRandomSuffix: false, allowOverwrite: true,
  contentType: 'application/json; charset=utf-8', token,
});

const announcementId = 'study-pharma-' + version.replace(/[^A-Za-z0-9_-]/g, '-');
const adminToken = process.env.ANNOUNCEMENTS_ADMIN_TOKEN;
if (shouldSendUpdateAnnouncement({ explicitOptIn: process.env.SEND_UPDATE_ANNOUNCEMENT, adminToken })) {
  try {
    // The announcements endpoint atomically claims this ID, writes the in-app
    // announcement, and fans out to both per-device and legacy FCM registrations.
    const pushResponse = await fetch('https://stady-by-orabi-0-1.vercel.app/api/announcements', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + adminToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id: announcementId,
        title: 'تحديث جديد متاح • Study Pharma ' + pkg.version,
        body: 'يتوفر تحديث جديد للتطبيق. افتح التطبيق ثم انتقل إلى قسم التحديثات للتحقق من الإصدار الجديد.',
      }),
      signal: AbortSignal.timeout(30000),
    });
    const pushResult = await pushResponse.json().catch(() => ({}));
    if (!pushResponse.ok || pushResult.ok !== true) {
      throw new Error('Announcement endpoint returned HTTP ' + pushResponse.status + ': ' + String(pushResult.error || pushResult.message || 'no diagnostic returned'));
    }
    const delivery = pushResult.push || {};
    console.log(
      'Published update announcement ' + announcementId +
      ': sent=' + Number(delivery.sent || 0) +
      ', failed=' + Number(delivery.failed || 0) +
      ', registered=' + Number(delivery.registered || 0) +
      (pushResult.duplicate ? ', duplicate prevented' : '')
    );
  } catch (error) {
    console.error('OTA is published, but update notification delivery failed:', error);
  }
} else {
  console.log('OTA bundle published without an update announcement; SEND_UPDATE_ANNOUNCEMENT=true and an admin token are both required.');
}

console.log('Published OTA bundle ' + version + ' with SHA-256 ' + checksum);
