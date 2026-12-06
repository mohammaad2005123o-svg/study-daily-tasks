# Materials migration — 2026-12-06

## Scope
- Source archive: `ملفات مضغوطة ج١.zip`
- Archive integrity: `zipfile.testzip() = None`
- Original archive entries: 17 PDFs, 504,547,005 bytes total.
- Permitted migration manifest: 15 PDFs, 392,124,808 bytes total.
- The two medicine/drug-course PDFs are excluded from this teen user's workflow.

## Exact destination mapping
- Microbiology: 6 original study files + 2 plans = 8 files.
- Pharmaceutical chemistry: 1 file.
- Pharmacognosy 2: 1 theoretical file.
- Practical / Files and summaries: 4 files.
- Practical / Work guide and diagrams: 1 file.
- Total permitted files: 15.

## Manifest and source integrity
- Manifest: `public/materials/materials-manifest.json`.
- Each permitted entry records exact archive filename, display title, destination section, byte size, and SHA-256.
- Archive ZIP CRC test passed; all 17 entries had PDF headers; SHA-256 was calculated for archive entries.
- Drive IDs are resolved dynamically by exact filename and expected size; manifest Drive IDs/URLs remain null by design.

## Implementation now present on the development branch
- Read-only authenticated endpoint: `GET /api/materials-drive` and `GET /api/materials-drive?fileId=...`.
- Firebase ID token is required for listing and streaming.
- Google Drive access uses a server-side service account with read-only scope.
- `src/PharmacyHub.jsx` now requests the Drive catalogue for all mapped subjects and practical subsections.
- PDF reading uses the authenticated in-app PDF.js viewer.
- Browser downloads use authenticated fetch; Android DownloadManager now sends the Firebase Bearer token.
- The external-open action and external PDF fallback were removed from the materials UI.
- The legacy `api/materials.js` Blob endpoint remains unchanged for rollback.

## Evidence and remaining verification
- Vercel Preview deployment `dpl_AJysYNcbPMdwL2U6p6R79sU1XncQ` for commit `d8af3e4ea7fa4bc762b67d2d0ef2c93fbc0605ea` reached `READY`.
- Unauthenticated request to `/api/materials-drive` returned HTTP 401 as expected.
- An authenticated Drive listing and actual file download have not yet been executed; therefore the number of Drive files available and end-to-end PDF integrity remain unverified.
- SHA-256 is recorded in the manifest but the current Drive streaming endpoint does not yet verify the streamed bytes against it.
- Android QA APK was built and signed successfully in workflow run `47632301620` (artifact `15979549449`), version `0.24.2` / versionCode `1003242`, package `com.study.dailytasks`; CI verified the pinned signer, package ID, SDK compatibility, DEX, and APK archive. No physical-device installation/download test has been run.

## Next steps
1. Open the Preview app while Firebase authentication is active and confirm the authenticated catalogue count (expected 15 permitted files).
2. Test at least one PDF from each destination section in the in-app reader.
3. Test authenticated download in browser and Android DownloadManager; verify the resulting file opens.
4. Add end-to-end SHA-256 verification before declaring migration complete.
5. Only after successful tests, review the complete PR and request approval before any merge or production deployment.
