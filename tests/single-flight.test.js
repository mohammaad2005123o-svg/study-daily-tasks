import test from 'node:test';
import assert from 'node:assert/strict';
import { createSingleFlight } from '../src/single-flight.js';

test('single-flight rejects a concurrent duplicate while the first operation is pending', async () => {
  const run = createSingleFlight();
  let release;
  let calls = 0;
  const pending = run(() => new Promise(resolve => {
    calls += 1;
    release = resolve;
  }));
  const duplicate = await run(async () => {
    calls += 1;
    return true;
  });

  assert.equal(duplicate, false);
  assert.equal(calls, 1);
  release(true);
  assert.equal(await pending, true);
});

test('single-flight releases its lock after success and failure', async () => {
  const run = createSingleFlight();
  assert.equal(await run(async () => 'saved'), 'saved');
  await assert.rejects(run(async () => { throw new Error('write failed'); }), /write failed/);
  assert.equal(await run(async () => 'retry'), 'retry');
});
