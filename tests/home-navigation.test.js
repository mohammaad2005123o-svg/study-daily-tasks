import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const settings = readFileSync(new URL('../src/AppSettings.jsx', import.meta.url), 'utf8');
const preferences = readFileSync(new URL('../src/app-preferences.js', import.meta.url), 'utf8');

test('home keeps its original hero and workspace while removing quick access', () => {
  assert.doesNotMatch(app, /QUICK ACCESS|الوصول السريع/);
  assert.match(app, /sdt-home-hero/);
  assert.match(app, /YOUR WORKSPACE/);
  assert.match(app, /المهام والتركيز/);
  assert.match(app, /المكتبة الصيدلانية/);
});

test('RTL drawer trigger and panel are fixed to the physical right edge', () => {
  assert.match(css, /\.sdt-edge-drawer-trigger\s*\{[^}]*right:0!important;[^}]*left:auto!important;/s);
  assert.match(css, /\.sdt-home-drawer-redesign\s*\{[^}]*right:0!important;[^}]*left:auto!important;/s);
});

test('font is fixed at 100 percent without a visible font control or notice', () => {
  assert.match(css, /html\s*\{\s*font-size:\s*100%\s*!important;/);
  assert.doesNotMatch(settings, /font-scale|حجم النصوص|ثابت على 100%/);
  assert.match(preferences, /const fontScale = 1;/);
});
