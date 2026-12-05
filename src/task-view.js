export function getTasksForView(tasks, view, selectedDate, todayKey) {
  const source = Array.isArray(tasks) ? tasks : [];
  if (view === 'all') return source;
  if (view === 'upcoming') {
    return source.filter((task) => typeof task.date === 'string' && task.date > todayKey);
  }
  if (view === 'overdue') {
    return source.filter((task) => !task.completed && typeof task.date === 'string' && task.date < todayKey);
  }
  if (view === 'inbox') {
    return source.filter((task) => !task.date);
  }
  return source.filter((task) => task.date === selectedDate);
}

export function getTaskScopeCounts(tasks, selectedDate, todayKey) {
  const source = Array.isArray(tasks) ? tasks : [];
  return {
    day: getTasksForView(source, 'day', selectedDate, todayKey).length,
    inbox: getTasksForView(source, 'inbox', selectedDate, todayKey).length,
    upcoming: getTasksForView(source, 'upcoming', selectedDate, todayKey).length,
    overdue: getTasksForView(source, 'overdue', selectedDate, todayKey).length,
    all: source.length,
  };
}

export function groupTasksByCompletion(tasks) {
  const source = Array.isArray(tasks) ? tasks : [];
  return {
    pending: source.filter((task) => !task.completed),
    completed: source.filter((task) => Boolean(task.completed)),
  };
}
