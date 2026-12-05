export function isHorizontalGesture(dx, dy, ratio = 1.2) {
  return Number.isFinite(dx) && Number.isFinite(dy) && Math.abs(dx) > Math.abs(dy) * ratio;
}

export function shouldOpenRtlDrawer(dx, dy, threshold = 64) {
  return isHorizontalGesture(dx, dy) && dx <= -Math.max(1, threshold);
}

export function shouldCloseRtlDrawer(dx, dy, threshold = 64) {
  return isHorizontalGesture(dx, dy) && dx >= Math.max(1, threshold);
}
