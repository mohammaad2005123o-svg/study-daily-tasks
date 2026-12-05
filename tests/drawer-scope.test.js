import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const pharmacy = readFileSync(new URL('../src/PharmacyHub.jsx', import.meta.url), 'utf8');
const drawer = readFileSync(new URL('../src/NavigationDrawer.jsx', import.meta.url), 'utf8');
const drawerCss = readFileSync(new URL('../src/navigation-drawer.css', import.meta.url), 'utf8');

test('drawer visibility and gesture listeners are scoped to the home screen', () => {
  assert.match(app, /open=\{showHomeDrawer && section === 'home'\}/);
  assert.match(app, /active=\{setupDone && section === 'home'\}/);
  assert.match(app, /if \(section !== 'home'\) setShowHomeDrawer\(false\)/);
});

test('tasks and pharmacy screens do not expose a drawer-opening control', () => {
  assert.doesNotMatch(app, /onOpenMenu/);
  assert.doesNotMatch(pharmacy, /onOpenMenu|فتح القائمة الجانبية/);
  assert.equal([...app.matchAll(/aria-label="فتح القائمة الجانبية"/g)].length, 1); // only the home toolbar owns the trigger
});

test('all drawer destinations remain real buttons with actionable callbacks', () => {
  for (const label of ['الرئيسية', 'المكتبة الصيدلانية', 'مركز الإشعارات', 'التحديثات', 'الإعدادات والتخصيص']) {
    assert.ok(drawer.includes(label), `Missing drawer destination: ${label}`);
  }
  assert.ok(drawer.includes('<button key={label} type="button"') && drawer.includes('onClick={action}'));
  assert.match(drawer, /onNotifications\?\.\(\)/);
  assert.match(drawer, /onUpdates\?\.\(\)/);
  assert.match(drawer, /onSettings\?\.\(\)/);
});

test('drawer backdrop is transparent and has no blur filter', () => {
  assert.match(drawerCss, /background: transparent !important/);
  assert.match(drawerCss, /backdrop-filter: none !important/);
  const backdrop = drawerCss.split('.sdt-drawer-layer .sdt-drawer-backdrop {')[1]?.split('}')[0] ?? '';
  assert.ok(!backdrop.includes('backdrop-filter:blur'));
  assert.ok(!drawerCss.includes('backdrop-filter:blur(14px)'));
  assert.ok(drawerCss.includes('backdrop-filter:none'));
});

test('drawer swipe ignores interactive controls in its opening zone', () => {
  const pointerDown = drawer.split('const onPointerDown = (event) => {')[1]?.split('const onPointerMove =')[0] ?? '';
  assert.ok(pointerDown.includes('button,a,input,textarea,select,label'));
  assert.ok(pointerDown.includes('[role="button"],[role="link"],[role="switch"]'));
});

test('closed RTL drawer captures opening swipes from the entire right half only', () => {
  const pointerDown = drawer.split('const onPointerDown = (event) => {')[1]?.split('const onPointerMove =')[0] ?? '';
  assert.ok(pointerDown.includes('const rightHalfStart = (window.innerWidth || 360) * 0.5'));
  assert.ok(pointerDown.includes('if (event.clientX < rightHalfStart) return;'));
  assert.ok(pointerDown.indexOf('event.clientX < rightHalfStart') < pointerDown.indexOf("gestureRef.current = { mode: 'open'"));
});
