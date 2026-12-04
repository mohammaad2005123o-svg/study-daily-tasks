import { Capacitor, registerPlugin } from '@capacitor/core';
import { App as NativeApp } from '@capacitor/app';
import { compareAppVersions, persistApkUpdateInfo, readCachedApkUpdateInfo, clearCachedApkUpdateIfInstalled, persistRemoteUpdateInfo, readCachedRemoteUpdateInfo } from './app-update-state.js';

export { readCachedApkUpdateInfo, readCachedRemoteUpdateInfo };

const NativeDownloads = registerPlugin('NativeDownloads');
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const SERVER_BASE_URL = 'https://stady-by-orabi-0-1-mohammaad2005123o-1222.vercel.app';
const MANIFEST_URL = SERVER_BASE_URL + '/api/updates/latest';
export const LATEST_APK_URL = 'https://github.com/mohammaad2005123o-svg/study-daily-tasks/releases/latest/download/app-release.apk';

export async function notifyUpdaterReady() {
  if (Capacitor.isNativePlatform()) await CapacitorUpdater.notifyAppReady();
}

export async function checkRemoteUpdate() {
  if (!Capacitor.isNativePlatform()) return { available: false };

  // Check the active native/OTA bundle first so a completed installation can
  // clear its cached marker even when the device is currently offline.
  const builtinResult = await CapacitorUpdater.getBuiltinVersion();
  const builtinVersion = builtinResult?.version || '1.2.9';
  const current = await CapacitorUpdater.current();
  const currentVersion = current?.bundle?.version || builtinVersion;
  const cached = readCachedRemoteUpdateInfo();
  if (cached?.version === currentVersion) persistRemoteUpdateInfo({ available: false });

  let manifest;
  try {
    const response = await fetch(MANIFEST_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error('تعذّر الوصول إلى خادم التحديثات.');
    manifest = await response.json();
  } catch (error) {
    // The active bundle itself is authoritative when it matches the cached target.
    if (cached?.version === currentVersion) return { available: false, currentVersion, locallyVerified: true };
    throw error;
  }
  if (!manifest?.version || !manifest?.url) {
    persistRemoteUpdateInfo({ available: false });
    return { available: false };
  }

  // A web bundle cannot safely replace native plugins or Android resources.
  // Direct the user to the signed APK when the published bundle targets another native version.
  const minimumNativeVersion = String(manifest.nativeMinVersion || manifest.nativeVersion || '1.3.1');
  const parseVersion = value => String(value).split('.').slice(0, 3).map(part => Number.parseInt(part, 10) || 0);
  const isVersionAtLeast = (current, minimum) => {
    const a = parseVersion(current), b = parseVersion(minimum);
    for (let index = 0; index < 3; index += 1) { if (a[index] > b[index]) return true; if (a[index] < b[index]) return false; }
    return true;
  };

  let update;
  if (!isVersionAtLeast(builtinVersion, minimumNativeVersion)) {
    update = {
      ...manifest,
      currentVersion,
      available: true,
      fullUpdateRequired: true,
      apkUrl: LATEST_APK_URL,
      requiredNativeVersion: minimumNativeVersion,
    };
  } else {
    update = { ...manifest, currentVersion, available: manifest.version !== currentVersion, fullUpdateRequired: false };
  }
  // Keep the badge through restarts/network failures; clear it only after the
  // active bundle version matches the cached target or the server confirms no update.
  persistRemoteUpdateInfo(update);
  return update;
}

export async function scheduleRemoteUpdate(update) {
  if (!Capacitor.isNativePlatform()) throw new Error('التحديث التلقائي متاح داخل نسخة Android فقط.');
  if (update?.fullUpdateRequired) throw new Error('هذا تحديث أصلي يتطلب تثبيت APK بموافقة المستخدم.');
  const url = new URL(update.url);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.public.blob.vercel-storage.com')) {
    throw new Error('رابط حزمة التحديث غير موثوق، تم إيقاف التنزيل.');
  }
  const nextBundle = await CapacitorUpdater.getNextBundle();
  if (nextBundle?.version === update.version) return { scheduled: true, alreadyScheduled: true, version: update.version };
  const bundle = await CapacitorUpdater.download({
    url: url.href,
    version: update.version,
    checksum: update.sha256,
  });
  await CapacitorUpdater.next({ id: bundle.id });
  return { scheduled: true, alreadyScheduled: false, version: update.version };
}

export async function installRemoteUpdate(update) {
  if (!Capacitor.isNativePlatform()) throw new Error('التحديث المباشر متاح داخل نسخة Android فقط.');
  if (update?.fullUpdateRequired) throw new Error('هذا تحديث كامل للتطبيق؛ نزّل ملف APK وثبّته بدلاً من حزمة OTA.');
  const url = new URL(update.url);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.public.blob.vercel-storage.com')) {
    throw new Error('رابط حزمة التحديث غير موثوق، تم إيقاف التثبيت.');
  }
  const bundle = await CapacitorUpdater.download({ url: url.href, version: update.version, checksum: update.sha256 });
  await CapacitorUpdater.set({ id: bundle.id });
  await CapacitorUpdater.reload();
}

export async function downloadFullApkUpdate(update = {}) {
  if (!Capacitor.isNativePlatform()) throw new Error('تنزيل APK متاح من تطبيق Android فقط.');
  const url = update.apkUrl || LATEST_APK_URL;
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com' ||
      !parsed.pathname.includes('/releases/download/')) {
    throw new Error('رابط تحديث APK غير موثوق؛ أُوقف التنزيل.');
  }
  const sha256 = String(update.sha256 || '').replace(/^sha256:/i, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(sha256)) {
    throw new Error('تعذّر التحقق من بصمة ملف APK المنشور؛ أُوقف التنزيل لحماية التطبيق.');
  }
  return NativeDownloads.downloadApk({
    url: parsed.href,
    sha256,
    fileName: 'study-pharma-update.apk',
  });
}

const NativeInstall = registerPlugin('NativeDownloads');

export async function checkLatestApkUpdate() {
  if (!Capacitor.isNativePlatform()) {
    return { available: false, installedVersion: 'web', latestVersion: '', apkUrl: '', sha256: '' };
  }

  // Verify the installed package locally before the release API request.
  const appInfo = await NativeApp.getInfo();
  const installed = String(appInfo?.version || '0.0.0');
  const cachedBeforeCheck = readCachedApkUpdateInfo();
  const locallyVerified = clearCachedApkUpdateIfInstalled(installed);

  let release;
  let asset;
  let latest;
  try {
    const response = await fetch('https://api.github.com/repos/mohammaad2005123o-svg/study-daily-tasks/releases/latest', {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) throw new Error('تعذّر الوصول إلى إصدار APK المنشور.');
    release = await response.json();
    asset = (release.assets || []).find(item => item.name === 'app-release.apk');
    if (!asset?.browser_download_url) throw new Error('لم يُرفق ملف APK بإصدار GitHub الأخير.');
    latest = String(release.tag_name || '').replace(/^v/, '');
    if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(latest)) {
      throw new Error('رقم إصدار APK المنشور غير صالح.');
    }
  } catch (error) {
    // Reflect local installation verification even if GitHub is unreachable.
    if (locallyVerified) {
      return {
        available: false,
        installedVersion: installed,
        latestVersion: cachedBeforeCheck?.latestVersion || installed,
        apkUrl: '',
        sha256: '',
        locallyVerified: true,
      };
    }
    throw error;
  }

  const result = {
    available: compareAppVersions(latest, installed) > 0,
    installedVersion: installed,
    latestVersion: latest,
    apkUrl: asset.browser_download_url,
    sha256: asset.digest || '',
    releaseUrl: release.html_url,
    publishedAt: release.published_at || null,
  };
  // Persist only verified release metadata; a failed network check never clears a known update.
  persistApkUpdateInfo(result);
  return result;
}

export async function getApkInstallPermission() {
  if (!Capacitor.isNativePlatform()) return { allowed: false, unsupported: true };
  return NativeInstall.canInstallPackages();
}

export async function requestApkInstallPermission() {
  if (!Capacitor.isNativePlatform()) throw new Error('هذه الصلاحية متاحة في تطبيق Android فقط.');
  const result = await NativeInstall.openInstallPermissionSettings();
  if (result?.allowed) await NativeInstall.resumePendingApkInstall();
  return result;
}
