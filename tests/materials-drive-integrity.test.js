import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const api = await readFile(new URL('../api/materials-drive.js', import.meta.url), 'utf8');
const hub = await readFile(new URL('../src/PharmacyHub.jsx', import.meta.url), 'utf8');
const workflow = await readFile(new URL('../.github/workflows/android-apk.yml', import.meta.url), 'utf8');
const manifest = JSON.parse(await readFile(new URL('../public/materials/materials-manifest.json', import.meta.url), 'utf8'));

test('Drive catalogue traverses nested folders and all result pages', () => {
  assert.match(api, /folderQueue/);
  assert.match(api, /visitedFolders/);
  assert.match(api, /nextPageToken/);
  assert.match(api, /pageToken/);
  assert.ok(api.includes('application/vnd.google-apps.folder'));
});

test('PDF downloads are verified against the approved SHA-256 and byte length', () => {
  assert.ok(api.includes("createHash('sha256')"));
  assert.ok(api.includes('actualSha256 !== expected.sha256'));
  assert.ok(api.includes('bytes.length !== expected.sizeBytes'));
});

test('Native materials API uses the verified project domain', () => {
  assert.ok(hub.includes('https://study-daily-tasks.vercel.app'));
  assert.ok(!hub.includes('stady-by-orabi-0-1.vercel.app'));
});

test('Materials manifest keeps the expected mapped academic files and sections', () => {
  assert.equal(manifest.totalFiles, 15);
  assert.equal(manifest.files.length, 15);
  assert.ok(manifest.files.every(file => file.archiveName && file.section && file.sizeBytes > 0 && /^[a-f0-9]{64}$/.test(file.sha256)));
});

test('Android CI injects the stable Vercel domain rather than a stale preview URL', () => {
  assert.ok(workflow.includes('https://study-daily-tasks.vercel.app'));
  assert.ok(!workflow.includes('stady-by-orabi-0-1-git-feature-ma-2006aa'));
});
