# Materials migration — 2026-12-06

## Scope
- Source archive: `ملفات مضغوطة ج١.zip`
- Archive integrity: `zipfile.testzip() = None`
- Original archive entries: 17 PDFs, 504,547,005 bytes total.
- Permitted migration manifest: 15 PDFs, 392,124,808 bytes total.
- The two medicine/drug-course PDFs are intentionally excluded from this teen user's workflow.

## Manifest
- `public/materials/materials-manifest.json`
- Every included entry records the exact archive filename, requested display title, destination section, byte size, and SHA-256.
- No Drive IDs or hosted URLs have been fabricated; both remain null until a permitted storage destination is genuinely connected and the uploaded objects are verified.

## Destination mapping
- Microbiology: 8 files
- Pharmaceutical chemistry: 1 file
- Pharmacognosy 2: 1 file
- Practical / Files and summaries: 4 files
- Practical / Work guide and diagrams: 1 file

## Verified checks
- ZIP central directory and CRC test passed.
- All 17 entries have PDF headers (`%PDF-`).
- SHA-256 calculated for every archive entry.
- Manifest contains only the 15 permitted study files and totals 392,124,808 bytes.

## Pending before app integration
1. Connect an authorized storage upload path for the 15 permitted PDFs.
2. Upload and verify each object by byte size and SHA-256.
3. Add stable file IDs/URLs to the manifest.
4. Update PharmacyHub to load the complete catalogue for all requested sections.
5. Remove external-open controls and implement in-app-only viewing plus native download.
6. Run web build, Android sync/build, and functional tests. Do not delete or replace existing Vercel materials until rollback-safe verification passes.

## Current state
Metadata/catalogue preparation only. No PDF binary has yet been uploaded to production storage, no app UI has been changed, no APK has been built, and no deployment has been performed.
