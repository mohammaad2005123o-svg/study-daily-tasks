import test from 'node:test';
import assert from 'node:assert/strict';
import { getTasksForView, getTaskScopeCounts } from '../src/task-view.js';

const tasks = [
  { id: 'past', date: '2026-12-04' },
  { id: 'past-done', date: '2026-12-03', completed: true },
  { id: 'today', date: '2026-12-05' },
  { id: 'future', date: '2026-12-06' },
  { id: 'unscheduled' },
];

test('day view returns tasks scheduled for selected date', () => {
  assert.deepEqual(getTasksForView(tasks, 'day', '2026-12-05', '2026-12-05').map(x => x.id), ['today']);
});

test('upcoming view returns future-dated tasks', () => {
  assert.deepEqual(getTasksForView(tasks, 'upcoming', '2026-12-05', '2026-12-05').map(x => x.id), ['future']);
});

test('overdue view excludes completed tasks', () => {
  assert.deepEqual(getTasksForView(tasks, 'overdue', '2026-12-05', '2026-12-05').map(x => x.id), ['past']);
});

test('inbox contains only tasks without a date', () => {
  assert.deepEqual(getTasksForView(tasks, 'inbox', '2026-12-05', '2026-12-05').map(x => x.id), ['unscheduled']);
});

test('all view preserves every task including completed and unscheduled tasks', () => {
  assert.deepEqual(getTasksForView(tasks, 'all', '2026-12-05', '2026-12-05'), tasks);
});

test('scope counts reflect each view without dropping tasks', () => {
  assert.deepEqual(getTaskScopeCounts(tasks, '2026-12-05', '2026-12-05'), {
    day: 1, inbox: 1, upcoming: 1, overdue: 1, all: 5,
  });
});
