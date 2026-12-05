const PRODUCTION_GITHUB_REFS = new Set([
  'refs/heads/main',
  'refs/heads/stady_by_orabi_0.1',
]);

/**
 * Publishing OTA changes the live bundle and may affect every installed client.
 * It is therefore disabled unless a production context AND an explicit opt-in
 * are both present.
 */
export function shouldPublishOta({ explicitOptIn, vercelEnv, githubActions, githubRef }) {
  if (explicitOptIn !== 'true') return false;

  if (githubActions === 'true') {
    return PRODUCTION_GITHUB_REFS.has(githubRef);
  }

  return vercelEnv === 'production';
}

/** Push announcements are a separate, explicit action from publishing a bundle. */
export function shouldSendUpdateAnnouncement({ explicitOptIn, adminToken }) {
  return explicitOptIn === 'true' && typeof adminToken === 'string' && adminToken.length > 0;
}
