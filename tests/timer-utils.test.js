import test from 'node:test';
import assert from 'node:assert/strict';
import { getElapsedSeconds } from '../src/timer-utils.js';

test('elapsed seconds accumulate across pause and resume segments', () => {
  assert.equal(getElapsedSeconds(120, 10_000, 15_500), 125);
  assert.equal(getElapsedSeconds(125, 20_000, 25_900), 130);
});

test('invalid or reversed timestamps do not add elapsed time', () => {
  assert.equal(getElapsedSeconds(30, null, 50_000), 30);
  assert.equal(getElapsedSeconds(30, 50_000, 40_000), 30);
  assert.equal(getElapsedSeconds(-5, 10_000, 15_000), 0);
});

test('sub-second elapsed time is rounded down', () => {
  assert.equal(getElapsedSeconds(0, 10_000, 10_999), 0);
  assert.equal(getElapsedSeconds(0, 10_000, 11_000), 1);
});
