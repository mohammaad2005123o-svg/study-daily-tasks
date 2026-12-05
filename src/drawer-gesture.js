export function isHorizontalGesture(dx, dy, ratio = 1.2) {
  return Number.isFinite(dx) && Number.isFinite(dy) && Math.abs(dx) > Math.abs(dy) * Math.min(ratio, 1.08);
}

export function shouldOpenRtlDrawer(dx, dy, threshold = 64, velocity = 0) {
  if (!isHorizontalGesture(dx, dy)) return false;
  const distanceOpen = dx <= -Math.max(1, threshold);
  const quickOpen = dx <= -34 && velocity <= -0.35;
  return distanceOpen || quickOpen;
}

export function shouldCloseRtlDrawer(dx, dy, threshold = 64) {
  return isHorizontalGesture(dx, dy) && dx >= Math.max(1, threshold);
}
