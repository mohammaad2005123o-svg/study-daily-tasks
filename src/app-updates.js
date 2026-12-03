import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const SERVER_BASE_URL = 'https://stady-by-orabi-0-1-git-stadybyorabi01-mohammaad2005123o-1222.vercel.app';
const MANIFEST_URL = SERVER_BASE_URL + '/api/updates/latest';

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
  const builtinVersion = builtinResult?.version || '1.2.4';
  if (manifest.nativeVersion && builtinVersion && manifest.nativeVersion !== builtinVersion) {
    return { available: false, incompatible: true, nativeVersion: builtinVersion, requiredNativeVersion: manifest.nativeVersion };
  }
  const current = await CapacitorUpdater.current();
  const currentVersion = current?.bundle?.version || builtinVersion || '1.2.4';
  return { ...manifest, currentVersion, available: manifest.version !== currentVersion };
}

export async function installRemoteUpdate(update) {
  if (!Capacitor.isNativePlatform()) throw new Error('التحديث المباشر متاح داخل نسخة Android فقط.');
  const url = new URL(update.url);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.public.blob.vercel-storage.com')) {
    throw new Error('رابط حزمة التحديث غير موثوق، تم إيقاف التثبيت.');
  }
  const bundle = await CapacitorUpdater.download({ url: url.href, version: update.version, checksum: update.sha256 });
  await CapacitorUpdater.set({ id: bundle.id });
  await CapacitorUpdater.reload();
}
