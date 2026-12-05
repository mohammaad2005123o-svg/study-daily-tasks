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

test('Motion for React is pinned and compatible with the existing React 18 app', () => {
  assert.equal(pkg.dependencies.react, '^18.3.1');
  assert.equal(pkg.dependencies['react-dom'], '^18.3.1');
  assert.equal(pkg.dependencies.motion, '14.14.0');
});

test('React lifecycle transitions replace the global MutationObserver runtime', () => {
  assert.match(app, /AnimatePresence mode="wait"/);
  assert.match(app, /<motion\\.div key=\\{tasksView\\}/);
  assert.match(app, /MotionConfig reducedMotion=\\{appPreferences\\.reducedMotion \\? 'always' : 'user'\\}/);
  assert.doesNotMatch(main, /installUiMotion/);
});

test('task cards use layout-aware entrance motion without changing task identity', () => {
  assert.match(tasks, /<motion\\.article key=\\{task\\.id\\} layout/);
  assert.match(tasks, /delay: index \\* 0\\.045/);
});

test('drawer keeps its existing RTL pointer gestures and adds staggered React motion', () => {
  assert.match(drawer, /shouldOpenRtlDrawer/);
  assert.match(drawer, /shouldCloseRtlDrawer/);
  assert.match(drawer, /<motion\\.nav/);
  assert.match(drawer, /whileTap=\\{\\{ scale: 0\\.96 \\}\\}/);
});

test('task editor uses React-driven enter and exit states while retaining close lifecycle', () => {
  assert.match(editor, /setTimeout\\(\\(\\) => setIsMounted\\(false\\)/);
  assert.match(editor, /animate=\\{isClosing \\? \\{ opacity: 0, y: 6, scale: 0\\.97 \\}/);
  assert.match(editor, /<motion\\.div/);
});

test('shared motion tokens and OS reduced-motion CSS remain available to legacy surfaces', () => {
  for (const token of ['--motion-micro-duration: 180ms', '--motion-modal-enter-duration: 250ms', '--motion-modal-exit-duration: 200ms', '--motion-drawer-enter-duration: 350ms', '--motion-drawer-exit-duration: 250ms', '--motion-page-duration: 300ms', '--motion-list-duration: 300ms']) {
    assert.ok(css.includes(token), `Missing motion token: ${token}`);
  }
  assert.match(css, /prefers-reduced-motion:\\s*reduce/);
});
