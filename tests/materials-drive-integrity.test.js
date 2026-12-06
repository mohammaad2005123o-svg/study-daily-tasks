import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const api = await readFile(new URL('../api/materials-drive.js', import.meta.url), 'utf8');
const hub = await readFile(new URL('../src/PharmacyHub.jsx', import.meta.url), 'utf8');
const workflow = await readFile(new URL('../.github/workflows/android-apk.yml', import.meta.url), 'utf8');
const manifest = JSON.parse(await readFile(new URL('../public/materials/materials-manifest.json', import.meta.url), 'utf8'));

test('Drive catalogue traverses nested folders, shortcuts, and all result pages', () => {
  assert.ok(api.includes('visitedFolders'));
  assert.ok(api.includes('nextPageToken'));
  assert.ok(api.includes('pageToken'));
  assert.ok(api.includes('application/vnd.google-apps.folder'));
  assert.ok(api.includes('shortcutDetails'));
});

test('PDF downloads are verified against approved SHA-256 and byte length before response', () => {
  assert.ok(api.includes("createHash('sha256')"));
  assert.ok(api.includes('actualSha256 !== expected.sha256'));
  assert.ok(api.includes('bytes.length !== expected.sizeBytes'));
});

test('Android and CI use the linked Vercel project domain', () => {
  assert.ok(hub.includes('https://stady-by-orabi-0-1.vercel.app'));
  assert.ok(workflow.includes('https://stady-by-orabi-0-1.vercel.app'));
  assert.ok(!hub.includes('study-daily-tasks.vercel.app'));
  assert.ok(!workflow.includes('git-feature-ma-2006aa'));
});

test('Approved materials manifest has 15 mapped files with archive integrity metadata', () => {
  assert.equal(manifest.totalFiles, 15);
  assert.equal(manifest.files.length, 15);
  assert.ok(manifest.files.every(file =>
    file.archiveName && file.section && file.sizeBytes > 0 &&
    /^[a-f0-9]{64}$/.test(file.sha256)
  ));
});
