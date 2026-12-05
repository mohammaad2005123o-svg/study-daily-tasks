const VERSION_PATTERN = /^v?(\d+)\.(\d+)\.(\d+)$/;

export function parseNativeVersion(value) {
  const match = VERSION_PATTERN.exec(String(value ?? '').trim());
  if (!match) {
    throw new TypeError(`Invalid native version: ${String(value ?? '')}`);
  }
  return match.slice(1).map(Number);
}

/** Compare Android versionName values (MAJOR.MINOR.PATCH), never OTA bundle IDs. */
export function compareNativeVersions(left, right) {
  const a = parseNativeVersion(left);
  const b = parseNativeVersion(right);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] > b[index]) return 1;
    if (a[index] < b[index]) return -1;
  }
  return 0;
}
