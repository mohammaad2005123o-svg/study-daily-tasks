import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const SERVER_BASE_URL = 'https://stady-by-orabi-0-1-mohammaad2005123o-1222.vercel.app';
const MANIFEST_URL = SERVER_BASE_URL + '/api/updates/latest';
export const LATEST_APK_URL = 'https://github.com/mohammaad2005123o-svg/study-daily-tasks/releases/latest/download/app-release.apk';

export async function notifyUpdaterReady() {
  if (Capacitor.isNativePlatform()) await CapacitorUpdater.notifyAppReady();
}

export async function checkRemoteUpdate() {
  const response = await fetch(MANIFEST_URL, { cache: 'no-store' });
  if (!response.ok) throw new Error('تعذّر الوصول إلى خادم التحديثات.');
  const manifest = await response.json();
  if (!manifest?.version || !manifest?.url) return { available: false };
  if (!Capacitor.isNativePlatform()) return { available: false, manifest };

  const builtinResult = await CapacitorUpdater.getBuiltinVersion();
  const builtinVersion = builtinResult?.version || '1.2.9';
  const current = await CapacitorUpdater.current();
  const currentVersion = current?.bundle?.version || builtinVersion;

  // A web bundle cannot safely replace native plugins or Android resources.
  // Direct the user to the signed APK when the published bundle targets another native version.
  const compatibleNativeVersions = Array.isArray(manifest.nativeVersions) && manifest.nativeVersions.length
    ? manifest.nativeVersions.map(String)
    : (manifest.nativeVersion ? [String(manifest.nativeVersion)] : []);
  if (compatibleNativeVersions.length && !compatibleNativeVersions.includes(String(builtinVersion))) {
    return {
      ...manifest,
      currentVersion,
      available: true,
      fullUpdateRequired: true,
      apkUrl: LATEST_APK_URL,
      requiredNativeVersion: manifest.nativeVersion,
    };
  }
  return { ...manifest, currentVersion, available: manifest.version !== currentVersion, fullUpdateRequired: false };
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
