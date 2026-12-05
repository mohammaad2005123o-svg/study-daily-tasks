import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('study log and linked task aggregate are committed in one Firestore batch', () => {
  const start = app.indexOf('const logStudyMinutes = async');
  const end = app.indexOf('const handleTimerComplete', start);
  const source = app.slice(start, end);
  assert.ok(source.includes('const batch = writeBatch(db)'));
  assert.ok(source.includes('batch.set(logRef, logEntry)'));
  assert.ok(source.includes('batch.update('));
  assert.ok(source.includes('await batch.commit()'));
  assert.ok(!source.includes('await addDoc('));
  assert.ok(!source.includes('await updateDoc('));
});

test('study log action is protected against concurrent duplicate taps', () => {
  assert.ok(app.includes('const studyLogSingleFlightRef = useRef(null)'));
  assert.ok(app.includes('studyLogSingleFlightRef.current = createSingleFlight()'));
  assert.ok(app.includes('studyLogSingleFlightRef.current(async () =>'));
});
