import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const settings = readFileSync(new URL('../src/AppSettings.jsx', import.meta.url), 'utf8');
const preferences = readFileSync(new URL('../src/app-preferences.js', import.meta.url), 'utf8');

test('home navigation has no duplicate quick-access panel', () => {
  assert.doesNotMatch(app, /QUICK ACCESS|الوصول السريع/);
  assert.match(app, /المهام والتركيز/);
  assert.match(app, /المكتبة الصيدلانية/);
  assert.doesNotMatch(app, /Pharma Plus/);
});

test('RTL drawer and edge trigger are anchored to the physical right edge', () => {
  assert.match(css, /\.sdt-edge-drawer-trigger\s*\{[^}]*right:0!important;[^}]*left:auto!important;/s);
  assert.match(css, /\.sdt-home-drawer-redesign\s*\{[^}]*right:0!important;[^}]*left:auto!important;/s);
});

test('font size is fixed at 90 percent and has no user slider', () => {
  assert.match(css, /html\s*\{\s*font-size:\s*90%\s*!important;/);
  assert.doesNotMatch(settings, /font-scale|حجم النصوص/);
  assert.match(preferences, /const fontScale = 0\.9/);
});
