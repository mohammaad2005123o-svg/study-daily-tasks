import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isHorizontalGesture,
  shouldOpenRtlDrawer,
  shouldCloseRtlDrawer,
} from '../src/drawer-gesture.js';

test('RTL drawer opens only after a leftward horizontal swipe', () => {
  assert.equal(shouldOpenRtlDrawer(-90, 8, 64), true);
  assert.equal(shouldOpenRtlDrawer(90, 8, 64), false);
  assert.equal(shouldOpenRtlDrawer(-40, 2, 64), false);
});

test('RTL drawer closes only after a rightward horizontal swipe', () => {
  assert.equal(shouldCloseRtlDrawer(90, 8, 64), true);
  assert.equal(shouldCloseRtlDrawer(-90, 8, 64), false);
  assert.equal(shouldCloseRtlDrawer(40, 2, 64), false);
});

test('vertical and diagonal gestures do not hijack scrolling', () => {
  assert.equal(isHorizontalGesture(20, 80), false);
  assert.equal(shouldOpenRtlDrawer(-80, 90, 64), false);
  assert.equal(shouldCloseRtlDrawer(80, 90, 64), false);
});

test('fast leftward swipe opens the RTL drawer with a shorter travel distance', () => {
  assert.equal(shouldOpenRtlDrawer(-46, 2, 64, -0.8), true);
  assert.equal(shouldOpenRtlDrawer(-46, 2, 64, -0.2), false);
  assert.equal(shouldOpenRtlDrawer(46, 2, 64, 0.8), false);
  assert.equal(shouldOpenRtlDrawer(-46, 40, 64, -0.8), false);
});


test('very quick mid-surface swipe opens with a short horizontal travel', () => {
  assert.equal(shouldOpenRtlDrawer(-36, 1, 64, -0.6), true);
  assert.equal(shouldOpenRtlDrawer(-36, 1, 64, -0.2), false);
  assert.equal(shouldOpenRtlDrawer(-36, 38, 64, -0.9), false);
});
