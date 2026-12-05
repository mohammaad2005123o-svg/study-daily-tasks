import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const main = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const tasks = readFileSync(new URL('../src/TaskScreen.jsx', import.meta.url), 'utf8');
const drawer = readFileSync(new URL('../src/NavigationDrawer.jsx', import.meta.url), 'utf8');
const editor = readFileSync(new URL('../src/TaskEditor.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/motion-system.css', import.meta.url), 'utf8');
const drawerCss = readFileSync(new URL('../src/navigation-drawer.css', import.meta.url), 'utf8');

test('Motion for React is pinned and compatible with the existing React 18 app', () => {
  assert.equal(pkg.dependencies.react, '^18.3.1');
  assert.equal(pkg.dependencies['react-dom'], '^18.3.1');
  assert.equal(pkg.dependencies.motion, '14.14.0');
});

test('React lifecycle transitions replace the global MutationObserver runtime', () => {
  assert.ok(app.includes('AnimatePresence mode="wait"'));
  assert.ok(app.includes('<motion.div key={tasksView}'));
  assert.ok(app.includes("MotionConfig reducedMotion={appPreferences.reducedMotion ? 'always' : 'user'}"));
  assert.ok(!main.includes('installUiMotion'));
});

test('task cards use layout-aware entrance motion without changing task identity', () => {
  assert.ok(tasks.includes('<motion.article key={task.id} layout'));
  assert.ok(tasks.includes('delay: index * 0.045'));
});

test('drawer keeps its existing RTL pointer gestures and adds staggered React motion', () => {
  assert.ok(drawer.includes('shouldOpenRtlDrawer'));
  assert.ok(drawer.includes('shouldCloseRtlDrawer'));
  assert.ok(drawer.includes('<motion.nav'));
  assert.ok(drawer.includes('<motion.aside'));
  assert.ok(drawer.includes('gestureRef.current?.axis === \'horizontal\' ? 0'));
  assert.ok(drawer.includes('whileTap={{ scale: 0.96 }}'));
  assert.ok(drawerCss.includes('.sdt-drawer-layer .sdt-home-drawer {\\n  /* Motion for React owns panel transforms/opacity; disable legacy CSS keyframes. */\\n  animation: none !important;'));
  assert.ok(drawerCss.includes('.sdt-drawer-link {\\n  /* Stagger and entrance are driven by motion.button, not legacy CSS keyframes. */\\n  animation: none !important;'));
});

test('task editor uses React-driven enter and exit states while retaining close lifecycle', () => {
  assert.ok(editor.includes('setTimeout(() => setIsMounted(false)'));
  assert.ok(editor.includes('animate={isClosing ? { opacity: 0, y: 6, scale: 0.97 }'));
  assert.ok(editor.includes('<motion.div'));
});

test('shared motion tokens and OS reduced-motion CSS remain available to legacy surfaces', () => {
  for (const token of ['--motion-micro-duration: 180ms', '--motion-modal-enter-duration: 250ms', '--motion-modal-exit-duration: 200ms', '--motion-drawer-enter-duration: 350ms', '--motion-drawer-exit-duration: 250ms', '--motion-page-duration: 300ms', '--motion-list-duration: 300ms']) {
    assert.ok(css.includes(token), `Missing motion token: ${token}`);
  }
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
});
