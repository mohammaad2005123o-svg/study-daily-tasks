import { readFile } from 'node:fs/promises';

const path = new URL('../public/materials/materials-manifest.json', import.meta.url);
const manifest = JSON.parse(await readFile(path, 'utf8'));
const files = manifest.files;

const expectedSections = {
  'الأحياء الدقيقة': 8,
  'كيمياء الصيدلة': 1,
  'العقاقير٢': 1,
  'القسم العملي / الملفات والملخصات': 4,
  'القسم العملي / دليل طريقة العمل والمخططات': 1,
};

if (!Array.isArray(files) || files.length !== 15 || manifest.totalFiles !== 15) {
  throw new Error(`Expected 15 permitted PDF entries; received ${files?.length ?? 'invalid'}`);
}

const counts = Object.fromEntries(Object.keys(expectedSections).map(section => [section, 0]));
const names = new Set();
let totalBytes = 0;

for (const file of files) {
  if (!file || typeof file.title !== 'string' || !file.title.trim()) {
    throw new Error('A manifest entry has no display title');
  }
  if (!file.archiveName?.toLowerCase().endsWith('.pdf') || file.mimeType !== 'application/pdf') {
    throw new Error(`Invalid PDF metadata: ${file.title}`);
  }
  if (!Number.isSafeInteger(file.sizeBytes) || file.sizeBytes <= 0) {
    throw new Error(`Invalid byte size: ${file.title}`);
  }
  if (!/^[a-f0-9]{64}$/i.test(file.sha256 || '')) {
    throw new Error(`Missing or invalid SHA-256: ${file.title}`);
  }
  if (file.status !== 'verified-in-chat-archive') {
    throw new Error(`Unexpected source verification status: ${file.title}`);
  }
  if (!(file.section in counts)) {
    throw new Error(`Unexpected destination section: ${file.section}`);
  }
  if (names.has(file.archiveName)) {
    throw new Error(`Duplicate archive filename: ${file.archiveName}`);
  }
  if (/مقرر الأدوية|مقرر_الأدوية|الأدوية عملي/.test(file.title + ' ' + file.archiveName)) {
    throw new Error('Medication-course files are not permitted in this teen workflow');
  }
  names.add(file.archiveName);
  counts[file.section] += 1;
  totalBytes += file.sizeBytes;
}

for (const [section, expected] of Object.entries(expectedSections)) {
  if (counts[section] !== expected) {
    throw new Error(`Section mapping mismatch for ${section}: expected ${expected}, got ${counts[section]}`);
  }
}

if (totalBytes !== manifest.totalBytes || totalBytes !== 392124808) {
  throw new Error(`Manifest byte total mismatch: ${totalBytes}`);
}

console.log(`Validated ${files.length} permitted PDFs, ${totalBytes} bytes, unique names, SHA-256 metadata, and all destination section counts.`);
console.log('This is a manifest/source check only; authenticated Drive visibility and downloaded-byte hashes require runtime verification.');
