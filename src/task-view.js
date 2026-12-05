export function getTasksForView(tasks, view, selectedDate, todayKey) {
  const source = Array.isArray(tasks) ? tasks : [];
  if (view === 'all') return source;
  if (view === 'upcoming') {
    return source.filter((task) => typeof task.date === 'string' && task.date > todayKey);
  }
  return source.filter((task) => task.date === selectedDate);
}
