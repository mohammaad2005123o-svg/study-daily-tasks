# Google Drive materials API — implementation notes

This change adds an isolated read-only endpoint at `/api/materials-drive`. It does not replace or modify the existing Blob endpoint or the app's current materials UI.

## Security and integrity

- Uses the existing `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON` Vercel secret; the private key is never returned to clients.
- Requires a Firebase ID token in `Authorization: Bearer <token>` for both listing and download requests.
- Validates the token with Firebase Identity Toolkit using the existing public `VITE_FIREBASE_API_KEY`; unauthenticated requests receive HTTP 401. Firebase API keys are public client identifiers, not service credentials.
- OAuth scope is `drive.readonly`; no Drive write or delete operation exists.
- Reads only direct children of the configured folder ID.
- Allows only PDF filenames present in `public/materials/materials-manifest.json`.
- Requires MIME type and exact expected byte size to match before listing or streaming.
- Re-checks folder membership and metadata on every download request.
- Streams file bytes from Drive; it does not create public Drive links.
- Does not alter Firebase, Supabase, user data, Android identifiers, production aliases, or the existing Blob API.

## Endpoint

- `GET /api/materials-drive`: returns the verified subset of manifest files, count, expectedCount, and complete. Requires Firebase Bearer token.
- `GET /api/materials-drive?fileId=<id>`: streams one approved PDF. Requires the same Firebase Bearer token.

## Deployment prerequisites and verification

1. Enable Google Drive API in the Google Cloud project that owns the service account.
2. Share the target folder with the service-account email as **Viewer**, not Editor. Keep general access Restricted.
3. Confirm the Vercel secret is populated and available to Preview (the secret value is intentionally not readable through project metadata).
4. Deploy this branch to Preview, then call the listing endpoint with a valid Firebase ID token. Verify that requests without a token return 401. A successful authenticated HTTP status alone is insufficient: verify `complete === true`, `count === expectedCount`, each returned byte size, and an actual PDF download response.
5. Verify downloaded content SHA-256 against the manifest before declaring migration complete. The API currently enforces exact size and allowlisted names; end-to-end SHA-256 verification is still required before cutover.

The current app UI still uses the legacy Blob endpoint. Do not switch the UI until Drive listing and real PDF streaming are verified and the per-file hashes have been independently checked.
