# Pharma Plus | PROJECT STATUS

Updated: 2026-12-05

## Working state

- Repository: `mohammaad2005123o-svg/study-daily-tasks`
- Active work branch: `redesign/drawer-focus-ux-2026-12`
- App-code build commit: `f1852985172ac571a22236e4ce6b48d3b79d25d2`; CI-only follow-up: `f5fdefce1e5204f5fefeb4e1a5d6684e9e41b5f5`.
- Current Web/Package/Capacitor updater candidate: `0.24.12` (not yet built or released).
- Android Package ID verified from APK: `com.study.dailytasks`; launcher name: `نبض الصيدلة`. Draft QA PR #8 is open and has not been merged.

## Implemented on the redesign branch

- Added a right-to-left navigation drawer for Home, Pharmacy Library, Notifications, Updates and Settings. Tasks/Focus are entered from the primary welcome CTA only; they are not separate drawer entries.
- Replaced mixed task/timer layout with distinct Tasks and Focus screens.
- Added touch gestures: swipe right selects Tasks; swipe left selects Focus; added an on-screen swipe cue and animated transition.
- Added synthesized sound profiles for longer completion and reminder tones.
- Updated internal app branding to Pharma Plus; Android launcher display name is configured as نبض الصيدلة.
- Web version display reads the package version through Vite; native display reads the installed Android version using Capacitor App.

## Preservation

- No Firebase/Firestore schemas, UIDs, user records, Supabase tables, RLS policies, device tokens, or task data were intentionally changed.
- No production notification was sent.
- No production deployment, release merge, or APK publication was performed.

## Verification

- Vercel preview build for commit `2ddbcacfea879d93b922e273d59c185bc3389f87`: Vite transformed 1,633 modules and completed `vite build` successfully.
- Warnings observed: Firebase/PDF vendor chunks exceed 500 kB; Vercel selected Node 26.x because package engine is `>=24.12.0`.
- The above build predates the final sound presets and dynamic version changes. A fresh preview build for the latest branch head is still required.
- No Android Gradle build, APK signature verification, manifest/version extraction, emulator test, or physical-device test was completed in this session.
- Uploaded APKs were inspected as ZIP/APK containers only; they are not source archives. SHA-256:
  - `app-release.apk`: `f9bfffab57150003b70c3162a1e48cac40260ba18babd4bd17fef380124ec906`
  - `تحديث study_ByOrabi`: `4d68473a8b28ef0c6dd3302e25908f05c6647764a532c49af1ccf6a3abbce9ea`

## Notifications archive

The current client filters announcements older than `2026-12-04T12:49:00Z`; the API stores the announcement feed in Vercel Blob at `announcements/latest.json`. The API currently exposes GET and authenticated POST, not an archive-delete operation. Therefore old server-side Blob data has **not** been physically deleted. Device tokens and push idempotency records were not touched.

## Remaining work

1. Run a fresh preview build from the latest branch head and inspect deployment logs.
2. Verify the drawer, swipe direction, screen reader states, sound previews and update screen in browser/Android.
3. Verify Android manifest, package ID, installed version, versionCode, signing certificate and OTA compatibility.
4. Complete native sound resources if custom sounds are required while the app is backgrounded/closed; synthesized WebAudio previews alone do not change Android notification-channel sound files.
5. Design a separately authenticated, narrowly scoped archive purge and verify it against the Vercel Blob object before executing it.
6. Build and test a new APK only after native source and version integrity are verified.
7. Obtain explicit approval before official production deployment or merging to release branches.

## Final verification update (2026-12-05)
- Latest UI/source implementation commit: `8ce919bce44149d44911a78dfff1e4d91e949018`.
- Documentation status update commit: `49f34cced99288d5c720d73381b9a9154c252016`.
- The existing READY Vercel preview is tied to earlier commit `2ddbcacfea879d93b922e273d59c185bc3389f87`, not the latest branch head. Its build succeeded, but its served HTML still has the previous document title.
- A fresh deployment for the latest commit was blocked by Vercel API quota response `402 payment_required` (`api-deployments-free-per-day`, retry window 24 hours). No billing or deployment settings were changed.
- GitHub Actions query for the new commit returned no workflow runs.
- Do not describe the latest branch head as built or deployed. It still needs a fresh build when the Vercel deployment quota is available.
- The app version source discrepancy between package.json `0.24.2` and the historical record `0.24.0` remains unresolved. No versionCode or official version was assigned.


## Rename request completed in source (2026-12-05)
- Internal application branding in React shell, splash screen, drawer, settings and HTML title: `Pharma Plus`.
- Android launcher label configured through Capacitor `appName: 'نبض الصيدلة'`.
- PWA install label configured as `نبض الصيدلة` in `public/manifest.webmanifest`.
- Android `appId` remains `com.study.dailytasks`; package ID, Firebase, Supabase and version numbers were not changed.
- Verified that the previous brand string no longer appears in the active app source/config files checked.
- Android native resources are generated during `npx cap sync android`. The Android directory is not present as editable tracked source in the current branch, so the launcher label still requires Capacitor sync and a native build to verify on a device.
- No APK build, production deployment, or device test was performed for this rename.


## Native build follow-up after rename (2026-12-05)
- Inspected both uploaded APKs. Their embedded `assets/capacitor.config.json` still reports `appName: "Study Pharma"`; therefore neither uploaded APK contains the new launcher name.
- Both inspected APKs retain `appId: com.study.dailytasks`. Their Capacitor updater versions differ (`0.24.2` and `1.3.12`), so they must not be treated as interchangeable release artifacts.
- The current development branch has `capacitor.config.ts` set to `appName: 'نبض الصيدلة'`, while the Android native project directory/resources are not tracked in the branch. Capacitor must generate/sync the Android project before a native build.
- No APK was rebuilt. No signing key or certificate was changed. A compatible update APK must be signed with the same release key as the installed production app; a debug-signed build is not a safe replacement.
- Next required checks: establish the existing release-signing configuration without exposing private key material, generate/sync Android native resources, build, then verify APK manifest label, package ID, versionName/versionCode and signing-certificate continuity before distribution.


## OTA safety and build-path review (2026-12-05)
- Confirmed `package.json` defines `postbuild: node scripts/publish-ota.mjs`. Therefore `npm run build` automatically runs the OTA publishing lifecycle hook; it is not a safe command for a local/preview-only verification build.
- Changed `android:sync` to run `vite build && cap sync android` directly, avoiding the `npm run build` lifecycle and preventing an unintended OTA publish during Android preparation.
- This is a script-level safety correction only; no build or OTA publication was executed.
- The Vercel preview currently available for this branch is READY but is tied to older commit `2ddbcacfea879d93b922e273d59c185bc3389f87`, not the current branch head. It cannot validate the latest changes.
- The latest branch head after this correction is `091fe3380e58ac0c4c9ccec1ba414e3292bc3195`. The branch remains separate from `main` and the release branches.
- The available GitHub connector does not expose Actions secrets inventory, so the existence of a release-signing secret cannot be confirmed from this session. Secret values must never be displayed or copied into chat.
- APK inspection tools available in this runtime do not include `apksigner`, `aapt`, `aapt2`, or `apktool`; certificate continuity and Android manifest/version fields remain unverified.
- Version integrity remains blocked by conflicting historical records: `package.json` and Capacitor OTA config on this branch are `0.24.2`, while an older section of `VERSION_HISTORY.md` records `0.24.0` and a historical Android versionCode. Do not assign a new Android versionCode until the actual native build configuration and release artifact are inspected.
- No APK was built, no OTA bundle was published, no data/services were modified, and no production deployment or merge occurred.


## OTA publication and notification side-effect audit (2026-12-05)
- Inspected `scripts/publish-ota.mjs` directly. In addition to uploading `ota/<version>.zip` and overwriting `ota/latest.json` in Vercel Blob, it can POST an announcement that fans out through FCM when `ANNOUNCEMENTS_ADMIN_TOKEN` is present.
- Therefore `npm run build` in an environment carrying production Blob/admin secrets is a release operation with external side effects, not a harmless compile check.
- The Android sync script now deliberately bypasses npm's `postbuild` lifecycle. Do not invoke the publish script or a production build as part of verification without explicit release authorization.
- No OTA bundle, latest manifest, announcement, FCM push, archive, token, or user data was changed during this audit.
- The repository connector could not find tracked Android Gradle project files or the expected Android build workflow paths on this development branch. No claim is made that native build automation is currently configured on this branch.
- Both supplied APKs still contain the old embedded Capacitor appName `Study Pharma`; the two artifacts also report different Capacitor updater versions (`0.24.2` and `1.3.12`). They are not evidence of the requested renamed build.


## APK versus OTA version comparison correction (2026-12-05)
- Root cause confirmed in `src/app-updates.js`: APK release tags such as `1.3.14` were compared with `CapacitorUpdater.getBuiltinVersion()`, which returns an OTA bundle version, not Android's installed `versionName`.
- Corrected APK update detection to read the installed native version through `@capacitor/app` (`App.getInfo().version`) and compare only native three-part versions. Missing or malformed native/release versions now fail closed instead of inventing an update.
- Added pure version utilities and tests for numeric ordering, equal versions, v-prefixed tags, and malformed values.
- Added a unified `npm test` command and expanded the existing `test:preferences` command to include all `tests/*.test.js`, preserving compatibility with the existing CI step name.
- Historical GitHub Actions run `47339076373` for reference commit `e8b46a07b1db097796d8a31afc88ba3df15da4eb` confirms its successful Android build used native `versionName 1.3.14` and `versionCode 1003014`; its APK signature, package ID `com.study.dailytasks`, min SDK 26 and target SDK 35 were checked in that run. This is historical build evidence, not proof that the current redesign branch has a fresh APK.
- The same workflow run did not produce a new release because tag `v1.3.14` already existed; the APK was made available as a workflow artifact.
- The current redesign HEAD still has no associated GitHub Actions push run. The current branch's native build and its next versionCode remain unverified. Do not reuse or increment the historical versionCode by guesswork.
- No Firebase, Firestore, Supabase, Blob, FCM, production release, signing secret, or user data was changed. No APK was built or published by this correction.


## نتيجة إصلاح مقارنة APK/OTA (2026-12-05)
- تغييرات الإصلاح على فرع التطوير فقط:
  - `c0e3d46f023eb25649e5d6dae86f668b3e93454c`: استخدام Android native `versionName` في فحص APK.
  - `e97556ba7af4ac21096ec9584ae23d3acef7f92c`: إضافة أداة مقارنة إصدارات أصلية صارمة.
  - `bc6d813738c5659fe35be938988aeecc3e55ce2b`: إضافة اختبارات المقارنة.
  - `2205a1bf9b625db0ed77e0463cfc5bf1edafc7dc` و`204fed6e44cede5c2d36c2da26e32a97b8faa17a`: توسيع أوامر الاختبار لتشمل كل ملفات الاختبار.
  - `f7792b5a9e181a0c3ab4e7968117a2f20f9dd273` و`76124b1738f011004535cade3caaf196613206a6`: توثيق النتائج والحدود.
- تحقق منفصل بمنفذ Node المحلي من حالات المقارنة الثلاث: ترتيب الإصدارات، تساوي الإصدار، ورفض الصيغ غير الصالحة؛ **3 اختبارات نجحت**. هذا تحقق لوحدة المقارنة في عزل، وليس تشغيل `npm test` على نسخة المستودع.
- آخر commit للفرع: `76124b1738f011004535cade3caaf196613206a6`. الفرع متقدم 36 commit عن `feature/supabase-firebase-backups` ومتأخر 0، ولم يحدث دمج.
- استعلام GitHub Actions عن آخر commit لم يُظهر تشغيل push workflow. لذلك لا يوجد build أو APK جديد أو تحقق native لهذه التغييرات حتى الآن.
- لم يتم تشغيل `npm run build` أو `npm test` في المستودع، تجنباً لتشغيل lifecycle/نشر OTA أو الادعاء باختبار غير منفذ. لا يوجد نشر Vercel جديد أو OTA أو FCM.


## Android build environment re-check (2026-12-05)
- Rechecked the active execution environment: Node.js is `v22.16.0`, while the project declares `engines.node >=24.12.0`. This runtime does not satisfy the repository's declared Node engine.
- Java is present, but Gradle, Android SDK command-line tools, and ADB are not available in this environment. There is no checked-out project workspace under `/mnt/data`; only the two previously supplied APK files are present.
- Correction after deeper repository inspection: the actual workflow is `.github/workflows/android-apk.yml`; native build support files exist under `native/android/` (including `NativeDownloadsPlugin.java` and `google-services.json`). The generated `android/` Gradle project is created in CI by `npx cap add android`, so it is not expected to be tracked in the branch.
- The update comparison source now uses the native Android App plugin for APK version checks. OTA bundle version logic remains separate in `checkRemoteUpdate`.
- Build remains blocked pending a connected development machine or a verified Android build environment with Node >=24.12.0, Gradle/Android SDK, the existing signing identity, and the complete native project. Do not expose keystore contents or secrets.
- No build, OTA publish, FCM send, production deploy, merge, or data migration was performed.


## Android workflow recovery and CI build (2026-12-05)
- Recovered and inspected the real workflow `.github/workflows/android-apk.yml`; its build path uses Node 24, Java 21, Capacitor-generated Android Gradle files, Firebase Android configuration from `native/android/google-services.json`, and the native downloads bridge from `native/android/NativeDownloadsPlugin.java`.
- The workflow pins the original production signing certificate SHA-256 to `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`, and checks package ID `com.study.dailytasks`, min SDK 26, target SDK 35, APK signature scheme v2, and APK integrity. Secret values were not accessed or exposed.
- The workflow's push branch filter previously omitted `redesign/stady-pharma-premium-ui-2026-12`. Added this development branch to that filter in commit `d30e1609cb8ccacc58ab618797cfb8709fc6d92d`. This does not add it to the release-publishing condition: direct GitHub Release publishing remains limited to `main` and `stady_by_orabi_0.1`.
- GitHub Actions run `47480051968` (run number 362) started from that commit. Node 24 and Java 21 setup completed; dependency installation was in progress at the latest check. The APK build, signing, verification and artifact upload have not yet completed.
- Current `package.json` and Capacitor OTA version are both `0.24.2`. The workflow formula deterministically calculates Android `versionName 0.24.2` and `versionCode 1003242`. This is the intended CI input, not a claim that an APK has already been built or installed.
- The OTA publisher explicitly skips GitHub Actions refs other than `main` and `stady_by_orabi_0.1`; therefore this development-branch build does not publish OTA or invoke the announcements/FCM fanout. No production services, data, or release tags were changed.
- The two uploaded APKs remain historical binaries with old embedded appName `Study Pharma`; one embeds OTA version `0.24.2`, the other `1.3.12`. ZIP integrity was readable, but their Android signing certificates and manifest metadata were not verified in this environment.


### CI progress update
- Run `47480051968`: dependency installation, Firestore ownership/rules wiring checks, push API syntax checks, preferences tests, dependency audit, question-bank validation, material-library validation, web build, Android project generation, Firebase Android wiring, Android 8 minimum SDK enforcement, native download bridge installation, version calculation, Capacitor sync, and original keystore/alias validation all completed successfully.
- The workflow reached `Build signed release APK` and was still running at the latest status check. Signature verification, artifact upload, and APK metadata verification remain pending. No APK is claimed as complete yet.


## نتيجة بناء Android والتحقق من APK | 2026-12-05
- اكتمل GitHub Actions run #362، ID: `47480051968` على commit `d30e1609cb8ccacc58ab618797cfb8709fc6d92d` بنجاح؛ جميع خطوات job البناء نجحت، بما فيها إنشاء APK الموقّع والتحقق ورفع artifact.
- Artifact: `study_ByOrabi-APK`، ID `15915389524`، الحجم المضغوط 8,286,835 bytes، صالح حتى 2027-01-04. SHA-256 للأرشيف: `cdbcf42d8214f15fe024e8e8eef5161677d6b4366b9dbbfded1137231491f3bd`.
- تم تنزيل الأرشيف وفحصه محلياً؛ يحتوي ملفاً واحداً `app-release.apk` بحجم 8,926,001 bytes. SHA-256 للـAPK: `ed678c1c3795a003022014079f5d312411d5fe8f28c8956c1338ef3dec0f1456`. اجتاز اختبار ZIP integrity دون أخطاء.
- بيانات Android المؤكدة من manifest في CI: Package ID `com.study.dailytasks`، application label `نبض الصيدلة`، versionName `0.24.2`، versionCode `1003242`، min SDK 26، target SDK 35، compile SDK 35.
- الأذونات الموجودة في manifest تشمل POST_NOTIFICATIONS وREQUEST_INSTALL_PACKAGES وINTERNET وRECEIVE_BOOT_COMPLETED وWAKE_LOCK وACCESS_NETWORK_STATE، مع WRITE/READ_EXTERNAL_STORAGE محدودة إلى API 28. وجود الإذن في manifest لا يثبت أن المستخدم منحه أو أن كل مسار وظيفي اختُبر على جهاز.
- توقيع APK تحقق عبر APK Signature Scheme v2، بموقّع واحد وبصمة شهادة SHA-256 مطابقة للبصمة المثبتة في workflow: `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`.
- نجحت فحوص CI الخاصة بربط قواعد Firestore وحماية ملكية UID، وصياغة Push API، واختبارات تفضيلات التطبيق والترحيل القديم، وتدقيق الاعتماديات، ومكتبة الأسئلة والمواد، وبناء الويب ومزامنة Capacitor وبناء APK.
- خطوة Publish direct APK download تم تخطيها كما هو مقصود على فرع التطوير. لم يحدث نشر GitHub Release أو OTA أو إرسال FCM أو دمج إلى main/release.
- حدود التحقق: لم يُجر اختبار تثبيت أو تشغيل على محاكي أو هاتف حقيقي، ولم يُختبر منح الأذونات عملياً أو تدفق Firebase/Supabase/المزامنة الحية بعد التثبيت. لا تعتبر هذه الأمور مختبرة لمجرد نجاح CI.


## Pharma Plus product rebuild v2 | 2026-12-05
- استجابة لملاحظات فشل تجربة القائمة والمهام/التركيز، بدأ مسار إعادة بناء تجربة المنتج على فرع مستقل: `redesign/pharma-plus-product-rebuild-2026-12`، انطلاقاً من فرع إعادة التصميم السابق، دون دمج أو نشر.
- تمت مراجعة بنية `src/App.jsx` الفعلية: المكوّن `TasksApp` لا يزال monolith واحداً؛ المهام والتركيز كانا عمودين داخل شبكة واحدة، مع تبديل إظهار/إخفاء. القائمة الجانبية السابقة كانت تفتح بالزر فقط ولا تحتوي تنفيذ سحب حقيقياً لفتحها من الحافة أو إغلاقها بالسحب.
- أضيفت وثيقة مواصفات المنتج `docs/PRODUCT_REBUILD_SPEC_AR.md` مستندة إلى دراسة مرجعية لأساليب Todoist وTickTick وSunsama وStructured وForest، دون نسخ تصميم أي منتج.
- بدأ فصل مكوّن القائمة إلى `src/NavigationDrawer.jsx` مع دعم فتح RTL من الحافة اليمنى، والسحب للإغلاق، تجاهل السحب الرأسي، Escape، قفل تمرير الخلفية، وإعادة التركيز. أضيفت `src/navigation-drawer.css` و`src/drawer-gesture.js` واختبارات `tests/drawer-gesture.test.js`.
- تم ربط القائمة الجديدة في غلاف التطبيق بدلاً من markup الدرج القديم.
- بدأ إعادة تشكيل مساحة المهام: عروض اليوم/القادمة/كل المهام، عرض المهام بعرض كامل، إخفاء إحصاءات اليوم عند الانتقال إلى التركيز أو العروض غير اليومية. أضيف `src/task-view.js` واختبارات `tests/task-view.test.js`.
- بدأت إعادة تشكيل مساحة التركيز كصفحة كاملة بعرض مستقل مع مقدمة وتجربة مؤقت أكبر، مع الإبقاء على منطق الجلسات والتسجيل الحالي مؤقتاً لحين تدقيقه وفصله.
- أضيفت أنماط أولية لمساحتي المهام والتركيز إلى `src/index.css`.
- لم يتم تغيير Firestore/Supabase schema أو UID أو Package ID أو مفاتيح الإنتاج أو أرقام الإصدار أو بيانات المستخدمين.
- حالة التحقق: تمت مراجعة الملفات المعدلة من GitHub وتحقق توازن الأقواس والأقواس المستديرة نصياً، لكن لم يتم تشغيل Node tests أو Vite build أو APK build على runner فعلي بعد. استعلام GitHub Actions لم يُظهر run مرتبطاً بآخر commits التي أُنشئت عبر GitHub API؛ لا تُعامل التغييرات على أنها مختبرة أو صالحة للتثبيت.
- لا يوجد APK جديد لهذه النسخة، ولا OTA أو FCM أو GitHub Release أو نشر رسمي أو دمج إلى main/release.
- العمل غير مكتمل. المتبقي: بناء Inbox/Upcoming/Board/Calendar كعروض فعلية، تفكيك TaskEditor وTaskCard، إعادة بناء Focus flow بالكامل، تدقيق استمرارية المؤقت وسجلات الدراسة، اختبار pointer gestures على Android حقيقي، ثم تشغيل الاختبارات والبناء ومراجعة diff.


## Product rebuild continuation | 2026-12-05
- تم توسيع نطاق المهام إلى: اليوم، الوارد (المهام غير المؤرخة)، القادمة، المتأخرة (غير المكتملة فقط)، والكل. كل عرض يعرض عدداً محسوباً من بيانات المهام الحالية.
- أضيفت اختبارات مستقلة لمنطق نطاقات المهام والعدادات في `tests/task-view.test.js`.
- تم تحسين محرر المهمة بصرياً مع حوار دلالي مناسب للشاشات الصغيرة، مع الإبقاء على حقول التخزين الحالية وعدم إدخال حقول أو ترحيلات جديدة.
- تم تحسين هرمية صفحة التركيز بإضافة ملخص وقت الدراسة اليوم وعدد المهام غير المكتملة ونوع الجلسة، وإزالة مجموعة إعدادات صوتية مكررة من لوحة إعدادات المؤقت.
- كشف التدقيق أن `sessionElapsedSecondsRef` لم يكن يتلقى أي تحديث أثناء تشغيل المؤقت، ما يجعل التسجيل اليدوي غير موثوق. أضيف `src/timer-utils.js` واستخدام قياس elapsed wall-clock عبر أجزاء التشغيل والإيقاف المؤقت، مع تحديث الوقت عند الإيقاف، وإيقاف المؤقت قبل الحفظ اليدوي لمنع تداخل التسجيل.
- أصبحت سجلات جلسات التركيز اليدوية/المكتملة تستخدم تاريخ اليوم الفعلي بدلاً من التاريخ الذي قد يكون المستخدم يتصفحه في شاشة المهام.
- اختبارات الوحدة المعزولة التي شُغلت محلياً لملفي نطاقات المهام وقياس الوقت: 9/9 ناجحة. هذه ليست نتيجة تشغيل `npm test` على المستودع الكامل.
- GitHub Actions run #382 (ID `47481793920`) وصل إلى الاختبارات وفشل بسبب توقع خاطئ في اختبار `timer-utils` (الاختبار توقع 0 بينما نتيجة الدالة الصحيحة 5 عند baseline سالب مع 5 ثوانٍ صحيحة). تم تصحيح التوقع في commit `49753ff44da1e51d1cd1612c81f06cf4bc8ac5cf`. لم يظهر حتى الآن run جديد مرتبط بهذا commit، لذا لا نعلن نجاح CI.
- لم يتم تنفيذ Vite build أو Android Gradle/APK build بعد هذه التعديلات. لم يتم اختبار السحب على جهاز فعلي أو محاكي.
- لا تغيير في Firestore/Supabase schema أو UID أو Package ID أو بيانات المستخدمين. لا OTA ولا FCM ولا نشر أو دمج إلى فروع الإصدار.


## Product architecture expansion | 2026-12-05
- تم استخراج محرر المهام إلى `src/TaskEditor.jsx` مع الإبقاء على الاقتراحات السابقة للعناوين والمواد، والتحقق من العنوان، وحقول الأولوية والمدة والتاريخ والملاحظات. أصبح المكوّن مستقلاً ويستقبل state/actions من الغلاف، دون تغيير منطق حفظ Firestore.
- تم استخراج صفحة التركيز إلى `src/FocusWorkspace.jsx` مع إبقاء المؤقت والإشعارات والصوت والتذكير ضمن الخدمات والمنطق الحالي، وتقليل حجم مسؤوليات `TasksApp`.
- تمت إضافة `src/TaskBoard.jsx` كلوحة مهام Kanban بعمودين يعكسان الحقل الحقيقي الموجود حالياً: قيد الإنجاز ومكتملة. لم نضف حالة ثالثة مصطنعة أو حقلاً جديداً إلى Firestore.
- أصبح المستخدم يستطيع التبديل بين عرض القائمة ولوحة الإنجاز، إضافة إلى نطاقات اليوم/الوارد/القادمة/المتأخرة/الكل.
- أضيفت أنماط responsive للوحة، ومكونات مستقلة للمهام والتركيز ومحرر المهمة. أزيل autofocus من محرر المهمة حتى لا تُفتح لوحة مفاتيح Android تلقائياً عند فتح النافذة.
- اختبارات الوحدات المعزولة المكررة محلياً بعد إضافة اختبار اللوحة: 10/10 ناجحة.
- GitHub Actions run #395 (ID `47482258406`) مرتبط بآخر commit من واجهة اللوحة، وحالته عند آخر تحديث: قيد التنفيذ عند تثبيت الاعتماديات. لم تتوفر بعد نتيجة Vite build أو APK build.
- لا APK جديد ولا نشر OTA/FCM أو إصدار رسمي. لم تتغير بيانات Firestore أو Supabase أو Package ID أو مفاتيح الإنتاج.


## Build correction after component extraction | 2026-12-05
- GitHub Actions run #395 (ID `47482258406`) نجح في تثبيت الاعتماديات، وفحوص Firebase/Push، واختبارات الوحدة، وتدقيق الاعتماديات، والتحقق من مكتبة الأسئلة والمواد وتوليد الأصوات.
- فشل Vite build بسبب بقاء وسوم إغلاق قديمة بعد استخراج `FocusWorkspace`، وحدد esbuild تعارض الوسوم في `src/App.jsx` حول نهاية شبكة المهام والتركيز.
- تم إصلاح السبب بإزالة وسوم `section/div/aside` القديمة التي لم تعد مطلوبة بعد نقل الصفحة إلى `FocusWorkspace.jsx`.
- الإصلاح commit: `903d5e889c6e24bdc3d35c54aefa5dc15874ceb5`.
- GitHub Actions run #396 (ID `47482382663`) بدأ على commit الإصلاح. حالته عند التوثيق: تثبيت الاعتماديات قيد التنفيذ. لا نعلن نجاح Vite أو APK حتى انتهاء هذا التشغيل.
- اختبارات الوحدة المنفصلة محلياً: 10/10 ناجحة. لا يوجد اختبار Android على جهاز حقيقي.


## Latest CI checkpoint | 2026-12-05
- Run #396 / ID `47482382663` على إصلاح JSX الحالي.
- نجحت: تثبيت الاعتماديات، قواعد Firestore/UID، صياغة Push APIs، جميع اختبارات Node، npm audit، التحقق من مكتبة الأسئلة والمواد، توليد الأصوات، Vite build، توليد مشروع Android، إعداد موارد الصوت، إعداد Firebase Android، فرض minSdk 26، تثبيت Native Downloads bridge، ضبط إصدار Android، فحص وجود release، Capacitor sync، وتجهيز مفتاح التوقيع الأصلي.
- المرحلة الحالية: `Build signed release APK` قيد التنفيذ. لم تبدأ بعد مراحل التحقق من manifest/signature ورفع artifact.
- لا يوجد APK مثبت أو artifact متحقق منه حتى الآن. لا OTA ولا نشر رسمي.


## Verified Android APK artifact | 2026-12-05
- GitHub Actions run #396 / `47482382663` اكتمل بنجاح، وجميع خطوات البناء والتحقق والرفع انتهت بنجاح.
- APK: `study_ByOrabi-APK`, artifact ID `15917375212`, الحجم المضغوط 8,293,637 bytes، مدة الاحتفاظ حتى 2027-01-04.
- مصدر APK: commit `903d5e889c6e24bdc3d35c54aefa5dc15874ceb5` على فرع `redesign/pharma-plus-product-rebuild-2026-12`.
- SHA-256 للملف APK نفسه: `03badc1d080cf4e6e6173ad3c993b0e43e33ab4c01c314406081bede0a600355`.
- SHA-256 لأرشيف artifact ZIP: `fbf786b1b38db1a26a5c2fdc7e446796202a3cbcce6f882b2db1a53109c2cde7`.
- تحقق workflow من APK archive وDEX وPackage ID ومدى SDK والحجم والتوقيع المثبت production signer. Package ID: `com.study.dailytasks`; versionName: `0.24.2`; versionCode: `1003242`; targetSdk: `35`; minSdk enforced at `26`. اسم التطبيق في manifest: `نبض الصيدلة`.
- خطوة Publish direct APK download تم تخطيها؛ المتاح حالياً هو artifact عبر صفحة GitHub Actions، وليس GitHub Release عاماً.
- لم يتم تثبيت APK على هاتف أو محاكي، ولم يتم اختبار التحديث فوق بيانات مستخدم فعلية. لا OTA ولا نشر رسمي.


## 2026-12-05 | فصل المهام والتركيز ومؤقت شاشة القفل

- آخر commit مصدر لهذه الدفعة: `ae90404386d79602b1c6a967c2cec44f10d1d24a`.
- تم تحويل عرض المهام والتركيز إلى مسارين متبادلين، بحيث لا يبقى محتوى القسم الآخر مركباً في الواجهة النشطة.
- تم توسيط تعليمات السحب وزيادة المسافة بين زري المهام والتركيز.
- تم ضبط تنسيق التاريخ العربي لاستخدام الأرقام اللاتينية، مع بقاء نصوص الواجهة عربية.
- تمت إضافة صوت tick للمتصفح، وصوت عداد أصلي عبر خدمة Android عند تفعيل الصوت.
- تمت إضافة `TimerLockScreenPlugin` و`TimerForegroundService`؛ تعرض الخدمة إشعاراً مستمراً عاماً على شاشة القفل مع عد تنازلي عبر Chronometer، وتستخدم Foreground Service من نوع specialUse. طلب إذن الإشعارات عند بدء المؤقت.
- تحفظ حالة المؤقت وموعد انتهائه محلياً لاستعادة الوقت المتبقي عند العودة إلى مساحة التركيز، ويعاد احتساب الوقت المنقضي حتى لا تضيع مدة الجلسة عند تبديل المساحة.
- إصدار المصدر المستهدف: `0.24.3`، ورقم Android versionCode المحسوب من workflow: `1003243`. لا يعد ذلك إصدار APK مثبتاً أو منشوراً قبل اجتياز فحص APK.
- GitHub Actions run `47484181873` (run #413) يبني commit المصدر أعلاه. نجح بناء الويب، وتوليد Android، وتثبيت ملفات خدمة المؤقت، وCapacitor Sync. بناء APK الأصلي ما زال قيد التنفيذ عند آخر فحص.
- لا يوجد جهاز Android أو محاكي متصل في بيئة العمل؛ لم يتم اختبار إشعار شاشة القفل أو صوت المؤقت على هاتف حقيقي بعد.
- إشعار العد التنازلي هو وسيلة العرض التي يسمح بها Android على شاشة القفل؛ لا يحاول التطبيق استبدال شاشة القفل أو فرض واجهة كاملة فوق النظام. يعتمد ظهور الإشعار على إذن الإشعارات وإعدادات شاشة القفل لدى المستخدم.
- لم يحدث دمج إلى `main` أو فرع إصدار، ولم يتم نشر OTA أو إصدار رسمي أو إرسال إشعار جماعي.


## APK 0.24.3 verified | 2026-12-05
- اكتمل GitHub Actions run #413 / `47484181873` بنجاح، بما في ذلك Build signed release APK وVerify وUpload.
- Version Name `0.24.3`; Version Code `1003243`; Package ID `com.study.dailytasks`; minSdk `26`; targetSdk `35`.
- المصدر: commit `ae90404386d79602b1c6a967c2cec44f10d1d24a`، الفرع `redesign/pharma-plus-product-rebuild-2026-12`.
- Artifact ID `15917621601`; ZIP SHA-256 `cbbf2378c7f6c0b14668e2a34df8769b2b45632ee04925ff59cda3f6a7a651e3`; APK SHA-256 `863668e0ff0bc0fdb778d2c3a93da92ffd333c1ae6114d358c16b340e8267a8a`.
- فحص CI: توقيع APK v2 صالح وبصمة الإنتاج المثبتة مطابقة؛ Package ID وSDK وDEX وسلامة archive اجتازت الفحص.
- تم تنزيل ZIP واستخراج `STADY-PHARMA-0.24.3.apk` إلى بيئة التسليم والتحقق من وجود ملفات DEX ووجود أصناف خدمة المؤقت الأصلية.
- لم يتم التثبيت على هاتف أو محاكي. لم يتم التحقق ميدانياً من ظهور إشعار شاشة القفل أو سماع صوت العداد أو أداء الخدمة أثناء قفل الشاشة.
- خطوة Publish direct APK download تخطيت، لذلك لا يوجد رابط GitHub Release عام. لم يتم OTA أو نشر رسمي أو دمج.


## إعادة تصميم المهام والتركيز | 2026-12-05
- دراسة مرجعية لأنماط Todoist وTickTick وThings 3 وForest وPomofocus، مع توثيق المبادئ والهوية الأصلية في `docs/REDESIGN_RESEARCH_AR.md`.
- إعادة بناء `src/TaskBoard.jsx`: لوحة إنجاز بمجموعتي المهام المفتوحة والمكتملة، مؤشر تقدم، بيانات المهمة وإجراءاتها.
- إعادة بناء `src/FocusWorkspace.jsx`: مساحة تركيز مستقلة، مؤقت بارز، تبديل التركيز/الاستراحة، ربط المهمة، الصوت، معاينة الأصوات، إشعارات الجهاز والتذكير اليومي.
- إضافة نظام تصميم متناسق في `src/index.css` وتنسيق بطاقات المهام وقسم نطاقات العرض في `src/App.jsx`، مع تحسين دعم الوضع الداكن.
- الحفاظ على callbacks الحالية وعدم تعديل مخطط Firestore أو بيانات المستخدمين أو إعدادات Firebase/Supabase.
- التغييرات على فرع التطوير فقط: `redesign/pharma-plus-product-rebuild-2026-12`. لا دمج ولا نشر رسمي ولا OTA ولا FCM جماعي.
- GitHub Actions run #417 / ID `47485314989` بدأ، وكان في مرحلة تثبيت الاعتماديات عند آخر تحقق. لا توجد نتيجة build نهائية بعد.
- لا يوجد APK جديد مؤكد من هذه الدفعة، ولم يتم اختبار الواجهة على هاتف أو محاكي. يلزم مراجعة CI ثم اختبار بصري وتفاعلي على Android.


## تحديث التحقق من دفعة إعادة التصميم | 2026-12-05
- تم استكمال تحسينات الوضع الداكن ومحرر المهمة وحالات التركيز والتفاعل.
- نتيجة run #417 / `47485314989`: أُلغي أثناء مرحلة تثبيت الاعتماديات، ولم يصل إلى اختبارات المشروع أو Vite build أو Android build.
- أُجريت تحديثات مصدرية لاحقة بعد ذلك، لذلك لا يجوز اعتبار run #417 تحققاً من آخر نسخة على الفرع.
- آخر ما تم التحقق منه هنا هو وجود الملفات المعدلة على فرع التطوير، وليس نجاح البناء أو الاختبار.
- يلزم تشغيل workflow على رأس الفرع الحالي قبل اعتماد الدفعة أو تسليم APK. لم يتم نشر OTA أو إنشاء إصدار رسمي.

## توجيه التصميم المعتمد: نفس الألوان، لغة بصرية جديدة | 2026-12-05
- تم اعتماد الاحتفاظ بلوحة الألوان الأساسية الموجودة في التطبيق: Indigo `#6366f1` وViolet `#8b5cf6` وEmerald `#10b981` وAmber `#f59e0b` مع درجات Slate المحايدة.
- جرى تصحيح اتجاه CSS السابق الذي أدخل تركوازاً جديداً، وأضيفت طبقة تنسيق تعيد الألوان الأصلية لقسم المهام والتركيز مع الحفاظ على الوضع الداكن.
- تم تحديث مجموعة الأيقونات في TaskBoard وFocusWorkspace إلى رموز Lucide أحدث وأكثر اتساقاً.
- تم ضبط تدرج أحجام النصوص مع الإبقاء على خط IBM Plex Sans Arabic المثبت حالياً لتجنب إدخال اعتماد خط جديد دون حاجة.
- تم تغيير النغمات الافتراضية داخل التطبيق إلى sonar-tap وdeep-chime وvictory-bells وsoft-pulse، وهي تسلسلات Web Audio موجودة مسبقاً في محرك النغمات. لا يعني ذلك أن أصوات إشعارات Android الأصلية قد تغيرت؛ قنوات Android تحتاج ملفات موارد صوتية منفصلة والتحقق منها.
- آخر commit للواجهة والأيقونات: `689164ced598d616dea26ef894f0dd613466d284`. آخر commit للأصوات: `7828f7822b6e734c6d049c100d90fbb3175a6991`. الفرع: `redesign/pharma-plus-product-rebuild-2026-12`.
- GitHub Actions run #425 / ID `47485840085` ظهر بحالة pending عند آخر تحقق؛ لا توجد نتيجة build نهائية مؤكدة حتى الآن.
- لم يتم نشر OTA أو دمج أو إصدار APK جديد مؤكد، ولم يتم اختبار الصوت أو الواجهة على هاتف حقيقي.


## تحقق CI لإصلاح CSS وبناء Android | 2026-12-05
- تم تحديد سبب فشل run #425 بدقة في commit `689164ced598d616dea26ef894f0dd613466d284`: قوس إغلاق مفقود في كتلة `@media(prefers-reduced-motion:reduce)` بالسطر 659 من `src/index.css`.
- الملف الحالي على فرع التطوير يحتوي إغلاق الكتلة الصحيح. تم التحقق من البناء اللاحق عبر GitHub Actions run #428 / ID `47486036658` على commit `7c5e735739043e8f803d2360dde0c70d46aa0e95`، والنتيجة Success.
- نجحت اختبارات Firestore UID ownership wiring وPush API syntax وversioned preferences migration وdependency audit، كما نجح Vite build وCapacitor/Android generation وnative sound resources وFirebase Android configuration وCapacitor Sync وبناء APK والتحقق من التوقيع والـmanifest ورفع artifact.
- Artifact: `study_ByOrabi-APK`, ID `15918423343`, ZIP SHA-256 `2b2c2ed800a902c5c4cec261c85357b07829a7aa4adb6bb582da4948bcafe12f`, الاحتفاظ حتى 2027-01-04. APK SHA-256 `49adf331baa5f2215311263ede859bb07ec3cceb0d7cacc51f904a46544acae2`.
- تحقق APK: Package ID `com.study.dailytasks`; Version Name `0.24.3`; Version Code `1003243`; targetSdk `35`; minSdk `26`; توقيع APK v2 صالح وبصمة شهادة الإنتاج المثبتة مطابقة. فُحص ZIP وDEX وAndroidManifest بنجاح.
- **مانع إصدار:** هذه القيم `0.24.3 / 1003243` مطابقة للإصدار السابق الموثق في run #413، لذلك لا يجوز اعتماد هذا artifact كتحديث قابل للتثبيت فوق النسخة السابقة أو اعتباره إصداراً جديداً. يجب رفع مصدر الإصدار المركزي وversionCode إلى قيمة جديدة غير مستخدمة، ثم إعادة البناء والتحقق.
- لم يتم تثبيت APK على هاتف أو محاكي، ولم يتم اختبار بيانات المستخدم الفعلية أو المزامنة أو الإشعارات ميدانياً. خطوة نشر GitHub Release تخطيت، ولا OTA أو دمج أو نشر رسمي.


## متابعة 2026-12-05 | تصحيح ترقيم APK
- اكتُشف أن بناء `0.24.3` ينتج `versionCode 1003243` المكرر، ولذلك لم يُعتمد APK ذلك البناء كتحديث.
- تم رفع `package.json` وCapacitorUpdater إلى `0.24.4`، بما يقابل `versionCode 1003244` وفق معادلة Android الحالية.
- تم إيقاف job البناء مؤقتاً أثناء توحيد ملفات الإصدار لمنع بناء وسيط بإعدادات متضاربة؛ سيُعاد تفعيله بعد اكتمال التعديلات.
- لم يتم نشر OTA أو إرسال إشعارات أو نشر GitHub Release أو دمج إلى main/release.
- النتيجة النهائية تعتمد على نجاح CI والتحقق من APK الناتج.

## نتيجة بناء APK 0.24.4 | 2026-12-05
- CI run `47486558374` نجح بالكامل، job `145569529313`.
- الإصدار الأصلي: `0.24.4`، Android versionCode: `1003244`، Package ID: `com.study.dailytasks`.
- APK SHA-256: `cf10e4e61baf21faf2597af90acb3cec2f0537e4cbc403cf3d8196659e1923b5`، الحجم 8,941,533 bytes.
- تحقق CI من APK v2 signature، شهادة التوقيع الأصلية، minSdk 26، targetSdk 35، Package ID، DEX وسلامة الأرشيف. Artifact ID `15918484004`.
- النشر الرسمي وOTA وFCM والدمج إلى main/release لم تتم.
- المتبقي: تثبيت واختبار التطبيق على هاتف فعلي، والتحقق العملي من تسجيل الدخول والمزامنة والإشعارات والأذونات وسلوك المؤقت بالخلفية.


## إعادة تصميم المهام والتركيز — معاينة 0.24.5
- تم استبدال مساحة العرض القديمة بواجهتي TaskScreen وFocusWorkspace V2.
- تم إنشاء `src/workspace-v2.css` لتخطيط ثابت الارتفاع، RTL، الثيم الداكن، responsive وreduced-motion.
- بناء الويب وتهيئة Android وتوقيع APK نجحت في CI للنسخة 0.24.4 على كود إعادة التصميم.
- لا تستخدم APK 0.24.4 كتحديث لأن Version Code 1003244 يتطابق مع نسخة سابقة. تم رفع package/Capacitor إلى 0.24.5 ورفع حاجز Version Code إلى >1003244.
- المطلوب الآن: بناء APK 0.24.5، مراجعة الواجهات بصرياً، اختبار وظائف المهام والمؤقت والصوت والإشعارات على جهاز Android، ثم تحديث هذه الحالة بالأدلة.
- لا يوجد نشر إنتاجي أو دمج إلى main/release أو تغيير بيانات Firebase/Supabase.

### متابعة QA إضافية
- عولج حد الارتفاع الأدنى الثابت في تخطيط workspace للشاشات القصيرة، وأضيف breakpoint حتى 560px لتقليل احتمال ظهور تمرير رأسي على الأجهزة منخفضة الارتفاع: commit `d5df6b9ad705df5f79f4cf927822f58f8ec7fdeb`.
- تمت مراجعة مسار صوت المؤقت: نبضة `digital-tick` كل ثانية تعمل في الواجهة غير الأصلية عندما يكون الصوت مفعلاً، بينما لا يتم تقليدها داخل Android Native؛ أصوات الخلفية/الشاشة المقفلة تبقى ضمن خدمة Android الأصلية ولا نثبت نجاحها دون اختبار جهاز.
- تم تأكيد أن معادلة Android لهذه النسخة تعطي Version Code مستهدفاً `1003245` لـ `0.24.5`.
- لا يزال سجل CI لنسخة 0.24.5 غير متاح في التحقق الحالي؛ أحدث بناء موثق هو 0.24.4، لذلك لا يوجد APK 0.24.5 مؤكد للتسليم بعد.


## إعادة الهندسة الشاملة — تحديث 2026-12-05
- فرع العمل الحالي: `redesign/holistic-ui-motion-audio-2026-12`، أُنشئ من رأس فرع إعادة التصميم السابق `ddb950fb6782d8e5afda83f9a22e017e2dfa6864`.
- تمت مراجعة آخر 10 commits للفرع الأساسي، وهي تشمل معالجة ارتفاع الشاشات الصغيرة ومراجعة صوت المؤقت وتوثيق QA.
- تم تنفيذ الدفعة الأولى في الشاشة الرئيسية والقائمة الجانبية:
  - نقل روابط الإشعارات والتحديثات والإعدادات إلى القائمة الجانبية، وإزالة أزرارها من الشريط العلوي.
  - وضع زر التواصل بجانب تبديل الثيم، وتحديث زر الدخول للمهام إلى «ابدأ بتنظيم وقتك».
  - حذف اختصارات صندوق الوارد والتقويم التي لم تكن تفتح وجهات مستقلة.
  - إضافة زر زجاجي للشريط العلوي، وخلفية ضبابية للقائمة، ولوحة خضراء/ذهبية، وحركة دخول متتابعة.
- الملفات المعدلة: `src/App.jsx`, `src/NavigationDrawer.jsx`, `src/navigation-drawer.css`, `package.json`, `capacitor.config.ts`, `.github/workflows/android-apk.yml`.
- لم تتغير Firebase أو Firestore أو Supabase أو RLS أو UID أو Package ID أو مفاتيح الإنتاج.
- تمت مراجعة سجل البناء السابق: GitHub Actions run `47488283323` نجح على الفرع الأساسي لإصدار `0.24.5`، وArtifact ID `15919278480`. هذا الدليل يخص النسخة الأساسية قبل تعديلات هذا الفرع، وليس بناء هذه التعديلات.
- الإصدار التالي المخصص للمعاينة: Web `0.24.6`، OTA config `0.24.6`، وAndroid versionCode المستهدف وفق معادلة workflow هو `1003246`. لم يُثبت بعد داخل APK.
- حالة بناء هذا الفرع: نجح GitHub Actions run `47497517778` (run #445)، job `145603857254`. Artifact ID `15923445909`، حجم APK `8,302,967` bytes، وSHA-256 للـAPK `da6ec1c1b78bf8ece9971d44e98c7a6a129f009886eb500f1d5b80d46e4963ed`. تم التحقق من `versionName 0.24.6` و`versionCode 1003246` وPackage ID `com.study.dailytasks` وminSdk 26 وtargetSdk 35 وتوقيع APK v2 وبصمة شهادة الإنتاج المحددة في workflow. لم يتم اختبار التثبيت أو التشغيل على محاكي أو هاتف حقيقي.
- لم يتم نشر OTA أو GitHub Release أو نشر Vercel إنتاجي أو دمج إلى `main`/فروع الإصدار.
- المتبقي: بناء 0.24.6 والتحقق من APK والتوقيع وPackage ID وVersion Name/Code، ثم اختبار القائمة والثيم واللمس والتمرير على أجهزة فعلية، وبعدها مواصلة هندسة المهام والتركيز والصوت والتحديثات.


## مطابقة الملفات المرفقة مع مصدر المشروع
- الملفان المرفقان هما APK binaries وليسا أرشيفي مصدر؛ لا يحتويان على ملفات React/Vite المصدرية.
- SHA-256 للملف `تحديث study_ByOrabi`: `4d68473a8b28ef0c6dd3302e25908f05c6647764a532c49af1ccf6a3abbce9ea`. وCapacitorUpdater version داخل config: `1.3.12`.
- SHA-256 للملف `app-release.apk`: `f9bfffab57150003b70c3162a1e48cac40260ba18babd4bd17fef380124ec906`. وCapacitorUpdater version داخل config: `0.24.2`.
- كلا الملفين يعرضان `appName: Study Pharma` وHTML title `Study Pharma` داخل الأصول المضمّنة، بخلاف مصدر الفرع الحالي الذي يحدد Android appName `نبض الصيدلة` والاسم الداخلي `Pharma Plus`.
- لذلك لا تُستخدم الملفات المرفقة كمرجع مصدر أو كدليل على أن أحدث تغييرات الفرع مثبتة؛ يلزم اعتماد APK الذي ينتج من CI الحالي بعد فحصه.

- نتيجة CI: تم تخطي خطوة نشر GitHub Release، كما أن `publish-ota.mjs` يتخطى نشر OTA لأي GitHub Actions ref غير `main` أو `stady_by_orabi_0.1`. لم يتم نشر OTA أو إرسال إشعار جماعي.


## إصلاح حفظ الإشعارات غير المقروءة — 0.24.7 قيد التحقق
- تم تحديد السبب الجذري: `NotificationCenter.jsx` كان يحذف `sdt_announcement_read_ids_v1` عند كل فتح، كما كان يبدأ حالة القراءة بقائمة فارغة بدلاً من قراءتها من التخزين.
- تم إنشاء `src/notification-state.js` لتوحيد تصفية الإعلانات وقراءة/حفظ معرفات الإشعارات وعدّ غير المقروء منها.
- تم ربط عدد غير المقروء الحقيقي بالشريط الجانبي، ولا يظهر المؤشر الأحمر إلا عند وجود إشعارات غير مقروءة مؤكدة من مصدر الإعلانات.
- أضيف خيار «تحديد الكل كمقروء» إلى مركز الإشعارات، واختبارات وحدة لحفظ الحالة والتصفية والعد وجلب العدد.
- تم رفع Web/OTA إلى `0.24.7` لتجنب إعادة استخدام Android versionCode `1003246` الذي بُني بنجاح في 0.24.6؛ رقم البناء المستهدف الجديد `1003247`.
- أضيف تشغيل مجموعة الاختبارات الكاملة `npm test` إلى Workflow.
- حالة 0.24.7: CI queued/running، ولا يوجد APK متحقق منه بعد. لم يتم نشر OTA أو GitHub Release أو إرسال إشعارات.


## نتيجة إصدار 0.24.7
- GitHub Actions run `47497855375` اكتمل بنجاح، job `145604928262`.
- Artifact ID `15923158156`، الاسم `study_ByOrabi-APK`، الحجم `8,303,632` bytes.
- Android versionName `0.24.7`، versionCode `1003247`، Package ID `com.study.dailytasks`، minSdk 26، targetSdk 35.
- اجتاز فحص APK signature v2، وفحص شهادة التوقيع الأصلية، ووجود DEX وAndroidManifest.
- اجتازت مجموعة اختبارات الوحدة الكاملة، واختبارات التفضيلات، وفحوص Firebase UID ownership وPush API syntax وبيانات المحتوى وفحص الثغرات.
- لا نشر OTA أو GitHub Release من فرع التطوير. لم يتم تثبيت APK على هاتف أو محاكي.
- رابط تفاصيل البناء: https://github.com/mohammaad2005123o-svg/study-daily-tasks/actions/runs/47497855375

## المرحلة التالية — 0.24.8
- إضافة ساعة Tick-Tock أصلية مولّدة برمجياً مع نمط ميكانيكي/رقمي، مستوى صوت مستقل، حفظ الإعدادات، وإيقاف عند إيقاف المؤقت.
- تم وصل الساعة بالمؤقت الفعلي في الواجهة الأمامية على Android WebView والويب. تشغيلها في الخلفية غير مدعوم حالياً ويظل عبر إشعارات/خدمات Android الموجودة.
- تمت إضافة اختبارات تطبيع وحفظ تفضيلات الساعة.
- 0.24.8 قيد CI؛ لم يتم اعتماد APK قبل نجاح التحقق من التوقيع والهوية.


## متابعة موثقة | Android 0.24.8 ودفعة ألوان مساحة العمل — 2026-12-05
- تم التحقق من GitHub Actions run `47498430825` (run #475) على commit `3a131d49237bac27a0018314bbe9f847a7798c33`: نجاح جميع خطوات CI، بما فيها الاختبارات وبناء الويب ومزامنة Capacitor وبناء APK الموقّع والتحقق ورفع Artifact.
- Artifact `study_ByOrabi-APK` ID `15923986132`، الحجم 8,304,259 bytes، SHA-256 للأرشيف `d1988bb533b34a311f5a73e422c27c1ffe3ada2dbdaa03a2de8d73198c661d61`.
- Version Name المستهدف `0.24.8` وVersion Code وفق workflow `1003248`؛ Package ID `com.study.dailytasks`. لا يوجد اختبار تثبيت أو تشغيل على هاتف/محاكي.
- بعد نجاح ذلك البناء، تم تعديل `src/workspace-v2.css` في commit `3491e8fb534df152163ff492dd0fe5def6097518` لتوحيد لوحة مساحة العمل: بنفسجي `#7047b8`، بنفسجي فاتح `#9a76d6`، أخضر `#18865b`، ذهبي `#c99a32`. بقيت ألوان الثيمات والخلفيات كما هي، ولم تُمس البيانات أو خدمات Firebase/Supabase.
- **مهم:** APK Artifact أعلاه سابق لتعديل الألوان ولا يتضمنه. يلزم انتظار CI جديد على رأس الفرع الحالي قبل تسليم APK يحتوي التغيير.
- لم يتم نشر OTA أو GitHub Release أو Vercel إنتاجي أو دمج إلى فروع الإنتاج.


## آخر تحقق للبناء — 2026-12-05 (run #476)
- الحالة: نجاح GitHub Actions run `47498801340` على commit `3491e8fb534df152163ff492dd0fe5def6097518`، ويتضمن لوحة ألوان مساحة العمل الموحدة.
- APK Artifact: `study_ByOrabi-APK` ID `15923607941`، الحجم `8,304,241` bytes، SHA-256 لأرشيف ZIP `57b38e80c8c61b09ca76edeaad5138a36befb986eb08f608b86e8f91fa88e60d`.
- Version Name `0.24.8`، Version Code وفق Workflow `1003248`، Package ID `com.study.dailytasks`. نجح فحص APK compatibility/signature في CI.
- لم يتم التثبيت أو الاختبار على جهاز فعلي أو محاكي. لم يتم نشر GitHub Release أو OTA أو الدمج إلى main/release.
- رابط البناء: https://github.com/mohammaad2005123o-svg/study-daily-tasks/actions/runs/47498801340
- الخطوة العملية التالية: مراجعة التشغيل على Android حقيقي، خصوصاً القائمة واللمس والثيم، ثم مواصلة تحسين واجهتي المهام والتركيز مع الحفاظ على جميع عمليات CRUD والبيانات الحالية.

- تم تنزيل Artifact واستخراج APK فعلياً: `app-release.apk` بحجم `8,944,661` bytes؛ SHA-256 للـAPK: `938bf5362c4594282a40fd57f226f7e6cd1a081fc7170661a54646f80c67d9e1`. تم التحقق من وجود AndroidManifest وDEX داخل الحزمة. تحقق التوقيع والتوافق النهائي من CI الناجح؛ لم يتم إجراء تثبيت أو اختبار جهاز.


## متابعة إصلاح اللمس والقائمة والصوت | 2026-12-05
- الفرع الحالي: `redesign/holistic-ui-motion-audio-2026-12`، آخر commit كود: `e863c97750770585a493fff0503e8e972b57c979`.
- تم توحيد إتاحة القائمة الجانبية على الشاشة الرئيسية ومساحة المهام/التركيز، ونقل زر الإعدادات من رأس مساحة المهام إلى القائمة.
- تم تكبير مناطق اللمس المرئية/العملية للقائمة وضبط ارتفاع عناصرها ومحاذاة الأيقونات والنصوص، وإضافة حركة دخول خفيفة.
- تم منع تعارض سحب حافة RTL مع سحب تحديث الرئيسية والسحب الأفقي لمساحة المهام بحجز 36px من الحافة اليمنى لتفاعل القائمة.
- تم استبدال fallback إصدار OTA الثابت بمنع المقارنة عند تعذر قراءة الإصدار المثبت، كي لا يظهر تحديث مبني على إصدار مفترض.
- تم فصل صوت Tick-Tock عن محرك أصوات واجهة المستخدم، مع إعادة استخدام AudioContext وتناوب صحيح يبدأ بـ tick ثم tock.
- مؤشر تحديث القائمة يظهر فقط إذا أكد مصدر OTA أو GitHub APK توفر تحديث، ومؤشر الإشعارات يعتمد على العدد غير المقروء.
- CI run #486 / `47516444524` قيد التنفيذ؛ يلزم انتظار النتيجة قبل اعتماد APK.
- الاختبارات الكاملة وفحوص Firebase UID وPush API وفحص الاعتماديات وVite build وتهيئة Android نجحت في run #484 السابق على commit `f2c70f6adfe53f53a1346b873ae0ea1b9964ffc3`، لكن run #484 لا يشمل آخر إصلاح edge gesture ولا تصحيح ترتيب tick/tock. لذلك لا يُعد دليلاً على آخر commit.
- لا يوجد اختبار هاتف أو محاكي حتى الآن. لا نشر OTA أو GitHub Release أو دمج أو تغيير خدمات/بيانات الإنتاج.


### آخر تحديث للواجهة الرئيسية
- تم تثبيت تخطيط الشاشة الرئيسية على ارتفاع viewport ديناميكي واحد مع مراعاة safe-area وتقليل المسافات والبطاقات على الشاشات القصيرة.
- آخر commit كود: `7297635cf10f3211befd6db69727dbcca88d99e2`.
- CI run #487 / `47516536844` هو التحقق المطلوب للـhead الحالي؛ لا تعتمد run #484 أو #486 على أنها تغطي هذا التغيير.
- الاختبارات السابقة في run #484 نجحت، لكنها تخص commit أقدم. لا تزال مراجعة اللمس/الأصوات على هاتف فعلي مطلوبة.


## تحديث هندسي — 2026-12-05 (0.24.9 قيد التحقق)
- آخر commit مصدر وقت بدء البناء: `518bcf61d7562142b47c8e634e62c920d09091dd` على فرع التطوير الحالي.
- الإصدار المستهدف: Web/Package `0.24.9`، وCapacitor OTA baseline `0.24.9`، Android versionCode المتوقع `1003249`؛ لم يُثبت بعد من APK.
- القائمة الجانبية أصبحت متاحة من المكتبة الصيدلانية أيضاً، وأزيل زر إعداداتها المنفصل لصالح القائمة المشتركة.
- أضيف زر رجوع مرئي إلى ترويسة مساحة المهام، وأزيلت حركة CSS التي كانت تتنافس مع transform الخاص بالسحب على لوحة القائمة.
- عُززت أهداف اللمس، وثُبّت touch-action لمساحة العمل، وأضيف تهيئة WebAudio من ضغطة بدء المؤقت.
- مؤشر التحديث اليدوي يستخدم حلقة سهمين متعاكسة الحركة حول رمز الصيدلة؛ فحص التحديث ما زال يعتمد على manifest وإصدار APK المنشور ولا ينشئ تحديثاً وهمياً.
- CI run `47516800657` (#492) اجتاز الاختبارات وفحوص الخدمات وبناء الويب وCapacitor sync، لكنه فشل في Gradle بسبب HTTP 429 من Maven Central. لم ينتج APK.
- CI run `47517051364` (#498) بدأ من commit `518bcf61d7562142b47c8e634e62c920d09091dd`؛ بانتظار نتيجة بناء APK والتحقق من التوقيع.
- لم تُجرَ تغييرات على Firebase/Firestore أو Supabase أو بيانات المستخدمين. لم يُرسل أي إشعار جماعي، ولم يحدث نشر رسمي أو دمج.
- لا يوجد اختبار هاتف حقيقي أو محاكي مثبت حتى الآن.


## حالة البناء والتحقق — 0.24.9 | 2026-12-05
- الحالة: APK إنتاجي موقّع تم بناؤه والتحقق منه في CI، وجاهز للتثبيت اليدوي والاختبار الميداني؛ لم يتم نشره رسمياً.
- الفرع: `redesign/holistic-ui-motion-audio-2026-12`; مصدر البناء: `518bcf61d7562142b47c8e634e62c920d09091dd`.
- GitHub Actions run #498 / `47517051364`: نجاح كامل؛ Gradle BUILD SUCCESSFUL، وفحص APK أكد archive وDEX وPackage ID وSDK range والحجم وتوقيع الإنتاج المثبّت.
- Native Android versionName `0.24.9`; versionCode `1003249`; Package ID `com.study.dailytasks`.
- Artifact ID `15931148616` (`study_ByOrabi-APK`)، حجم ZIP 8,305,466 bytes، SHA-256: `a6c99e924e9495f4501066e6a216483d2228ad8fe284b724ea269397b231663e`.
- APK المستخرج: 8,946,185 bytes، SHA-256: `e58e8908ad7ebc27aee1bdd2eb5c5ceb758a308e87d8acbf3168f0cf793f3458`.
- اجتازت الاختبارات الآلية، فحوص Firestore UID/Push API، تدقيق الاعتماديات، بناء Web، Capacitor sync، وفحص التوقيع والتوافق.
- لم يتم تثبيت APK على هاتف أو محاكي؛ يجب اختبار اللمس والسحب والقائمة والأيقونات والصوت والمؤقت والإشعارات على جهاز فعلي قبل اعتبار إصلاحات UX مكتملة.
- لم يتم نشر OTA أو GitHub Release أو Vercel production، ولم يحدث دمج إلى main/release. لم تتغير بيانات أو إعدادات Firebase/Supabase.
- رابط CI: https://github.com/mohammaad2005123o-svg/study-daily-tasks/actions/runs/47517051364

## Drawer and focus redesign — 0.24.10 | 2026-12-05
- Active isolated branch: `redesign/drawer-focus-ux-2026-12`.
- Based on previously verified 0.24.9 development head; no production branch was changed.
- Updated app/Capacitor version to `0.24.10`; expected Android versionCode from the checked workflow formula is `1003250`. Package ID remains `com.study.dailytasks`.
- Fixed drawer gesture detection to support horizontal left swipes from the main screen surface, including fast swipes, while preserving vertical scrolling and form controls.
- Removed backdrop and drawer backdrop-filter blur; panel now uses a crisp opaque surface.
- Removed the duplicate Tasks/Focus entry from the drawer and restored the blue welcome CTA «ابدأ بتنظيم وقتك» as the single home entry into the tasks/focus workspace.
- Updated task/focus visual tokens, cards, text hierarchy, button/tap dimensions, focus controls, and reduced-motion behavior.
- Replaced harsh mechanical/digital clock clicks with a quiet low-amplitude sine pulse; old stored sound modes normalize to the gentle profile. Timer sound remains foreground-only unless native notification/foreground-service sound is separately implemented.
- Added the isolated branch to the Android validation workflow. Its direct GitHub Release publishing condition remains limited to `main` and `stady_by_orabi_0.1`; the non-production OTA postbuild guard remains active for this redesign branch.
- No Firebase, Firestore, Supabase, RLS, FCM, user data, device tokens, backups, or production configuration was changed.
- No OTA bundle, public release, Vercel production deployment, push announcement, or merge was performed.
- Pending: inspect the Actions run, test suite/build/APK signature/version integrity, review the final diff, then request physical-device QA.

## 0.24.10 build verification — 2026-12-05
- GitHub Actions run #505 `47538868991` succeeded for source commit `ff41663eb2f99eebe5518d0d3fec51f910dfa8a6`.
- All unit tests passed, including preferences migration and drawer fast-swipe tests. Firestore UID guard, push API syntax, dependency audit, content checks, PDF/material library checks passed.
- Vite production build, Capacitor sync, Android Gradle release build, and APK signature/manifest validation passed.
- APK identity: `com.study.dailytasks`, versionName `0.24.10`, versionCode `1003250`, minSdk 26, targetSdk 35, launcher appName `نبض الصيدلة`.
- APK signature v2 verified against the pinned original production signer SHA-256 `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`.
- Artifact ID `15940646953`; extracted APK size `8,946,749` bytes; SHA-256 `be66197490d2a6eb787c7d57581200c194805352537c6890ec1995548b4a39b8`.
- OTA postbuild guard explicitly skipped publication on this non-production branch. Direct GitHub Release step skipped. No Vercel production deploy, FCM announcement, data/service changes, or merge occurred.
- Remaining QA: install and exercise the APK on a physical Android device. CI does not prove the drawer gesture, blur appearance, touch feel, or audio quality on the user's hardware.


## 0.24.11 — requested welcome restoration and Android verification | 2026-12-05
- Branch: `redesign/drawer-focus-ux-2026-12`; app-code source commit: `f1852985172ac571a22236e4ce6b48d3b79d25d2`.
- GitHub Actions run #511 / `47547947323`: success. Pull-request validation run #513 / `47547986281`: success.
- Restored the exact welcome copy: «مركزك اليومي للتعلّم»، «كل ما تحتاجه لدراستك، في مكان واحد.» and «انتقل بين تنظيم المهام وجلسات التركيز ومراجع الصيدلة من مساحة واحدة واضحة وسهلة الاستخدام.».
- Primary home CTA is «ابدأ بتنظيم يومك» and remains the single home entry to Tasks/Focus. Pharmacy Library remains a separate home entry. Drawer contains Home, Pharmacy, Notifications, Updates and Settings.
- Added `tests/home-entry.test.js` to guard the welcome copy and single home task entry. Complete Node test suite passed.
- Android: versionName `0.24.11`; versionCode `1003251`; Package ID `com.study.dailytasks`; minSdk `26`; targetSdk `35`; Capacitor updater baseline `0.24.11`; launcher app name `نبض الصيدلة`.
- APK Artifact ID `15944482225`; artifact ZIP size 8,305,940 bytes; artifact ZIP SHA-256 `6298a3c952de4810103c1a35f906c01f97f5c612911bba92e6f10359d39633ff`.
- Extracted APK size 8,946,845 bytes; APK SHA-256 `66078c8b91537ad72cc317bff0c197a40041e83db8dd272c8ef00c74c1b2d583`.
- APK Signature Scheme v2 verified; original signer certificate SHA-256 `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`.
- Workflow confirmed the OTA publisher skipped publication on the non-production branch and direct GitHub Release publication was skipped. No Vercel deployment, merge, FCM announcement, Firebase/Supabase schema or data change occurred.
- Source artifact ID `15944058074`; source content was repackaged locally with a correct `PharmaPlus-0.24.11/` root directory as `PharmaPlus-0.24.11_FULL_SOURCE.zip`.
- No physical-device or emulator test has been performed. Drawer touch/velocity, background behavior, and audio quality still require hands-on Android QA.


### 0.24.11 — CI workflow naming follow-up build
- Workflow run #514 / `47548446177` succeeded on CI-only commit `f5fdefce1e5204f5fefeb4e1a5d6684e9e41b5f5`; app code is unchanged from the already tested `f1852985172ac571a22236e4ce6b48d3b79d25d2`.
- Final delivered APK is from Artifact ID `15944158581`; artifact ZIP SHA-256 `05d8c3dfd44e0c4905063e8ee1bd5ac8f5594ab461aaa2577132c24fd0a04435`.
- Extracted APK: 8,946,845 bytes; SHA-256 `b724bc3d49cbb220c3d061c6f369aa92e11e9480d21c1a828a4e7620a0a0475a`. Signature v2 and original pinned signer verified again.
- Source artifact ID `15944663984`; the workflow now derives the source archive name and root folder from the canonical package version.


## 0.24.12 drawer refinement in progress
- Development branch: `redesign/drawer-focus-ux-2026-12`; draft PR #8.
- Drawer redesign: solid opaque panel with no backdrop blur or visible dimming; transparent click-catcher only for outside dismissal.
- Drawer opening button and pointer gesture listeners are active only on `section === 'home'`. Drawer-opening controls have been removed from Tasks and Pharmacy screens. Leaving home closes the drawer.
- Drawer destinations remain real buttons for Home, Pharmacy Library, Notifications, Updates, and Settings, each with an explanatory subtitle and larger hit target.
- New regression coverage: `tests/drawer-scope.test.js`.
- Package/Web/Capacitor updater candidate: `0.24.12`; expected Android versionCode `1003252`. CI build pending; no APK or device test claimed yet.


## تحديث القائمة الجانبية — 0.24.13 قيد التحقق
- تم اعتماد لوحة ألوان بيج/عاجي وذهبي شامبانيا وبنفسجي، مع أيقونات ذات طبقات زجاجية ولمعان وحدود شفافة وظلال دقيقة.
- تحسين دخول/خروج اللوحة بتأثير translate3d + opacity + scale، وتأخير متتابع خفيف لعناصر القائمة، مع احترام إعداد تقليل الحركة.
- إصلاح دورة إظهار المكوّن عند الإغلاق حتى لا يُزال فوراً قبل اكتمال حركة الخروج؛ مدة الإغلاق 430ms.
- بقي backdrop شفافاً تماماً بلا تعتيم أو blur، واقتصر الزجاج على حاويات الأيقونات.
- إصدار المرشح: `0.24.13`؛ versionCode المتوقع `1003253`، بانتظار إثبات CI وAPK.
- لا تغييرات في Firebase أو Supabase أو البيانات أو Package ID. لا نشر OTA أو دمج أو نشر رسمي.


## Global UI motion system — 0.24.14 candidate
- Branch: `feature/global-motion-system-2026-12`; based on verified drawer candidate commit `e9e241b314434505794f7feece0fb85115f4d39e`.
- Added centralized motion tokens and a dependency-free Web Animations API observer for page, list/card, and popup entrances.
- CSS micro-interactions use 180ms ease-out and scale(.96); drawer timing is 350ms open / 250ms close; page transitions 300ms; list/card entrance 300ms with 45ms stagger.
- CSS and WAAPI both respect `prefers-reduced-motion`; WAAPI durations, stagger delays and easing are read from centralized CSS variables; animated properties are restricted to transform and opacity in the new motion layer.
- Candidate package version: 0.24.14. Build and test evidence pending.
- No OTA, production deployment, merge, Firebase/Supabase data change, or native package identity change.


## الحالة الحالية — Android 0.24.14 | 2026-12-05
- آخر بناء ناجح: GitHub Actions run #559 / `47555420505` على commit `0d573ddf2032d69076c9d036618e122ba2d98982` في `feature/global-motion-system-2026-12`.
- Android: versionName `0.24.14`، versionCode `1003254`، Package ID `com.study.dailytasks`، minSdk 26، targetSdk 35.
- APK Artifact ID `15947329135`; APK SHA-256 `44ed83c9fda029256fd1ef2f3cc97595443aacea91d45394be690eb3e0551364`; توقيع v2 وبصمة شهادة الإنتاج تم التحقق منهما في CI.
- Source Artifact ID `15947428358`; أرشيف المصدر المستخرج يحتوي 92 ملفاً.
- نجحت اختبارات Node الكاملة، فحوص Firestore UID ownership وPush API، تدقيق الاعتماديات، فحوص ملفات المحتوى، Vite production build، Capacitor sync، Gradle release build، APK manifest/DEX/SDK/signature، ورفع artifact.
- PR #10: https://github.com/mohammaad2005123o-svg/study-daily-tasks/pull/10 — مفتوح كـ Draft وغير مدموج. PR #8 الأساس لم يدمج أيضاً.
- لم يتم نشر OTA أو GitHub Release أو Vercel production أو إشعارات FCM. لم تتغير خدمات Firebase/Supabase أو بيانات المستخدمين أو Package ID.
- المتبقي: اختبار تثبيت وتشغيل على هاتف Android فعلي، والتحقق من التفاعلات والحركة عملياً. لا يوجد قياس FPS فعلي ولا ادعاء بتحقيق 60fps.
- ملاحظة مراجعة: motion runtime يستهدف عناصر الصفحات والبطاقات والـtooltips/listboxes عبر selectors موجودة في المصدر؛ التغطية البصرية والسلوكية لكل شاشة تحتاج QA يدوي قبل إعلان اكتمال جميع الانتقالات.


## Motion for React integration — active development (2026-12-05)
- Branch: `feature/motion-react-integration-2026-12`, based on verified motion-system source commit `bc0882d93669824482cfea21ea995976d3491674`.
- Added the MIT-licensed `motion` package pinned to `14.14.0`; the application remains on React `18.3.1`.
- Replaced the global MutationObserver/WAAPI runtime with React-owned transitions for Tasks/Focus page changes, task-card layout/entrance, drawer-link stagger and task-editor enter/exit. Existing RTL drawer pointer gesture handlers and close/focus management remain intact.
- `MotionConfig` follows the OS reduced-motion preference and the app's own reduced-motion setting. Shared CSS timing tokens remain for the drawer and legacy surfaces.
- No Firebase, Firestore, Supabase, user data, Package ID, Android version, OTA manifest, or production settings were changed.
- GitHub Actions run #567 / `47557397758` على commit `5bada0b1220760ded4f8ad4d0df6cbd79c3c7d70`: اكتمل بنجاح؛ الاختبارات، تدقيق الاعتماديات، Vite build، Capacitor sync، Gradle signed release APK، فحص APK والتوقيع، ورفع APK وأرشيف المصدر نجحت.
- APK artifact ID `15948556850` (archive SHA-256 `d11635296095ee5ec272bf1988e546ec5b94222d46dc4ad4be753737482056b9`); source artifact ID `15948751359` (archive SHA-256 `d3207d8dee868173a975145c8cd792f34fbc1efb2df2f1ebda2d8e9160a96b43`). APK SHA-256: `96e112d257261011ebe60fc3f3b932b9f28ee323cecc04503538ab35384ea6c7`.
- تحقق CI من APK Signature Scheme v2 وبصمة شهادة الإنتاج، Package ID `com.study.dailytasks`، versionName `0.24.14`، versionCode `1003254`، وSDK target 35. لم يتم اختبار التثبيت أو التشغيل على هاتف/محاكي فعلي.
- فحص Vercel ما زال يعرض build-rate-limit؛ لم يُنشر أي تحديث عبر Vercel. لا OTA أو GitHub Release أو دمج أو نشر رسمي. PR #11 ما زال Draft ومفتوحاً.


## CI follow-up — Motion for React integration
- PR #11: https://github.com/mohammaad2005123o-svg/study-daily-tasks/pull/11 (Draft; base is the existing motion-system development branch).
- Run #564 / `47557041233` reached the existing drawer-scope test and failed because that test required a literal `<button>` tag. The implementation changed the element to `motion.button` while preserving its button semantics and callback; the stale test assertion was updated in commit `64129dfd582e4751d215d9a8343b7b53e5aa6c79`.
- Run #565 / `47557170020` أُلغي قبل اكتمال التحقق، ولا يُستخدم كدليل نجاح. التشغيل النهائي Run #567 / `47557397758` اكتمل بنجاح كما هو موثق أعلاه.
- Vercel check currently reports the project's deployment build-rate limit; no Vercel deployment was attempted or published from this branch.
- No APK, OTA, GitHub Release, production deployment, or merge has been made from this branch.


## Motion drawer follow-up — CSS animation ownership fix (2026-12-05)
- أثناء مراجعة CSS بعد نجاح APK، ظهر تعارض وراثي: قواعد keyframes القديمة في `index.css` كانت ما تزال تستهدف `.sdt-home-drawer` و`.sdt-drawer-link`، وقد تتغلب على transform/opacity التي يديرها Motion.
- عولج السبب في `src/navigation-drawer.css` بتعطيل keyframes القديمة داخل طبقة القائمة فقط، لتصبح حركات اللوحة والروابط مملوكة لـ Motion for React.
- أضيفت assertions تمنع عودة التعارض في `tests/ui-motion.test.js`.
- commits: `1035fc21a25d08842f5484e851b4174e0091e70a` (CSS) ثم `3603f37621420ae3ecfa825de1d8224d255f3e79` و`dd67e86664785ba308cd0140133cd7f9c0104117` (tests).
- تحقق محلي من ملفات المصدر المحدثة: 10/10 اختبارات مستهدفة للقائمة والحركة نجحت باستخدام Node 22. لم يُنفذ Vite build أو Android build بعد هذا التصحيح؛ APK السابق مبني من commit أقدم ولا يحتوي إصلاح CSS هذا.
- يجب إعادة تشغيل CI وبناء APK جديد قبل استخدامه للاختبار على الهاتف. لم يتغير إصدار Android أو Package ID، ولا توجد تغييرات بيانات أو خدمات أو نشر.


## Motion drawer regression follow-up (2026-12-05)
- Follow-up commits: `7fccd870add45402c0a97f1ffd8a5e59cce49247` removes the legacy `animation` and `animation-delay` declarations from the drawer-link rule; `1da8bc5a2ed313f17d7d374cff2bf745c53f687c` strengthens the regression test so the drawer-link rule cannot override Motion for React.
- Root cause: the previous `animation: none !important` declaration was followed by a second `animation: sdt-drawer-item-in ...` declaration in the same CSS rule. The latter re-enabled the legacy keyframes and could compete with Motion transforms/opacity. The conflicting declarations are now removed.
- Local verification against the updated source snapshot: `node --test tests/*.test.js` passed 44/44. This is a Node unit-test result only; it is not a Vite build, Android build, APK verification, emulator test, or physical-device test.
- Latest branch head: `1da8bc5a2ed313f17d7d374cff2bf745c53f687c`. GitHub Actions returned no push or pull_request run for this SHA at the time of inspection. No new APK exists for this fix.
- No Firebase/Supabase production data, schemas, identities, secrets, Android package ID, or release versions were changed. PR #11 remains draft and unmerged.


## CI regression-test correction (2026-12-05)
- Android workflow run #572 (`47558599924`) checked out commit `1da8bc5a2ed313f17d7d374cff2bf745c53f687c` and failed at the new drawer CSS assertion: the test's regular expression was over-escaped and therefore did not capture the CSS rule. All 43 other tests passed; the failure was in the assertion implementation, not an application runtime failure.
- Corrected the test to locate the `.sdt-drawer-link` block by string boundaries and assert exactly one `animation` declaration (the intentional `animation: none !important`). Commit: `1369f1745bf720cfbc0171541bbe9d8cf5cc9550`.
- Local complete Node suite after correction: 44/44 passed. GitHub Actions run #573 (`47558759371`) is now building this exact commit; final outcome and APK artifacts remain pending until the workflow completes.


## Android CI and APK verification completed (2026-12-05)
- GitHub Actions run #573 / `47558759371` succeeded on app-code commit `1369f1745bf720cfbc0171541bbe9d8cf5cc9550`. Passed: dependency install, Firestore/UID wiring checks, push API syntax, preferences tests, full Node suite (44/44), npm audit, content validators, sound generation, Vite production build, Capacitor Android generation/sync, and Gradle signed release APK build.
- APK verification passed: ZIP integrity, DEX and manifest presence, Package ID `com.study.dailytasks`, versionName `0.24.14`, versionCode `1003254`, minSdk 26, targetSdk 35, APK Signature Scheme v2, and production certificate SHA-256 `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`.
- APK artifact ID `15948753946`, workflow artifact digest SHA-256 `0e2e1b0c5c04458dc5274fd87fcf140f74adb4c03b59c0836292bb3f4a55cd01`; extracted APK SHA-256 `1bacaf2f70e97341897d4ceabe15696ec170714a3c88d869175a85d85fcf17a9`.
- Source artifact ID `15948694017`; artifact digest SHA-256 `89dfbecd1f08d8fb57aa86eddfcc2f015482848f599ac6a8499ac888fb0c8527`; inner source ZIP SHA-256 `591a2f5a7cbb1642fd55b25364cd0ab3fd924503d46712197d1a0f4022fc3d66`.
- Artifacts were downloaded and ZIP integrity checked locally. This confirms CI APK packaging/signature checks, not installation or interaction on a physical device/emulator. No FPS claim is made.
- Run #573 did not publish a GitHub Release/OTA: the workflow's release step was skipped on this development branch. PR #11 remains Draft/unmerged. The run's app code is commit `1369f174...`; subsequent branch commits only update project documentation/PR description.


## App-wide touch/performance optimization — active QA (2026-12-05)
- Development branch: `feature/app-wide-performance-optimization-2026-12`; Draft PR #12: https://github.com/mohammaad2005123o-svg/study-daily-tasks/pull/12 (base: existing Motion for React branch).
- Root cause found in drawer: the old pointermove handler called React `setState` on every move event, causing repeated component renders during finger tracking. Replaced drag position/opacity with MotionValues; React state is now changed only at horizontal-gesture activation and completion. Gesture direction, RTL thresholds, click suppression, drawer scope, focus handling and navigation callbacks are retained.
- Removed unnecessary staggered motion from drawer links, reduced touch-path blur/filter work, removed global button/icon transform animations, changed common touch feedback to short opacity feedback, removed task-card layout measurement/stagger, shortened Tasks/Focus transition and removed `AnimatePresence mode="wait"`.
- Passed app-level reduced-motion preference into the drawer's imperative MotionValue animation. Reduced touch-path blur in workspace overlays and controls.
- Local complete Node test suite on the corresponding corrected source snapshot: 44/44 passed. This is a source/unit-test result, not device FPS evidence.
- GitHub Actions run #580 / `47560359997` on code commit `f61c6d4d8baeaf6510781dcdac3abca1d4b90514`: test suite, dependency audit, question/PDF validators, Vite build, Capacitor generation/sync and native setup passed; Gradle signed APK build and signature/manifest verification were still running at last inspection.
- A prior run #574 failed because the newly added test used an incorrectly escaped regular expression; the test was corrected to count occurrences using string splitting. No application build was performed in that failed run.
- No versionName/versionCode, Package ID, Firebase/Supabase services, identities, user data, backup schemas, secrets or production settings were changed. No OTA, Release, merge or production deployment.
- No physical-device/emulator test or measured FPS/frame-time profile has been completed. Full-app smoothness remains unproven until real-device QA; this branch is a performance correction candidate, not an official release.

## Home pull-to-refresh touch-path follow-up (2026-12-05)
- Additional jank source found: the home-screen `touchmove` handler called `setPullDistance` for every finger movement, rerendering the App tree while pulling down.
- Replaced per-frame React updates with direct CSS custom-property writes on the pull indicator; React state changes only when the indicator first appears or crosses the ready-to-release threshold. Touch-axis lock, 78px refresh threshold, 4-second minimum progress display and real refresh callback are preserved.
- Removed backdrop blur from the pull indicator on touch/coarse-pointer devices.
- Local full Node suite after adding regression coverage: 45/45 passed.
- CI run #580 succeeded on the first performance batch. Run #583 / `47560766465` validates this additional home pull-to-refresh change on app-code SHA `09bfd4495d086f97ee9f8e6bc95d9b23f7edb324`; result and APK remain pending.


## Workspace animation ownership correction (2026-12-05)
- Final source audit found another conflict: `workspace-v2.css` still applied legacy CSS keyframes to `.sdt-v2-page-transition` and `.sdt-v2-task-row`, while Motion for React controlled the same opacity/transform properties. This caused duplicate animation work and could delay direct interaction feedback.
- Removed the legacy page/task keyframes and task-row transform transition; Motion is now the single owner of these React-managed transforms.
- Added regression coverage for page/task CSS animation ownership. Full local Node suite now passes 46/46.
- GitHub Actions run #586 / `47560962959` validates the latest app-code commit `d08d28902e23cd1eddebc275af6010955a496b91`; Vite/Android build and APK verification remain pending.


## Performance QA APK build and install compatibility (2026-12-05)
- Run #586 / `47560962959` succeeded on app-code commit `d08d28902e23cd1eddebc275af6010955a496b91`: full Node tests (46/46), npm audit, Vite production build, Capacitor sync, Gradle signed APK build, APK archive/DEX/manifest and signature checks all passed.
- Run #586 APK was verified as `0.24.14` / versionCode `1003254` / Package ID `com.study.dailytasks` / minSdk 26 / targetSdk 35; production signer SHA-256 remained `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`; APK Signature Scheme v2 verified. APK SHA-256: `0005e8cdb38ead038696f4be2a3d4b291bf0f2131b01bd2723184cce9434bf62`. Artifact ID `15949613276`.
- Because the user has already installed a `0.24.14` test build, a same-versionCode APK cannot be relied on as an in-place update. Incremented the package source version to `0.24.15`; workflow mapping will produce Android versionCode `1003255`, preserving Package ID and signer so Android can update in place without uninstalling app data.
- Latest versioned build run #587 / `47561244793` is validating commit `20244454ee3b2b90e587389f371d4f15f3ae68de`; final APK and signature verification remain pending.
- No OTA, GitHub Release, production deployment, data/service migration, merge or mass notification.


## Motion 15 and direct workspace gesture correction — 2026-12-05
- Branch: `feature/motion-15-native-workspace-gestures-2026-12`; Draft PR #13: https://github.com/mohammaad2005123o-svg/study-daily-tasks/pull/13 (base: performance QA branch; not merged).
- Reviewed upstream `motiondivision/motion` main: package `framer-motion` version 15.0.1, React peer support `^18 || ^19`, changelog dated 2026-12-04. The app already used `motion/react`; dependency upgraded from 14.14.0 to 15.0.1, no copied library source or duplicate engine.
- Additional root cause: Tasks/Focus swipe only inspected touchstart/touchend, so content did not track the finger. Replaced with Pointer Events, axis lock, pointer capture, direct MotionValue transform, velocity-aware spring settling and resistant boundary behavior.
- Tasks/Focus transitions now use one moving page layer; tab presses use the same spring transition. Reduced-motion preference is respected.
- Pomodoro tick previously called `setSecondsLeft` every 500ms even while Tasks was shown. It now updates only while Focus is visible and at 1-second intervals; elapsed time remains based on the wall-clock deadline.
- Version source bumped to 0.24.16; Motion dependency 15.0.1. Android versionCode expected from workflow mapping; must verify actual APK metadata after CI.
- CI run #590 / 47563049446 was queued/running on commit d7a98cb284a055d4e7dd57d1b56f23d648a393c3 at documentation time. No test/build/APK success claimed until final result.
- No real device/emulator test or FPS/frame-time profile yet. No Package ID, Firebase/Supabase, user data, signing key, permissions or production configuration changes. No OTA/Release/production deployment or merge.

- Additional gesture path audited in PharmacyHub: PDF pinch-zoom previously called `setZoom` at up to ~60 updates/second, causing every PDFPage to rerender/repaint its canvas. Pinch now updates a compositor preview transform directly and commits the zoom state once when the gesture ends; PDF canvas rendering occurs once per completed pinch. Regression test added.
- Latest full validation run #592 / 47563242956 is queued/pending on source commit d4e00f59e673c0daa3a2d439925c72f49709b227; previous run #590 was interrupted by subsequent source updates. Await final test/build/APK checks.


## Final CI verification — 0.24.16 Motion QA candidate (2026-12-05)
- GitHub Actions run #592 / ID `47563242956` completed successfully for application source commit `d4e00f59e673c0daa3a2d439925c72f49709b227` (branch `feature/motion-15-native-workspace-gestures-2026-12`). Complete unit test suite, dependency audit, Vite production build, Capacitor sync, Gradle release build, APK integrity/manifest/signature verification and source archive packaging all succeeded.
- Android: versionName `0.24.16`; versionCode `1003256`; Package ID `com.study.dailytasks`; minSdk 26; targetSdk 35.
- APK SHA-256: `43c959933b2fecc12e47c3e9da5019b74b840e315c4af0dc0d626e7fcff0a521`. Signature Scheme v2 verified; production certificate fingerprint remains `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`.
- APK artifact ID `15950673841` (8,371,471-byte ZIP). Source artifact ID `15950683840` (214,441-byte ZIP); source archive SHA-256 `31428106fdd32c42c6550d7dbaa95d42c95384a0e42067b68cb5292b78feae47`. Both archives downloaded and ZIP integrity checked locally; extracted APK SHA-256 matches CI output.
- APK and source are QA artifacts, not official releases. Direct publish step was skipped on the development branch. No OTA, GitHub Release, production deployment, merge, Firebase/Supabase/data migration, or physical-device/emulator QA was performed.
- Required next validation: install APK over 0.24.15 without uninstalling, then test finger-following Tasks/Focus swipes, drawer gestures, rapid button presses, and PDF pinch zoom on the user's Android device. Smoothness/FPS is not yet proven on hardware.


---

## Deep Quality Audit — Pharma Plus quality platform branch (2026-12-05)

- Active isolated engineering branch: `engineering/pharma-plus-quality-platform-2026-12-05`.
- Branch base: Motion QA source/documentation commit `db955f8eb3463951b9e8d49d8db4497e9f65f99e`; no merge to `main` or release branch.
- Initial audit confirmed that the current candidate uses React 18, Vite 6, Capacitor 7, Motion 15.0.1, Lucide React, Firebase and PDF.js. Motion is already integrated; downloading a second copy of Motion source would duplicate the animation runtime and is not planned.
- Added a pure OTA publication policy and regression tests. OTA publication now requires `PUBLISH_OTA=true` plus an approved production context. Update push announcements separately require `SEND_UPDATE_ANNOUNCEMENT=true` and the existing server credential. A normal production build no longer silently publishes an OTA bundle or sends a device-wide update announcement.
- Removed the stale hard-coded OTA release note; the manifest now uses `OTA_RELEASE_NOTES` or a neutral default.
- Added the quality branch to the existing Android CI workflow. CI run #593 / ID `47566424466` was queued/in progress at the time of this update; no pass/fail result is claimed until it completes.
- Confirmed candidate version sources are inconsistent: package version is `0.24.16`, CapacitorUpdater built-in version in `capacitor.config.ts` is `0.24.11`, and OTA manifest `nativeMinVersion` is hard-coded to `1.3.3`. The app update check compares these as semantic versions. This requires a dedicated version-compatibility redesign before any OTA publication; no version numbers or release tags were changed in this audit step.
- The APK update checker currently compares GitHub release tag/versionName with the installed Android versionName. Because the repository has reindexed version names from the historical `1.3.x` series to `0.24.x` while preserving monotonic Android versionCode, semantic version comparison alone is not a safe upgrade-order check. Resolve against Android build/versionCode metadata before publishing a reindexed APK.
- Current published GitHub release observed during audit is still `v1.3.12`; the `0.24.16` candidate is a QA artifact and must not be presented as a production release.
- No Firebase/Firestore/Supabase schema, user record, UID, task data, notification archive, FCM token, production secret, production deployment, OTA bundle, or official GitHub release was modified by this audit.
- No physical-device or emulator interaction test has yet been performed. CI checks are not a substitute for real Android gesture, accessibility, lifecycle, audio, or performance validation.
- Next gates: complete run #593; add runtime browser/device tests; correct native/OTA/build version provenance; audit Firebase and FCM registration/auth boundaries; profile PDF/React render performance; then run an emulator and physical-device test matrix before considering a release.


## Deep audit continuation — data safety, versioning and validation (2026-12-05)

### Implemented on the isolated QA branch
- Study session persistence now uses one Firestore `writeBatch` for the study log and linked task's `loggedMinutes` update, avoiding the prior two-write partial-success window. A single-flight guard blocks concurrent duplicate taps and releases on both success and failure.
- Added unit coverage for single-flight behavior and the atomic batch write path.
- Introduced `native-compatibility.json` as a version line separate from the user-facing package/Web version. CapacitorUpdater's built-in compatibility marker and the OTA manifest now read the same value (`1.0.0`). Older installed native bundles below this baseline will require a full APK, which is the safe behavior.
- APK update detection now prefers Android's installed build identifier (`App.getInfo().build`) and a matching versionCode mapping instead of comparing reindexed versionName values as SemVer.
- Corrected the versionCode mapping to remain monotonic across the active `0.x` reindexed line and future major lines. The previous QA artifact's versionCode was `1003256`; the new mapping reserves a higher band for `0.x` and preserves the historical `1.2.x/1.3.x` codes. The next QA build must verify the actual APK versionCode from the built artifact.
- Added the currently deployed `firebase-backup` Edge Function source to the repository, preserving manual Firebase JWKS/issuer/audience verification and UID matching. Added server-side validation to reject all-empty snapshots, plus client-side prevention before the request is sent.
- Read-only Supabase audit: project `zcsaxlehefhralunealq` is `ACTIVE_HEALTHY`; `public.firebase_backups` has RLS enabled, no direct end-user policies, only `service_role`/owner table grants, and the expected unique index on `(firebase_uid, app_id, backup_date)`. The audit counted 24 rows across 24 UIDs: 9 non-empty and 15 all-empty snapshots. No rows were modified or deleted.
- Supabase Edge Function `firebase-backup` is active at version 3 with platform `verify_jwt=false`; its handler independently verifies Firebase ID tokens against Google's secure-token JWKS and matches `claims.sub` to `firebaseUid`. This is intentional for Firebase-token auth and must remain manually verified.
- The app still has an automatic anonymous Firebase sign-in fallback when no injected custom token exists. This is a data-identity risk to review, but changing it now could orphan existing anonymous UIDs and their data; no auth flow or UID behavior was changed.
- Vercel Blob's PDF validator returned HTTP 403 for a HEAD probe on a public Blob URL. The validator now probes a bounded GET byte range and checks the PDF signature rather than assuming HEAD is supported. CI run #613 / ID `47567200382` is the current verification run; its outcome is pending at this update.
- GitHub Actions run #612 exposed a faulty static test anchor for the empty-backup guard (69/70 tests passed); the assertion was corrected in the next commit. An earlier run also failed the PDF HEAD probe. Neither run is reported as a successful build.
- Desktop Commander reports no connected devices. Therefore no physical Android device, emulator, real touch gesture, accessibility tree, background/closed-app notification, or frame-rate test has been performed.
- No production Supabase function deployment, database write, Firebase change, Vercel deployment, OTA publication, update announcement, official GitHub release, merge to `main`, or user-data migration was performed.


## Latest CI checkpoint — 2026-12-05 20:49 UTC

- Run #615 verified 70/70 unit tests, dependency audit, question bank, PDF library, generated sound assets, and web build. It then exposed a Capacitor config-loader incompatibility caused by a runtime ESM import in `capacitor.config.ts`; no APK was produced in that run.
- Replaced the runtime import with a loader-compatible constant mirrored from `native-compatibility.json`; the native compatibility test now asserts the values match.
- Run #617 / ID `47567515015` has passed: dependency installation, Firestore ownership checks, serverless push syntax, preference migration tests, all 70 unit tests, `npm audit` (0 vulnerabilities), 100-question bank validation, six-PDF library validation, sound generation, Vite build, Android project generation, Firebase Android configuration, Android minimum compatibility, download/lock-screen native resources, Capacitor sync, and signing-key configuration.
- Run #617 is currently building the signed release APK. APK signature/versionCode verification and artifact upload have not yet completed; no APK is claimed or linked until those steps pass.
- The PDF storage 403 was intermittent: run #615's full six-file bounded-range validation passed. Continue monitoring this check in subsequent runs rather than suppressing it.
- Operational incident disclosure: one QA helper file was briefly created on `main` due an omitted branch argument, then immediately deleted. The file is absent from the current `main` tree; `main` now points to cleanup commit `92f9b2c362ad36fd0890d6b35ccc8de08635dd50`, so its history contains the temporary add/remove pair. No application source, release, secret, or production data was changed by that incident. All subsequent work is confined to the engineering QA branch.

## Gestures, APK handoff and PDF storage root cause — 2026-12-06

- Current engineering branch HEAD: `78eba3c8b09fbf6aca52de07bab192866e9b03e9`.
- Right-half drawer gesture is isolated from left-half Tasks/Focus paging. Interactive controls are excluded from drawer gesture capture. Regression tests are included in the branch.
- GitHub Actions run #626 / ID `47570228018` checked out the exact HEAD above. Unit suite, dependency audit, content validators, sound generation, Vite build, Capacitor/Android generation, signed release APK build, APK compatibility/signature verification and source archive packaging all succeeded. The full workflow is **failed**, not green, because the external PDF availability gate failed for all 6 PDFs with HTTP 403.
- APK QA artifact: `study_ByOrabi-APK`, artifact ID `15954032013`; source archive artifact ID `15954351296`. APK metadata verified by CI: versionName `0.24.16`, versionCode `10024016`, Package ID `com.study.dailytasks`, launcher label `نبض الصيدلة`, minSdk 26, targetSdk 35, APK signature checks passed. These are QA artifacts only; the direct-publish step was skipped and no official release/OTA was made.
- Vercel read-only storage inspection identified the exact PDF outage cause: Blob store `study-byorabi-materials` (store `store_OrhopDlWJOsQUp05`) is `limits-exceeded-suspended`, `billingState=suspended`, `usageQuotaExceeded=true`; it contains 6 public blobs totaling 156,200,868 bytes and is connected to project `study-daily-tasks`. This explains the 6/6 HTTP 403 results. Existing objects were not deleted, moved or rewritten. No store was created, no billing/plan was changed, and no environment variable/token was read or exposed.
- The separately uploaded `/mnt/data/app-release.apk` is a stale attachment, not the current CI build: its embedded Capacitor config says `appName: Study Pharma` and CapacitorUpdater version `0.24.2` (while appId remains `com.study.dailytasks`). Do not distribute it as the current Pharma Plus / نبض الصيدلة candidate. Its SHA-256 is `f9bfffab57150003b70c3162a1e48cac40260ba18babd4bd17fef380124ec906`.
- No Android emulator or physical-device test was performed. Gesture feel, frame time/FPS, install-over-existing-data and live PDF opening remain unverified on hardware.
- Next safe steps: obtain the user's approval for the necessary Vercel billing/quota action (or an explicitly chosen storage migration plan), then revalidate all six existing PDFs and rerun the complete CI gate. Do not bypass the gate or alter production storage without authorization. Continue code-only QA and keep all work on this engineering branch; no merge to main/release.


## Materials integration ported onto current Pharma Plus engineering baseline — 2026-12-06

- New isolated branch: `feature/materials-drive-on-pharmaplus-2026-12-06`, created directly from the confirmed engineering QA commit `b06b1bf9e873ab9e8bf14cb5059220265be552e4` (not from the older materials branch).
- Preserved the current engineering App shell, Motion 15 workspace gestures, drawer gesture ownership, timer/lock-screen implementation, and current PDF viewer pinch-preview behavior.
- Ported only the pharmacy materials feature: authenticated Google Drive catalogue/stream API, 15-entry manifest, metadata validator, authenticated PDF.js requests, authenticated browser downloads, Android DownloadManager Authorization header, and section mapping.
- `src/App.jsx` passes the existing Firebase user into PharmacyHub; no Firebase UID or auth flow was changed.
- Current material manifest contains 15 PDFs (392124808 bytes). The two medication-course PDFs remain excluded from this teen account's library for safety.
- Google Drive API requires Firebase Bearer ID token and uses Drive read-only scope. A no-auth 401 check from the previous branch proves only rejection of unauthenticated requests; authenticated Drive listing/download remains unverified.
- Vercel Preview deployment is being generated for the new branch. Its current branch alias: `https://stady-by-orabi-0-1-git-feature-ma-2006aa-mohammaad2005123o-1222.vercel.app`.
- Android workflow now includes the new branch, manifest validation, and the exact Preview API base URL for its QA APK. No APK build result is claimed until CI completes.
- No official release, Production deployment, PR merge, Firebase/Supabase changes, Drive writes, data migration, or user-data changes were performed.
- Outstanding checks: Vercel Preview READY, API 401/OPTIONS checks on the new Preview, authenticated Drive list and file fetch, APK CI, and physical-device installation/open/download verification.
