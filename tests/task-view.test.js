import test from 'node:test';
import assert from 'node:assert/strict';
import { getTasksForView } from '../src/task-view.js';

const tasks = [
  { id: 'past', date: '2026-12-04' },
  { id: 'today', date: '2026-12-05' },
  { id: 'future', date: '2026-12-06' },
  { id: 'unscheduled' },
];

test('day view returns only tasks scheduled for the selected date', () => {
  assert.deepEqual(getTasksForView(tasks, 'day', '2026-12-05', '2026-12-05').map(x => x.id), ['today']);
});

test('upcoming view returns only future-dated tasks', () => {
  assert.deepEqual(getTasksForView(tasks, 'upcoming', '2026-12-05', '2026-12-05').map(x => x.id), ['future']);
});

test('all view preserves every task including unscheduled tasks', () => {
  assert.deepEqual(getTasksForView(tasks, 'all', '2026-12-05', '2026-12-05'), tasks);
});
