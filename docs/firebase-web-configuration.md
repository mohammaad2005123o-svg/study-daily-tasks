# Firebase Web configuration

The app uses the existing Firebase JavaScript SDK dependency. Firebase Web configuration is read in this order:

1. The hosted-runtime `__firebase_config` injection, when present (backward compatibility).
2. Vite build-time variables listed in `.env.example`.

## Local development

Copy `.env.example` to `.env.local` and populate the values from Firebase Console → Project settings → Your apps → Study Pharma Web → SDK setup and configuration. Then run `npm run dev` or `npm run build`.

## Vercel and CI builds

Add the same `VITE_FIREBASE_*` names as build environment variables in the relevant Vercel project. GitHub Actions does not inherit Vercel environment variables: for Android APK builds, add them separately under GitHub repository Settings → Secrets and variables → Actions → Variables, using the exact names below. The workflow maps those repository variables into the Vite build. Rebuild after changing them; Vite embeds these public client values at build time. If any required GitHub variable is absent, the APK workflow emits a warning and the resulting app remains local-only.

Required: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, and `VITE_FIREBASE_APP_ID`.

Optional: `VITE_FIREBASE_STORAGE_BUCKET` and `VITE_FIREBASE_MEASUREMENT_ID`.

These are Firebase Web client configuration values, not service-account credentials. Never put service-account JSON, private keys, signing keys, or passwords in Vite variables or this file. Restrict the API key to the required APIs and authorized web referrers in Google Cloud. Configure and test Firestore Security Rules separately; client configuration does not grant database access.

If the required values are absent, the app intentionally remains in local-only mode and logs an informational message rather than attempting a broken Firebase initialization.
