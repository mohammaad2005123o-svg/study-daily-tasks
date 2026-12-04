/**
 * Remove only the timer segment that has been durably logged.
 * Time accumulated after the log request began remains available to the timer.
 */
export function removeCommittedTimerSegment(
  currentElapsedSeconds,
  currentElapsedBaseSeconds,
  committedElapsedSeconds
) {
  const currentElapsed = Number.isFinite(currentElapsedSeconds)
    ? Math.max(0, currentElapsedSeconds)
    : 0;
  const currentBase = Number.isFinite(currentElapsedBaseSeconds)
    ? Math.max(0, currentElapsedBaseSeconds)
    : 0;
  const committed = Number.isFinite(committedElapsedSeconds)
    ? Math.max(0, committedElapsedSeconds)
    : 0;

  return {
    elapsedSeconds: Math.max(0, currentElapsed - committed),
    elapsedBaseSeconds: Math.max(0, currentBase - committed),
  };
}
