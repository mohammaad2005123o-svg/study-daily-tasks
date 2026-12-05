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
const workspaceCss = readFileSync(new URL('../src/workspace-v2.css', import.meta.url), 'utf8');
const pharmacy = readFileSync(new URL('../src/PharmacyHub.jsx', import.meta.url), 'utf8');

test('Motion for React is pinned and compatible with the existing React 18 app', () => {
  assert.equal(pkg.dependencies.react, '^18.3.1');
  assert.equal(pkg.dependencies['react-dom'], '^18.3.1');
  assert.equal(pkg.dependencies.motion, '15.0.1');
});

test('workspace transitions use a single MotionValue layer and preserve reduced-motion settings', () => {
  assert.ok(app.includes('const workspaceX = useMotionValue(0)'));
  assert.ok(app.includes('style={{ x: workspaceX, willChange: \'transform\' }}'));
  assert.ok(app.includes("MotionConfig reducedMotion={appPreferences.reducedMotion ? 'always' : 'user'}"));
  assert.ok(app.includes("classList.contains('sdt-reduce-motion')"));
  assert.ok(!app.includes('AnimatePresence'));
  assert.ok(!main.includes('installUiMotion'));
});

test('workspace swipe does not compete with the RTL drawer right-half gesture zone', () => {
  const downHandler = app.split('const handleTasksPointerDown = event => {')[1]?.split('const handleTasksPointerMove =')[0] ?? '';
  assert.ok(downHandler.includes('event.clientX >= (window.innerWidth || 360) * 0.5'));
  assert.ok(downHandler.indexOf('event.clientX >= (window.innerWidth || 360) * 0.5') > downHandler.indexOf('const target ='));
});

test('workspace swipe follows the pointer with a shared MotionValue and spring settle', () => {
  assert.ok(app.includes('useMotionValue(0)'));
  assert.ok(app.includes('onPointerMove={handleTasksPointerMove}'));
  assert.ok(app.includes('workspaceX.set('));
  assert.ok(app.includes('velocityX * 0.16'));
  assert.ok(app.includes('stiffness: 430'));
  assert.ok(!app.includes('handleTasksTouchStart'));
  assert.ok(!app.includes('handleTasksTouchEnd'));
  const moveHandler = app.split('const handleTasksPointerMove = event => {')[1]?.split('const finishTasksPointerGesture =')[0] ?? '';
  assert.ok(moveHandler.includes('workspaceX.set('));
  assert.ok(!moveHandler.includes('setTasksView('), 'pointermove must not rerender React');
});

test('timer clock does not rerender the task workspace while the task view is active', () => {
  assert.ok(app.includes("if (tasksViewRef.current === 'focus') setSecondsLeft(remaining)"));
  assert.ok(app.includes('setInterval(tick, 1000)'));
});

test('workspace swipe follows the pointer and uses velocity-aware spring settling', () => {
  assert.ok(app.includes('onPointerMove={handleTasksPointerMove}'));
  assert.ok(app.includes('workspaceX.set('));
  assert.ok(app.includes('velocityX * 0.16'));
  assert.ok(app.includes('stiffness: 430'));
  assert.ok(app.includes('allowedDirection'));
  assert.ok(!app.includes('handleTasksTouchStart'));
  assert.ok(!app.includes('handleTasksTouchEnd'));
  const moveHandler = app.split('const handleTasksPointerMove = event => {')[1]?.split('const finishTasksPointerGesture =')[0] ?? '';
  assert.ok(moveHandler.includes('workspaceX.set('));
  assert.ok(!moveHandler.includes('setTasksView('), 'pointermove must not rerender React');
});

test('timer clock avoids rerendering the task screen while it is not visible', () => {
  assert.ok(app.includes("if (tasksViewRef.current === 'focus') setSecondsLeft(remaining)"));
  assert.ok(app.includes('setInterval(tick, 1000)'));
});

test('PDF pinch preview avoids rerendering PDF canvases for every touchmove', () => {
  const pinchEffect = pharmacy.split("const onMove = event => {")[1]?.split("const onEnd =")[0] ?? '';
  assert.ok(pinchEffect.includes('viewerPreviewRef.current.style.transform'));
  assert.ok(!pinchEffect.includes('setZoom('));
  const pinchEnd = pharmacy.split("const onEnd = event => {")[1]?.split("node.addEventListener('touchstart'")[0] ?? '';
  assert.ok(pinchEnd.includes('setZoom(committedZoom)'));
  assert.ok(pharmacy.includes('ref={viewerPreviewRef}'));
  assert.ok(pharmacy.includes('transformOrigin:\'top center\''));
});

test('task cards avoid layout measurement and stagger delays on the interaction path', () => {
  assert.ok(tasks.includes('<motion.article key={task.id} initial={{ opacity: 0, y: 6 }}'));
  assert.ok(!tasks.includes('key={task.id} layout'));
  assert.ok(!tasks.includes('delay: index * 0.045'));
});

test('home pull-to-refresh writes per-frame visual values without rerendering the app', () => {
  assert.ok(app.includes('pullDistanceRef.current = distance'));
  assert.ok(app.includes('pullIndicatorRef.current'));
  const moveHandler = app.split('const handleHomeTouchMove = event => {')[1]?.split('const handleHomeTouchEnd =')[0] ?? '';
  assert.ok(moveHandler.includes('indicator.style.setProperty'));
  assert.ok(!moveHandler.includes('setPullDistance(Math.min('));
});

test('Motion-owned page and task transforms are not overridden by legacy CSS animations', () => {
  const pageRule = workspaceCss.split('.sdt-v2-page-transition{')[1]?.split('}')[0] ?? '';
  const taskRule = workspaceCss.split('.sdt-v2-task-row{')[1]?.split('}')[0] ?? '';
  assert.ok(!pageRule.includes('animation:'));
  assert.ok(!taskRule.includes('animation:'));
  assert.ok(!taskRule.includes('transform'));
  assert.ok(!workspaceCss.includes('@keyframes sdt-v2-page-in'));
  assert.ok(!workspaceCss.includes('@keyframes sdt-v2-row-in'));
});

test('drawer pointer movement updates MotionValues without React state renders', () => {
  assert.ok(drawer.includes('shouldOpenRtlDrawer'));
  assert.ok(drawer.includes('shouldCloseRtlDrawer'));
  assert.ok(drawer.includes('useMotionValue'));
  assert.ok(drawer.includes('panelX.set(nextX)'));
  assert.ok(drawer.includes('panelOpacity.set('));
  assert.ok(drawer.includes('<motion.aside'));
  const moveHandler = drawer.split('const onPointerMove = (event) => {')[1]?.split('const onPointerUp =')[0] ?? '';
  assert.ok(moveHandler.includes('panelX.set('));
  assert.ok(moveHandler.includes('if (!g.activated)'));
  assert.equal(moveHandler.split('setGestureActive(').length - 1, 1);
  assert.equal(moveHandler.split('setEdgeDragging(').length - 1, 1);
  assert.ok(!moveHandler.includes('setDragX('));
  assert.ok(!drawer.includes('whileTap={{ scale: 0.96 }}'));
  assert.ok(drawerCss.includes('.sdt-drawer-layer .sdt-home-drawer.is-dragging'));
});


test('task editor uses React-driven enter and exit states while retaining close lifecycle', () => {
  assert.ok(editor.includes('setTimeout(() => setIsMounted(false)'));
  assert.ok(editor.includes('animate={isClosing ? { opacity: 0, y: 6, scale: 0.97 }'));
  assert.ok(editor.includes('<motion.div'));
});

test('shared motion defaults avoid global transforms and preserve reduced-motion support', () => {
  assert.ok(css.includes('transition: opacity 90ms linear'));
  assert.ok(!css.includes('transition-property: transform, opacity'));
  assert.ok(!css.includes('svg {'));
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));
});
