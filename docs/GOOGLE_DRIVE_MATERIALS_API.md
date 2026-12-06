# Google Drive materials API — implementation notes

This change adds a read-only endpoint at `/api/materials-drive`. The existing Vercel Blob endpoint remains unchanged as a rollback path.

## Security
- Uses the Vercel secret `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON`; the private key is never returned to clients.
- Requires a Firebase ID token in `Authorization: Bearer <token>` for both listing and download requests.
- Validates the token with Firebase Identity Toolkit using the existing public `VITE_FIREBASE_API_KEY`.
- Uses the Google Drive `drive.readonly` scope; no Drive write/delete operation exists.
- Reads direct children of the configured folder only.
- Allows only PDF filenames in `public/materials/materials-manifest.json`, with exact MIME type and byte-size checks.
- Re-checks folder membership and metadata for each download.
- Does not create public Drive links or modify Firebase, Supabase, user data, Android IDs, or production aliases.

## Endpoints
- `GET /api/materials-drive`: authenticated catalogue with `count`, `expectedCount`, and `complete`.
- `GET /api/materials-drive?fileId=<id>`: authenticated PDF stream.

## App integration
- `src/App.jsx` passes the current Firebase user to `PharmacyHub`.
- `PharmacyHub` sends the Firebase ID token for catalogue requests and PDF.js reading.
- Browser downloads use authenticated fetch.
- Android `NativeDownloadsPlugin` accepts a Bearer token and adds it to the DownloadManager request; the native URL allowlist is restricted to this project's Vercel materials endpoint.
- The materials UI no longer offers external opening or an unauthenticated external fallback.
- The native plugin change requires a new APK before Android users can use authenticated Drive downloads.

## Verification state
- Preview build reached `READY`.
- Unauthenticated catalogue request returned HTTP 401.
- Authenticated listing, Drive folder visibility, file streaming, PDF.js reading, and download have not yet been verified with a live Firebase session.
- Manifest SHA-256 values are not yet checked against the downloaded Drive bytes. Do not mark the migration complete until hashes and actual downloads are verified.

## Prerequisites
1. Google Drive API enabled in the Google Cloud project.
2. Target folder shared with the service account as **Viewer**; general access **Restricted**.
3. `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON` populated for Preview and Production only as appropriate.
4. Test authenticated catalogue count and actual PDF streams before any cutover.
5. Keep `api/materials.js` and the Blob token until rollback-safe verification passes.
