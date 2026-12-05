import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/motion-system.css', import.meta.url), 'utf8');
const motion = readFileSync(new URL('../src/ui-motion.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
const editor = readFileSync(new URL('../src/TaskEditor.jsx', import.meta.url), 'utf8');
const drawer = readFileSync(new URL('../src/NavigationDrawer.jsx', import.meta.url), 'utf8');
const drawerCss = readFileSync(new URL('../src/navigation-drawer.css', import.meta.url), 'utf8');

test('global motion timing tokens are centralized and match the product motion spec', () => {
  for (const token of ['--motion-micro-duration: 180ms', '--motion-modal-enter-duration: 250ms', '--motion-modal-exit-duration: 200ms', '--motion-drawer-enter-duration: 350ms', '--motion-drawer-exit-duration: 250ms', '--motion-drawer-opacity-enter-duration: 300ms', '--motion-drawer-opacity-exit-duration: 200ms', '--motion-page-duration: 300ms', '--motion-list-duration: 300ms', '--motion-list-stagger: 45ms']) {
    assert.ok(css.includes(token), `Missing motion token: ${token}`);
  }
});

test('motion animations use compositor-friendly transform and opacity only', () => {
  assert.match(css, /transition-property: transform, opacity/);
  assert.match(motion, /element\.animate\(frames, options\)/);
  assert.match(motion, /transform: 'translate3d/);
  assert.match(motion, /opacity: 0/);
  assert.doesNotMatch(motion, /\b(?:width|height|top|left|margin)\s*:/);
});

test('reduced motion preference is respected by CSS and Web Animations API', () => {
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(motion, /prefersReducedMotion\(\)/);
  assert.match(motion, /element\.dataset\.motionAnimated = 'true'/);
});

test('motion runtime is installed once from the app entry point', () => {
  assert.match(main, /installUiMotion\(\)/);
  assert.match(main, /motion-system\.css/);
});

test('task editor remains mounted for the 200ms exit transition', () => {
  assert.match(editor, /setTimeout\(\(\) => setIsMounted\(false\)/);
  assert.match(editor, /isClosing \? "is-closing"/);
  assert.match(css, /\.sdt-task-editor\.is-closing/);
  assert.match(css, /pharma-modal-out var\(--motion-modal-exit-duration\)/);
  assert.doesNotMatch(motion, /const POPUP_SELECTOR = .*sdt-task-editor/);
});

test('navigation drawer uses the specified asymmetric open and close timing', () => {
  assert.match(drawer, /var\(--motion-drawer-enter-duration\)/);
  assert.match(drawer, /var\(--motion-drawer-exit-duration\)/);
  assert.match(drawer, /var\(--motion-drawer-opacity-enter-duration\)/);
  assert.match(drawerCss, /--motion-drawer-ease: cubic-bezier\(0\.22, 1, 0\.36, 1\)/);
});
