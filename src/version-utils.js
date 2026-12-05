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

/**
 * Must stay aligned with the versionCode formula in android-apk.yml.
 * Android build numbers, not SemVer ordering, are authoritative across the
 * historical 1.3.x -> reindexed 0.24.x versionName transition.
 */
export function getAndroidVersionCode(version) {
  const [major, minor, patch] = parseNativeVersion(version);
  if (major >= 2000 || minor >= 1000 || patch >= 1000) {
    throw new RangeError('Version exceeds the Android versionCode mapping range.');
  }
  if (major === 0) return 10000000 + minor * 1000 + patch;
  if (major === 1 && minor <= 3) return major * 1000000 + minor * 1000 + patch;
  return 20000000 + major * 1000000 + minor * 1000 + patch;
}

export function isApkUpdateAvailable(latestVersion, installedBuild, installedVersion) {
  const latestBuild = getAndroidVersionCode(latestVersion);
  const currentBuild = Number(installedBuild);
  if (Number.isSafeInteger(currentBuild) && currentBuild > 0) {
    return latestBuild > currentBuild;
  }
  // Backward-compatible fallback for runtimes that do not expose versionCode.
  return compareNativeVersions(latestVersion, installedVersion) > 0;
}
