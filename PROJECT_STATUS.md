# PROJECT_STATUS — 2026-12-06

## Current workstream
- Branch: `feature/materials-library-drive-migration`
- Repository: `mohammaad2005123o-svg/study-daily-tasks`
- Workstream: authenticated Google Drive study-material delivery.
- Latest known implementation commit before this status document: `b940de2649602ae2eaad40562efbb6ac58a2fb2c` (latest implementation/docs commit).
- No merge to `main`, release branch, or production deployment has been performed.

## Materials scope
- 15 permitted PDFs are catalogued in `public/materials/materials-manifest.json`.
- Microbiology: 8; Pharmaceutical chemistry: 1; Pharmacognosy 2: 1; Practical files/summaries: 4; Practical guide/diagrams: 1.
- Two medication-course PDFs remain excluded from this teen user's workflow.
- Archive metadata, byte sizes, and SHA-256 values were calculated from the uploaded ZIP. The manifest does not itself prove that each file is present in Drive.

## Implementation status
- [x] Read-only Drive API route created.
- [x] Firebase Bearer-token verification added.
- [x] Bearer parsing defect corrected.
- [x] PharmacyHub connected to the authenticated catalogue.
- [x] In-app PDF.js reader sends Firebase authorization.
- [x] Browser download sends Firebase authorization.
- [x] Android DownloadManager bridge updated to send Firebase authorization and restrict the API host.
- [x] External-open button and external fallback removed from the materials UI.
- [x] Legacy Vercel Blob endpoint preserved.
- [x] Preview deployment `dpl_2KkTXLyFHygXmkXSef5kkNWqzEy5` reached READY for commit `b940de2649602ae2eaad40562efbb6ac58a2fb2c`.
- [x] Unauthenticated endpoint test returned 401.
- [ ] Authenticated Drive listing and count check.
- [ ] Verify all 15 permitted Drive entries are matched.
- [ ] Actual PDF reader test for each destination section.
- [ ] Browser and Android download tests.
- [ ] End-to-end SHA-256 verification of downloaded bytes.
- [ ] Android APK build, signature/package/version validation, and physical-device test.
- [ ] PR review and explicit approval before merge/production.

## Known limitations / risks
- Drive listing/download success has not yet been demonstrated with a real Firebase session.
- Google Drive API enablement and service-account Viewer visibility have not been independently verified through a successful authenticated request.
- Android native source changes require a new APK; existing installed APK does not contain them.
- SHA-256 values are present in the manifest, but the current streaming endpoint does not yet enforce them.
- Keep Blob API and its environment secret until all Drive tests pass.

## Next action
Open the Vercel Preview app while the existing Firebase session is active. Navigate to each requested library section and report the number of files shown or any error. Do not send Firebase tokens or service-account credentials in chat.
