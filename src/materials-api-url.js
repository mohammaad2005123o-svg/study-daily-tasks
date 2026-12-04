export const DEFAULT_NATIVE_MATERIALS_API_BASE_URL = 'https://stady-by-orabi-0-1.vercel.app';

export function resolveMaterialsApiBaseUrl({ configuredBaseUrl, isNativePlatform = false, webOrigin = '' } = {}) {
  const configured = typeof configuredBaseUrl === 'string' ? configuredBaseUrl.trim() : '';
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) return parsed.origin;
    } catch {}
  }
  if (!isNativePlatform && typeof webOrigin === 'string') {
    try {
      const parsed = new URL(webOrigin);
      if (parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') return parsed.origin;
    } catch {}
  }
  return DEFAULT_NATIVE_MATERIALS_API_BASE_URL;
}
