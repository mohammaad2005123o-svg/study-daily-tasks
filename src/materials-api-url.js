export const DEFAULT_MATERIALS_API_BASE_URL = 'https://study-daily-tasks.vercel.app';

/**
 * Resolve the API origin that owns the verified microbiology PDF library.
 * Keep the legacy materials service as the default on web and Android; the
 * newer app deployment uses a different Blob store. An explicit HTTPS
 * override is supported for a deliberately migrated materials service.
 */
export function resolveMaterialsApiBaseUrl({ configuredBaseUrl } = {}) {
  const configured = typeof configuredBaseUrl === 'string'
    ? configuredBaseUrl.trim()
    : '';
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' && !parsed.username && !parsed.password) {
        return parsed.origin;
      }
    } catch {
      // Ignore invalid overrides and preserve the verified service origin.
    }
  }

  return DEFAULT_MATERIALS_API_BASE_URL;
}
