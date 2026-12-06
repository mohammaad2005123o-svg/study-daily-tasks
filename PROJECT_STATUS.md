# PROJECT_STATUS — 2026-12-06

## Current workstream
- Branch: `feature/materials-library-drive-migration`
- Repository: `mohammaad2005123o-svg/study-daily-tasks`
- Workstream: authenticated Google Drive study-material delivery.
- Latest implementation/CI commit: `2ea47e70044c6d2a85c76a4abee5a9f7d0547701`.
- Draft PR #14 targets `feature/supabase-firebase-backups`; it has not been merged.
- No merge to `main`, release branch, or production deployment has been performed.

## Materials scope
- 15 permitted PDFs are catalogued in `public/materials/materials-manifest.json`, total 392,124,808 bytes.
- Microbiology: 8; Pharmaceutical chemistry: 1; Pharmacognosy 2: 1; Practical files/summaries: 4; Practical guide/diagrams: 1.
- The two medication-course PDFs (theoretical and practical) remain excluded from this teen user's workflow.
- Archive metadata, byte sizes, and SHA-256 values were calculated from the uploaded ZIP. The manifest does not prove that each file is present in Drive.

## Implementation status
- [x] Read-only Drive API route created.
- [x] Firebase Bearer-token verification added and Bearer parsing defect corrected.
- [x] PharmacyHub connected to the authenticated Drive catalogue for the mapped subjects and practical subsections.
- [x] PDF.js in-app reader sends Firebase authorization.
- [x] Browser downloads use authenticated fetch.
- [x] Android DownloadManager bridge sends Firebase authorization and restricts the API host.
- [x] External-open button and external PDF fallback removed from the materials UI.
- [x] Legacy Vercel Blob endpoint preserved unchanged as a rollback path.
- [x] Preview deployment `dpl_AJysYNcbPMdwL2U6p6R79sU1XncQ` reached READY.
- [x] Unauthenticated Drive catalogue request returned HTTP 401.
- [x] Manifest validation passed: 15 permitted PDFs, unique archive names, expected section counts, sizes, and SHA-256 metadata.
- [x] Android QA APK built and uploaded as GitHub Actions artifact.
- [ ] Authenticated Drive listing and count check.
- [ ] Verify all 15 permitted Drive entries are matched by the live endpoint.
- [ ] Actual PDF reader test for each destination section.
- [ ] Browser and Android download tests using a live Firebase session.
- [ ] End-to-end SHA-256 verification of downloaded bytes.
- [ ] Physical-device installation and download test.
- [ ] PR review and explicit approval before merge/production.

## Android QA build evidence
- Workflow run ID: `47632301620` (run #630), event `push`, conclusion `success`.
- Build commit: `2ea47e70044c6d2a85c76a4abee5a9f7d0547701`.
- Artifact ID: `15979549449`, name `study_ByOrabi-APK`, size 8,287,640 bytes; expires 2027-01-05.
- Version Name: `0.24.2`; Version Code: `1003242`.
- Package ID: `com.study.dailytasks`; min SDK 26; target SDK 35.
- APK archive, DEX, package ID, SDK range, and pinned production signer verified by CI.
- APK SHA-256: `042d0d79825a5f0d4660c4a2058c8e314d54ddfbb08d46e724843d8d2f8a8547`.
- This is a QA artifact only; workflow release publishing was skipped. The native app is configured to call the branch Preview alias, not the production API.

## Known limitations / risks
- Authenticated Drive listing/download has not yet been demonstrated with a live Firebase session.
- Google Drive API enablement and service-account Viewer visibility have not been independently verified by a successful authenticated request.
- Manifest SHA-256 values are recorded but current Drive streaming does not yet verify downloaded bytes against them.
- The first APK workflow attempt failed in the legacy Blob HEAD check with HTTP 403. The migration workflow now validates the new Drive manifest; the legacy Blob endpoint remains unchanged and its remote files must not be assumed healthy.
- Keep Blob API and its environment secret until all Drive tests pass.

## Next action
Open the Preview app while Firebase authentication is active. Confirm the catalogue count and open/download a file from each destination section. Do not send Firebase tokens or service-account credentials in chat.
