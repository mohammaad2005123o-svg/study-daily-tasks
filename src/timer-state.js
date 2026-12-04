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

/** Return only complete elapsed minutes; partial minutes stay uncommitted. */
export function getWholeElapsedMinutes(elapsedSeconds) {
  if (!Number.isFinite(elapsedSeconds)) return 0;
  return Math.max(0, Math.floor(Math.max(0, elapsedSeconds) / 60));
}

/** Compute remaining whole seconds from an absolute wall-clock deadline. */
export function getRemainingTimerSeconds(deadlineTimestamp, nowTimestamp = Date.now()) {
  if (!Number.isFinite(deadlineTimestamp) || !Number.isFinite(nowTimestamp)) return 0;
  return Math.max(0, Math.ceil((deadlineTimestamp - nowTimestamp) / 1000));
}
