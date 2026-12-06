import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const appSource = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
const pharmacySource = await readFile(new URL('../src/PharmacyHub.jsx', import.meta.url), 'utf8');

test('pharmacy receives app-scoped Firebase identity instead of an out-of-scope Tasks variable', () => {
  assert.match(appSource, /const \[firebaseUser,\s*setFirebaseUser\]/);
  assert.match(appSource, /<PharmacyHub[^>]*user=\{firebaseUser\}/);
  assert.doesNotMatch(appSource, /<PharmacyHub[^>]*user=\{user\}/);
});

test('pharmacy waits for Firebase initialization before requesting the authenticated catalogue', () => {
  assert.match(appSource, /ensureFirebaseAuthenticated\(\)/);
  assert.match(appSource, /authReady=\{firebaseAuthReady\}/);
  assert.match(pharmacySource, /page !== 'files' \|\| !authReady/);
  assert.match(pharmacySource, /\[page, authReady, materials\.length, materialsError, user\]/);
});


test('native Android materials API uses the verified Vercel project domain', () => {
  assert.match(pharmacySource, /https:\/\/stady-by-orabi-0-1\.vercel\.app/);
  assert.doesNotMatch(pharmacySource, /study-daily-tasks\.vercel\.app/);
});
