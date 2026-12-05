# Pharma Plus | PROJECT STATUS

Updated: 2026-12-05

## Working state

- Repository: `mohammaad2005123o-svg/study-daily-tasks`
- Active work branch: `redesign/stady-pharma-premium-ui-2026-12`
- Base: `feature/supabase-firebase-backups`
- Package version observed on base: `0.24.2`
- Android package ID known from existing settings/push registration: `com.study.dailytasks` (must still be verified from APK manifest before release).

## Implemented on the redesign branch

- Added a right-to-left navigation drawer with shortcuts to Tasks/Focus, Pharmacy Library, Notifications, Updates and Settings.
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


## إعادة بناء القائمة الرئيسية والتنقل | 2026-12-05
- فرع العمل: `redesign/main-navigation-rebuild-2026-12`.
- Commit HEAD: `998b66526da6edc3e72bda6ed96e58a0c1005691`.
- أعيد بناء واجهة الرئيسية إلى مساحة ترحيبية، وصول سريع، وبطاقات مستقلة للمهام والمكتبة، مع مراعاة RTL والثيم الفاتح/الداكن.
- أضيف مؤشر حافة ظاهر على يمين الشاشة، وفتح القائمة بالسحب من الحافة اليمنى، وإغلاقها بالسحب داخل اللوحة أو بالضغط خارجها، مع إبقاء زر الفتح والإغلاق.
- أُبقيت وجهات المهام والمكتبة والإشعارات والتحديثات والإعدادات متصلة بالمكونات الحالية؛ لم تُجرَ تغييرات على مخططات البيانات أو الخدمات.
- GitHub Actions run #445 / ID `47489544437`: نجاح كامل. نجحت خطوات تثبيت الاعتماديات، فحوص Firebase/Firestore وPush API وتفضيلات التطبيق، تدقيق الاعتماديات، Web build، توليد Android، Capacitor sync، بناء APK موقّع والتحقق منه ورفع artifact.
- Artifact ID `15919677916`، الاسم `study_ByOrabi-APK`، الحجم 8,288,345 bytes، SHA-256 للأرشيف `c1fe432e99449d44d89586556e0e2b45b68f8a7fef58111fc43c7f2b4c65a8ee`. يحتوي ZIP على `app-release.apk` فقط؛ ليس سورس المشروع.
- لم يتم تعيين رقم إصدار جديد في هذا التغيير ولم يُنشر APK رسمياً. لم يتم دمج الفرع إلى `main` أو فروع الإصدار.
- التحقق اليدوي على محاكي أو هاتف حقيقي ما زال مطلوباً، خصوصاً فتح القائمة وإغلاقها بالسحب في RTL، تفاعلها مع التمرير العمودي، أحجام الشاشات، وقابلية الوصول.


## إصلاح استقرار إعادة التصميم | 2026-12-05
- فرع الإصلاح: `fix/redesign-stability-task-workspace-2026-12`، مبني على فرع إعادة بناء القائمة الرئيسية دون تعديل `main` أو فروع الإصدار.
- أضيفت طبقة CSS وقائية لتعطيل scroll-linked animations على البطاقات والقوائم، وإلغاء التحويلات العامة للأزرار والأيقونات، وإيقاف حركات دخول الصفحات على الهاتف، وتقليل blur/backdrop filters في التنقل.
- أضيف الفرع إلى فروع تشغيل Android CI.
- هذا إصلاح أولي للاستقرار فقط؛ لم يكتمل بعد إعادة بناء مساحة المهام والتركيز وفق مطلب الشاشة الواحدة، ولم يُنشأ APK لهذا الفرع بعد.
- لا تغيير في بيانات المهام أو Firestore أو Firebase أو Supabase أو Package ID أو مفاتيح التوقيع أو أرقام الإصدار.
- لم يُنفذ اختبار على هاتف أو محاكي، ولم يحدث نشر OTA أو GitHub Release أو دمج.


## إعادة بناء مساحة المهام والتركيز | 2026-12-05
- أضيفت بنية CSS/JSX مستقلة لشاشة المهام والتركيز: `sdt-task-shell`, `sdt-task-workspace`, `sdt-task-stats`, `sdt-task-list-pane`, `sdt-task-list-scroll`, `sdt-focus-pane`.
- أصبح المقصود تثبيت الشاشة داخل ارتفاع نافذة Android مع تمرير داخلي لقائمة المهام/محتوى التركيز بدلاً من تمرير الصفحة بأكملها.
- ضغط شريط التاريخ والإحصائيات على الشاشات الصغيرة، وحُفظت حالة إظهار لوحة المهام أو التركيز صراحةً.
- تم تصحيح عنوان شاشة المهام إلى STADY PHARMA.
- الإصلاحات لا تغير نموذج البيانات أو Firebase/Firestore أو Supabase أو UID أو Package ID أو إعدادات التوقيع.
- التحقق النهائي ينتظر GitHub Actions run #449؛ لا يوجد اختبار فعلي على جهاز أو محاكي بعد.


## فحص القائمة الرئيسية وتثبيت الخط | 2026-12-05
- فرع التطوير: `fix/main-menu-clean-layout-font-90-2026-12`، مبني من فرع إصلاح مساحة المهام والتركيز.
- أظهر الفحص أن زر القائمة واللوحة الجانبية يستخدمان `inset-inline-end` داخل واجهة RTL، بينما منطق السحب يحدد الحافة اليمنى الفعلية؛ تم تثبيت كليهما على `right: 0; left: auto` لتوحيد موضع الزر واللوحة مع إيماءة الفتح والإغلاق.
- إزالة قسم «الوصول السريع» المكرر، وإزالة روابط التكرار من رأس الصفحة، وتقليص الرئيسية إلى بطاقتي المهام والتركيز والمكتبة الصيدلانية.
- تبسيط القائمة الجانبية إلى روابط وظيفية مباشرة، وإزالة الشروح والرموز الزخرفية والأسهم المتكررة، مع إبقاء الإشعارات والتحديثات والإعدادات.
- جعل الصفحة الرئيسية ضمن ارتفاع نافذة العرض `100dvh` ومنع تمرير الصفحة الخلفية، مع إبقاء تمرير القائمة الجانبية نفسها عند الحاجة.
- تثبيت حجم الخط عند 90% في CSS ومصدر التفضيلات، وإزالة شريط تغيير حجم الخط من الإعدادات، وتحديث اختبارات التفضيلات.
- أضيفت اختبارات انحدار للتحقق من عدم عودة الوصول السريع، وثبات الخط، وتموضع القائمة فعلياً على الحافة اليمنى.
- لا تغييرات على Firebase/Firestore أو Supabase أو UID أو بيانات المستخدم أو المهام والمواد أو Package ID أو مفاتيح التوقيع.
- GitHub Actions run #452 / ID `47492241365` قيد التنفيذ وقت كتابة هذا التوثيق؛ لا يُعد APK متاحاً حتى اكتمال البناء والتحقق ورفع artifact.
- لم يتم اختبار التثبيت على هاتف فعلي أو محاكي، ولم يحدث نشر رسمي أو OTA أو دمج إلى main/release.
