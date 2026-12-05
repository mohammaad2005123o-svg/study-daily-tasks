/** Accumulates wall-clock seconds across one or more uninterrupted timer runs. */
export function getElapsedSeconds(previousSeconds, startedAt, now = Date.now()) {
  const previous = Number.isFinite(previousSeconds) ? Math.max(0, previousSeconds) : 0;
  if (!Number.isFinite(startedAt) || !Number.isFinite(now) || startedAt <= 0 || now < startedAt) {
    return previous;
  }
  return previous + Math.floor((now - startedAt) / 1000);
}
