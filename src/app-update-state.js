const APK_UPDATE_CACHE_KEY = 'sdt_apk_update_state_v1';
const RELEASE_PREFIX = '/mohammaad2005123o-svg/study-daily-tasks/releases/download/';

export function compareAppVersions(left, right) {
  const parse = value => String(value || '0').replace(/^v/i, '').split(/[+-]/, 1)[0]
    .split('.').slice(0, 3).map(part => {
      const match = String(part).match(/^\d+/);
      return match ? Number(match[0]) : 0;
    });
  const a = parse(left), b = parse(right);
  for (let index = 0; index < 3; index += 1) {
    if ((a[index] || 0) > (b[index] || 0)) return 1;
    if ((a[index] || 0) < (b[index] || 0)) return -1;
  }
  return 0;
}

function isTrustedReleaseAsset(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'github.com' && url.pathname.startsWith(RELEASE_PREFIX);
  } catch {
    return false;
  }
}

export function readCachedApkUpdateInfo(storage = globalThis.localStorage) {
  try {
    const value = JSON.parse(storage?.getItem(APK_UPDATE_CACHE_KEY) || 'null');
    if (!value || value.available !== true ||
        !value.installedVersion || !value.latestVersion ||
        compareAppVersions(value.latestVersion, value.installedVersion) <= 0 ||
        !isTrustedReleaseAsset(value.apkUrl)) return null;
    return {
      available: true,
      installedVersion: String(value.installedVersion),
      latestVersion: String(value.latestVersion),
      apkUrl: String(value.apkUrl),
      sha256: String(value.sha256 || ''),
      releaseUrl: String(value.releaseUrl || ''),
      publishedAt: value.publishedAt || null,
      detectedAt: value.detectedAt || null,
      cached: true,
    };
  } catch {
    return null;
  }
}

export function clearCachedApkUpdateIfInstalled(installedVersion, storage = globalThis.localStorage) {
  try {
    const cached = readCachedApkUpdateInfo(storage);
    if (!cached || compareAppVersions(installedVersion, cached.latestVersion) < 0) return false;
    storage?.removeItem(APK_UPDATE_CACHE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function persistApkUpdateInfo(info, storage = globalThis.localStorage) {
  try {
    if (!info?.available || !info.installedVersion || !info.latestVersion ||
        compareAppVersions(info.latestVersion, info.installedVersion) <= 0 ||
        !isTrustedReleaseAsset(info.apkUrl)) {
      storage?.removeItem(APK_UPDATE_CACHE_KEY);
      return null;
    }
    const snapshot = {
      available: true,
      installedVersion: String(info.installedVersion),
      latestVersion: String(info.latestVersion),
      apkUrl: String(info.apkUrl),
      sha256: String(info.sha256 || ''),
      releaseUrl: String(info.releaseUrl || ''),
      publishedAt: info.publishedAt || null,
      detectedAt: new Date().toISOString(),
    };
    storage?.setItem(APK_UPDATE_CACHE_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch {
    return null;
  }
}

export { APK_UPDATE_CACHE_KEY };


const REMOTE_UPDATE_CACHE_KEY = 'sdt_remote_update_state_v1';

function isTrustedOtaBundleUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      url.hostname.endsWith('.public.blob.vercel-storage.com') &&
      url.pathname.startsWith('/ota/');
  } catch {
    return false;
  }
}

export function readCachedRemoteUpdateInfo(storage = globalThis.localStorage) {
  try {
    const value = JSON.parse(storage?.getItem(REMOTE_UPDATE_CACHE_KEY) || 'null');
    if (!value || value.available !== true || !value.version ||
        !isTrustedOtaBundleUrl(value.url)) return null;
    return {
      available: true,
      version: String(value.version),
      url: String(value.url),
      sha256: String(value.sha256 || ''),
      currentVersion: String(value.currentVersion || ''),
      nativeVersion: String(value.nativeVersion || ''),
      nativeMinVersion: String(value.nativeMinVersion || ''),
      releaseNotes: String(value.releaseNotes || ''),
      fullUpdateRequired: value.fullUpdateRequired === true,
      apkUrl: String(value.apkUrl || ''),
      requiredNativeVersion: String(value.requiredNativeVersion || ''),
      publishedAt: value.publishedAt || null,
      detectedAt: value.detectedAt || null,
      cached: true,
    };
  } catch {
    return null;
  }
}

export function persistRemoteUpdateInfo(info, storage = globalThis.localStorage) {
  try {
    if (!info?.available || !info.version || !isTrustedOtaBundleUrl(info.url)) {
      storage?.removeItem(REMOTE_UPDATE_CACHE_KEY);
      return null;
    }
    const snapshot = {
      available: true,
      version: String(info.version),
      url: String(info.url),
      sha256: String(info.sha256 || ''),
      currentVersion: String(info.currentVersion || ''),
      nativeVersion: String(info.nativeVersion || ''),
      nativeMinVersion: String(info.nativeMinVersion || ''),
      releaseNotes: String(info.releaseNotes || ''),
      fullUpdateRequired: info.fullUpdateRequired === true,
      apkUrl: String(info.apkUrl || ''),
      requiredNativeVersion: String(info.requiredNativeVersion || ''),
      publishedAt: info.publishedAt || null,
      detectedAt: new Date().toISOString(),
    };
    storage?.setItem(REMOTE_UPDATE_CACHE_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch {
    return null;
  }
}
export { REMOTE_UPDATE_CACHE_KEY };
