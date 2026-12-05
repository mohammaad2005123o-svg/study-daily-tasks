# سجل الإصدارات الموحد — Study Pharma

## السياسة
- النسخة المرجعية المعتمدة هي Study Pharma 1.3.14، مصدرها commit `e8b46a07b1db097796d8a31afc88ba3df15da4eb`.
- الترقيم الموحد يبدأ من `0.01` ويزيد `0.01` لكل إصدار تاريخي معتمد.
- صيغة `package.json` تتبع SemVer؛ راجع قسم إعداد البناء الحالي أدناه لمعرفة قيمة الفرع الحالية، ولا تخلط إصدار Web/OTA مع إصدار Android الأصلي.
- لا يعاد كتابة وسوم Git القديمة ولا تستبدل ملفات APK التاريخية؛ هذا السجل يربط الاسم التاريخي بالرقم الجديد مع حفظ المراجع الأصلية.
- فروع QA والمحاولات التجريبية والفروع المكررة ليست إصدارات تاريخية مستقلة.
- الإصدار التجريبي 1.3.15 مستبعد من خط الإصدارات المعتمد ويبقى منفصلاً دون دمج.
- لا يعاد ضبط Android versionCode إلى رقم أصغر عند إعادة تسمية versionName.

## جدول التحويل

| الترتيب الجديد | الإصدار التاريخي | مرجع الأصل |
|---:|---|---|
| 0.01 | 1.2.0 | tag `v1.2.0` |
| 0.02 | 1.2.1 | tag `v1.2.1` |
| 0.03 | 1.2.2 | tag `v1.2.2` |
| 0.04 | 1.2.3 | tag `v1.2.3` |
| 0.05 | 1.2.4 | tag `v1.2.4` |
| 0.06 | 1.2.5 | tag `v1.2.5` |
| 0.07 | 1.2.6 | tag `v1.2.6` |
| 0.08 | 1.2.8 | tag `v1.2.8` |
| 0.09 | 1.2.9 | tag `v1.2.9` |
| 0.10 | 1.3.0 | tag `v1.3.0` |
| 0.11 | 1.3.1 | tag `v1.3.1` |
| 0.12 | 1.3.2 | tag `v1.3.2` |
| 0.13 | 1.3.3 | tag `v1.3.3` |
| 0.14 | 1.3.4 | tag `v1.3.4` |
| 0.15 | 1.3.5 | tag `v1.3.5` |
| 0.16 | 1.3.6 | tag `v1.3.6` |
| 0.17 | 1.3.7 | tag `v1.3.7` |
| 0.18 | 1.3.8 | tag `v1.3.8` |
| **0.19** | **1.3.9** | tag `v1.3.9` |
| **0.20** | **1.3.10** | tag `v1.3.10` |
| **0.21** | **1.3.11** | tag `v1.3.11` |
| **0.22** | **1.3.12** | tag `v1.3.12` |
| **0.23** | **1.3.13** | commit `74e6025875b735a0bbadb29bef7c9d3010b73cac` |
| **0.24** | **1.3.14** | commit `e8b46a07b1db097796d8a31afc88ba3df15da4eb` |

## آخر ستة إصدارات معتمدة
- `0.19` ← `1.3.9`
- `0.20` ← `1.3.10`
- `0.21` ← `1.3.11`
- `0.22` ← `1.3.12`
- `0.23` ← `1.3.13`
- `0.24` ← `1.3.14` (النسخة المرجعية الحالية)

## ملاحظات سلامة التاريخ
- يحتوي المستودع على 22 إصداراً منشوراً من `1.2.0` إلى `1.3.12` (لا يوجد إصدار منشور `1.2.7))، وأضيف إصدارا المصدر `1.3.13` و`1.3.14` ليصبح المجموع 24.
- وسوم Git من `v1.2.4` حتى `v1.3.12` تشير حالياً إلى commit واحد `ffdbc018c7d9c3f3cb657d9a8fdedaf8686bbffc`، رغم اختلاف ملفات APK المنشورة وتواريخها. لذلك تظل ملفات APK المنشورة مرجعاً ثنائياً مستقلاً، ولا يُدّعى أن هذه الوسوم snapshots مصدر مستقلة.
- لم تُعد بناء ملفات APK القديمة ولم تُغيّر محتوياتها.
- مصدر 1.3.13 commit مستقل في فرع hardening، ومصدر 1.3.14 هو commit المرجع أعلاه.
- لم تُحذف فروع أو وسوم أو إصدارات، ولم يحدث دمج إلى main أو نشر إنتاجي بهذه العملية.

## إعداد البناء الحالي
- package.json version في فرع التطوير الحالي: `0.24.2`.
- Capacitor OTA version في الفرع الحالي: `0.24.2`.
- سير عمل Android يحسب `versionName 0.24.2` و`versionCode 1003242` وفق معادلته الحالية. هذه قيمة بناء متوقعة لم تُثبت بعد في APK ناتج؛ لا تعاملها كإصدار مثبت قبل نجاح CI وفحص APK. المرجع التاريخي المثبت للإصدار `1.3.14` هو `versionCode 1003014`.
- Android applicationId: `com.study.dailytasks`.
- مصدر النسخة المرجعية: `e8b46a07b1db097796d8a31afc88ba3df15da4eb`.
- بناء APK الأصلي الناجح: GitHub Actions run `47339076373`.


## 2026-12-05 | إعادة تصميم قيد التطوير (ليست إصداراً منشوراً)
- فرع العمل: `redesign/stady-pharma-premium-ui-2026-12`، مبني على `feature/supabase-firebase-backups`.
- لم يتم إصدار APK جديد أو نشر إصدار إنتاجي أو دمج التغييرات إلى `main`.
- تغييرات الواجهة: قائمة جانبية، فصل المهام والتركيز إلى شاشتين مع سحب أفقي، تحسين الحركة، اعتماد الاسم الداخلي Pharma Plus، وإضافة نغمات WebAudio أطول.
- رُبط إصدار Web بقراءة `package.json` عبر Vite، وقراءة إصدار Android المثبت عبر Capacitor App.
- **تعارض يحتاج حسم قبل الإصدار:** يسجل هذا الملف `package.json = 0.24.0` بينما قيمة `package.json` في فرع التطوير الأساسي `feature/supabase-firebase-backups` هي `0.24.2`. لم أغيّر تاريخ الإصدارات أو أرقام Android لتجنب اختلاق إصدار؛ يجب حسم مصدر الإصدار والـversionCode بعد فحص ملفات Android الفعلية.
- آخر build preview متاح كان لالتزام أسبق من تغييرات الصوت والإصدار، لذلك لا يُعد إثباتاً لبناء أحدث commit.


## إعادة تسمية التطبيق | 2026-12-05
- الاسم الداخلي الظاهر في واجهات التطبيق وشاشات البداية والإعدادات: Pharma Plus.
- اسم التطبيق المثبت/المشغّل على Android: نبض الصيدلة، مضبوط في `capacitor.config.ts` عبر `appName` ليتم توليده في موارد Android عند تنفيذ `npx cap sync android`.
- اسم PWA المثبت: نبض الصيدلة عبر `public/manifest.webmanifest`.
- عنوان صفحة الويب: Pharma Plus.
- لم يتم تغيير `appId` أو Package ID أو Firebase أو Supabase أو أرقام الإصدارات.
- لم يتم بناء APK جديد بعد؛ يلزم تنفيذ Capacitor sync ثم Android build للتحقق من الاسم في Android launcher فعلياً.


## 2026-12-05 | حماية مسار بناء Android من نشر OTA غير المقصود
- اكتُشف أن `npm run build` يشغّل تلقائياً `postbuild` الذي ينفذ `scripts/publish-ota.mjs`.
- عُدّل أمر `android:sync` ليستخدم `vite build && cap sync android` مباشرة، فلا يستدعي دورة حياة `npm run build` ولا ينشر OTA أثناء تجهيز Android.
- تعديل وقائي على سكربت البناء فقط، وليس إصداراً للمستخدمين.
- لم يتم تشغيل البناء أو نشر OTA، ولم يتم إنشاء APK جديد.
- يظل إصدار Web/OTA الحالي في الفرع `0.24.2`، مع وجود سجل تاريخي قديم يشير إلى `0.24.0`. لا يتم تغيير أرقام Android قبل فحص إعداد Gradle الفعلي والـAPK المرجعي.


## توضيح فصل إصدار APK عن إصدار Web/OTA | 2026-12-05
- إصدار APK الأصلي يُقرأ من Android عبر Capacitor App `App.getInfo().version`، ويُقارن فقط بوسم إصدار APK في GitHub Releases.
- إصدار Web يأتي من `package.json` عبر Vite، وإصدار OTA يأتي من CapacitorUpdater. لا تجوز مقارنة أي منهما بإصدار APK.
- سجل GitHub Actions رقم `47339076373` للمرجع `e8b46a07b1db097796d8a31afc88ba3df15da4eb` يثبت أن بناء Android المرجعي استخدم `versionName 1.3.14` و`versionCode 1003014`، مع تحقق التوقيع ومعرّف الحزمة. هذه بيانات بناء تاريخية ولا تحدد رقم الإصدار التالي.
- بقيت أرقام Web/OTA الحالية `0.24.2` دون تغيير. لم يُعتمد رقم APK جديد أو versionCode جديد.


## استعادة سير بناء Android | 2026-12-05
- تم العثور على `.github/workflows/android-apk.yml` وملفات الدعم الأصلية ضمن `native/android/`; ينشئ CI مشروع Gradle بواسطة `npx cap add android`.
- أضيف فرع التطوير `redesign/stady-pharma-premium-ui-2026-12` إلى فروع تشغيل البناء في commit `d30e1609cb8ccacc58ab618797cfb8709fc6d92d`.
- بدأ GitHub Actions run رقم `47480051968` (run #362). لا يُسجل هذا كإصدار ناجح حتى يكتمل بناء APK والتحقق من التوقيع والبيانات ورفع artifact.
- يظل النشر المباشر إلى GitHub Releases مقصوراً على `main` و`stady_by_orabi_0.1`; فرع إعادة التصميم لا ينشر إصداراً رسمياً.
- لم يتم تغيير مفتاح التوقيع أو أسرار GitHub أو Package ID أو Firebase أو Supabase، ولم يتم إرسال إشعارات أو نشر OTA.


## 2026-12-05 | Android APK 0.24.2 (بناء فرع تطوير، غير منشور رسمياً)
- الفرع: `redesign/stady-pharma-premium-ui-2026-12`.
- Commit SHA: `d30e1609cb8ccacc58ab618797cfb8709fc6d92d`.
- GitHub Actions workflow run #362 / ID `47480051968`: نجاح كامل لخطوات البناء والتحقق ورفع artifact.
- Native Android: versionName `0.24.2`، versionCode `1003242`، Package ID `com.study.dailytasks`، اسم التطبيق المثبت `نبض الصيدلة`، min SDK 26، target SDK 35، compile SDK 35.
- Artifact `study_ByOrabi-APK`، ID `15915389524`، الحجم 8,286,835 bytes، انتهاء الاحتفاظ 2027-01-04. SHA-256 للأرشيف `cdbcf42d8214f15fe024e8e8eef5161677d6b4366b9dbbfded1137231491f3bd`.
- ملف APK داخل الأرشيف: `app-release.apk`، الحجم 8,926,001 bytes، SHA-256 `ed678c1c3795a003022014079f5d312411d5fe8f28c8956c1338ef3dec0f1456`، واختبار سلامة ZIP نجح.
- التوقيع: APK Signature Scheme v2 صالح؛ بصمة شهادة SHA-256 `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5` مطابقة للبصمة المثبتة في workflow.
- فحوص CI نجحت: Firestore UID ownership/rules wiring، Push API syntax، preferences/migration tests، dependency audit، مكتبات المحتوى، Web build، Android generation، Firebase Android wiring، Capacitor sync، APK signing/manifest/SDK/archive verification.
- لم يتم اختبار التثبيت أو التشغيل على جهاز حقيقي أو محاكي. لم يتم التحقق عملياً من الأذونات بعد التثبيت أو الخدمات الحية.
- النشر المباشر تم تخطيه على فرع التطوير؛ لا OTA ولا FCM ولا GitHub Release ولا merge إلى main/release.


## 2026-12-05 | Pharma Plus product rebuild v2 (غير إصدار)
- فرع التطوير: `redesign/pharma-plus-product-rebuild-2026-12`.
- بدأ مسار إعادة بناء تجربة المهام والتركيز والتنقل بناءً على مواصفات `docs/PRODUCT_REBUILD_SPEC_AR.md`.
- هذه تغييرات تطوير غير منشورة وليست Version Name أو Build Number جديداً.
- لا APK جديد ولا OTA ولا نشر رسمي ولا دمج.
- لا تعتمد النسخة الحالية للتثبيت قبل نجاح الاختبارات والبناء واختبار الهاتف.


## 2026-12-05 | Product rebuild continuation (تطوير غير منشور)
- أضيفت عروض المهام: Inbox / Upcoming / Overdue / Today / All، مع اختبارات لوظائف التصفية والعدادات.
- أعيد تنظيم محرر المهمة وصفحة التركيز وملخصاتها دون تغيير نموذج التخزين الحالي.
- إصلاح قياس وقت جلسات التركيز عبر pause/resume وتسجيل اليوم الحالي.
- اختبارات الوحدة المعزولة: 9/9 ناجحة؛ CI run #382 فشل بسبب assertion خاطئ ثم تم تعديل الاختبار، والنتيجة الجديدة من CI لم تتوفر بعد.
- لا إصدار Android جديد، لا APK، لا OTA، ولا نشر رسمي.


## 2026-12-05 | Task and focus architecture expansion (تطوير غير منشور)
- استخراج محرر المهمة إلى `TaskEditor.jsx` وصفحة التركيز إلى `FocusWorkspace.jsx` ولوحة Kanban إلى `TaskBoard.jsx`.
- إضافة عرض لوحة يعتمد على حالتي الإكمال الموجودتين فعلياً، دون تغيير schema أو حذف أي بيانات.
- اختبارات وحدة محلية معزولة: 10/10 ناجحة.
- GitHub Actions run #395: قيد التنفيذ عند آخر تحديث، لا APK مؤكد.


## 2026-12-05 | JSX correction after FocusWorkspace extraction
- فشل Vite في run #395 بسبب وسوم JSX قديمة بعد نقل FocusWorkspace.
- أصلح commit `903d5e889c6e24bdc3d35c54aefa5dc15874ceb5` بنية الإغلاق.
- run #396 قيد التنفيذ، ولم يصدر APK.


## 2026-12-05 | Latest Android CI checkpoint
- Run #396: جميع فحوص الكود والاختبارات وVite build وتهيئة Android نجحت.
- بناء APK الموقّع قيد التنفيذ، ولم تكتمل بعد مرحلة التحقق من التوقيع والـmanifest أو رفع artifact.
- لا إصدار APK قابل للتسليم حتى الآن.


## 2026-12-05 | Verified Android APK artifact
- Android build run #396 نجح بالكامل، بما في ذلك بناء APK الموقّع والتحقق منه ورفع artifact.
- Version Name `0.24.2`, Version Code `1003242`, Package ID `com.study.dailytasks`, targetSdk 35, minSdk 26.
- APK SHA-256: `03badc1d080cf4e6e6173ad3c993b0e43e33ab4c01c314406081bede0a600355`.
- Artifact ID `15917375212`، مدة الاحتفاظ حتى 2027-01-04. لم ينشر GitHub Release ولم يتم OTA.
- لا يوجد اختبار تثبيت على جهاز حقيقي أو محاكي حتى الآن.


## 2026-12-05 | Android 0.24.3: فصل المهام والتركيز ومؤقت شاشة القفل
- Version Name: `0.24.3`; Version Code: `1003243`; Package ID: `com.study.dailytasks`; minSdk 26; targetSdk 35.
- Commit المصدر: `ae90404386d79602b1c6a967c2cec44f10d1d24a`; الفرع: `redesign/pharma-plus-product-rebuild-2026-12`.
- GitHub Actions run #413 / ID `47484181873` اكتمل بنجاح.
- APK SHA-256: `863668e0ff0bc0fdb778d2c3a93da92ffd333c1ae6114d358c16b340e8267a8a`.
- Artifact ZIP ID: `15917621601`; SHA-256: `cbbf2378c7f6c0b14668e2a34df8769b2b45632ee04925ff59cda3f6a7a651e3`; الحجم: 8,297,113 bytes; الاحتفاظ حتى 2027-01-04.
- تحقق CI من توقيع v2 وبصمة شهادة الإنتاج `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`، Package ID، DEX، min/target SDK، سلامة APK.
- تم تنزيل artifact واستخراج APK محلياً والتحقق من ZIP الداخلي؛ كما تأكد وجود `TimerForegroundService` و`TimerLockScreenPlugin` داخل DEX.
- بناء الويب، توليد Android، Capacitor Sync، بناء APK والتحقق والرفع: ناجحة.
- لم يتم التثبيت أو الاختبار على هاتف/محاكي، لذلك عرض شاشة القفل والصوت الحقيقيان لم يتم إثباتهما ميدانياً.
- لا GitHub Release عام، ولا OTA، ولا دمج إلى main/release، ولا نشر رسمي.


## 2026-12-05 | تحقق بناء تطويري بعد إصلاح CSS (ليس إصداراً جديداً)
- run #428 / ID `47486036658` على commit `7c5e735739043e8f803d2360dde0c70d46aa0e95` اكتمل بنجاح بعد إصلاح قوس CSS المفقود الذي تسبب في فشل run #425.
- Artifact ID `15918423343`; ZIP SHA-256 `2b2c2ed800a902c5c4cec261c85357b07829a7aa4adb6bb582da4948bcafe12f`; APK SHA-256 `49adf331baa5f2215311263ede859bb07ec3cceb0d7cacc51f904a46544acae2`.
- تحقق CI من Package ID `com.study.dailytasks`، Version Name `0.24.3`، Version Code `1003243`، minSdk `26`، targetSdk `35`، APK v2 signature وبصمة شهادة الإنتاج وZIP/DEX/manifest.
- **ليس إصداراً قابلاً للاعتماد كتحديث جديد:** Version Name وVersion Code مكرران من APK سابق (run #413). يلزم تخصيص Version Code جديد غير مستخدم وتحديث مصدر الإصدار قبل بناء النسخة التالية.
- لا GitHub Release ولا OTA ولا دمج. لم يتم اختبار التثبيت أو التشغيل على هاتف أو محاكي.


## 2026-12-05 | تصحيح تعارض Android versionCode
- تم اعتماد Web Version `0.24.4` بعد اكتشاف أن محاولة `0.24.3` ولّدت Android versionCode `1003243` المستخدم مسبقاً في بناء سابق.
- وفق معادلة سير العمل الحالية، ينتج عن `0.24.4` رقم Android versionCode `1003244`، وهو أعلى من `1003243` بمقدار واحد.
- تم توحيد `package.json` ونسخة CapacitorUpdater على `0.24.4`.
- البناء على فرع التطوير فقط؛ لم يتم نشر OTA أو GitHub Release أو الدمج إلى فروع الإنتاج.
- لا يُعد `0.24.4 / 1003244` إصدار APK مثبتاً حتى ينجح GitHub Actions وتُفحص بيانات APK والتوقيع.

## 2026-12-05 | Android APK 0.24.4 (فرع تطوير، غير منشور رسمياً)
- الفرع: `redesign/pharma-plus-product-rebuild-2026-12`.
- Commit SHA المبني: `5a43fe2482f967d4f7095ede3f6fd6c2d8f25c77`.
- GitHub Actions run #? / ID `47486558374`: نجاح كامل؛ job `build-apk` ID `145569529313`.
- Web Version: `0.24.4`، Capacitor OTA config: `0.24.4`، Native Android Version Name: `0.24.4`، Version Code: `1003244`.
- Package ID: `com.study.dailytasks`، اسم launcher: `نبض الصيدلة`، minSdk 26، targetSdk 35.
- APK SHA-256: `cf10e4e61baf21faf2597af90acb3cec2f0537e4cbc403cf3d8196659e1923b5`، الحجم 8,941,533 bytes.
- APK signature v2، شهادة التوقيع المثبتة: `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`؛ نجح فحص التوقيع والـpackage والـSDK والـDEX وملف APK.
- Artifact ZIP ID `15918484004`، SHA-256 `39ca2e523d9531bf3ef64d5cd2b1c33f696adc3da219ff3e784352c132405772`، صالح حتى 2027-01-04.
- تم تخطي النشر المباشر لأن البناء على فرع تطوير. لا GitHub Release ولا OTA ولا إشعارات FCM ولا دمج إلى فروع الإنتاج.
- لم يتم اختبار التثبيت والتشغيل على هاتف فعلي أو محاكي.


## 0.24.5 — إعادة تصميم المهام والتركيز (معاينة تطويرية)
- التاريخ: 2026-12-05
- Version Name: 0.24.5
- Version Code المتوقع وفق معادلة البناء: 1003245 (يجب تأكيده من سجل CI)
- الفرع: `redesign/pharma-plus-product-rebuild-2026-12`
- Commit الذي أطلق إعداد الإصدار: `d12364bc93536118c76e8269cd48abf64a2d7caa`
- التغييرات: واجهتا مهام وتركيز مستقلتان بصفحة ثابتة الارتفاع، عرض المهام على صفحات داخلية، مؤقت دائري، وأدوات صوت/إشعارات منفصلة.
- الحالة: نجح بناء APK في GitHub Actions run `47488283323` (run #444)، وArtifact ID `15919278480`؛ لم يتم بعد تثبيته أو اختباره على جهاز.
- تنبيه توافق: تم بناء نسخة 0.24.4 سابقاً على كود إعادة التصميم، لكنها تحمل Version Code 1003244 نفسه المستخدم في النسخة السابقة؛ لذلك لا تُسلّم كتحديث فوقها. رُفع الإصدار إلى 0.24.5 لتجنّب تعارض Android.


## 0.24.6 — إعادة هندسة الواجهة والتفاعلات (معاينة تطويرية قيد التحقق)
- التاريخ: 2026-12-05
- الفرع: `redesign/holistic-ui-motion-audio-2026-12`
- الأساس: `ddb950fb6782d8e5afda83f9a22e017e2dfa6864` من `redesign/pharma-plus-product-rebuild-2026-12`.
- Web Version / package.json: `0.24.6`.
- Capacitor OTA config: `0.24.6`.
- Android versionCode المستهدف وفق معادلة سير العمل: `1003246`؛ غير مثبت بعد في APK.
- التغييرات المنفذة حتى الآن: تنظيم الشريط العلوي، نقل الإشعارات والتحديثات والإعدادات للقائمة الجانبية، زر رئيسي لتنظيم الوقت، زر Glassmorphism، تمويه وخلفية زجاجية خضراء/ذهبية للقائمة، وحركة متتابعة لعناصرها.
- لا توجد تغييرات على Firebase أو Supabase أو مخططات البيانات أو Package ID.
- حالة البناء: نجح GitHub Actions run `47497517778` (run #445)، job `145603857254`. Artifact ID `15923445909`، حجم APK `8,302,967` bytes، SHA-256 للـAPK `da6ec1c1b78bf8ece9971d44e98c7a6a129f009886eb500f1d5b80d46e4963ed`. تم التحقق من Android Version Name `0.24.6` وVersion Code `1003246` وPackage ID `com.study.dailytasks` وminSdk 26 وtargetSdk 35 وتوقيع APK v2 وشهادة التوقيع الأصلية. لا GitHub Release ولا OTA؛ تم تخطي النشر لأن البناء من فرع تطوير.
- هذه معاينة تطويرية وليست إصداراً منشوراً؛ لا GitHub Release ولا OTA ولا دمج إلى main/release.

- لم يتم تثبيت APK 0.24.6 على هاتف فعلي أو محاكي؛ نجاح CI يثبت البناء وفحوص الأرشيف/التوقيع/الهوية فقط.


## 0.24.7 — إصلاح حالة قراءة الإشعارات (معاينة تطويرية قيد التحقق)
- الفرع: `redesign/holistic-ui-motion-audio-2026-12`.
- Web Version / package.json: `0.24.7`.
- Capacitor OTA config: `0.24.7`.
- Android versionCode المستهدف: `1003247`؛ بانتظار تحقق CI من APK.
- إصلاح حذف سجل القراءة عند فتح مركز الإشعارات، وربط المؤشر الأحمر بعدد غير المقروء الفعلي، وإضافة خيار تحديد الكل كمقروء.
- أضيفت اختبارات `tests/notification-state.test.js` وأصبح workflow يشغّل `npm test` بالإضافة إلى اختبار التفضيلات.
- الحالة: CI قيد الانتظار/التنفيذ. لا يوجد APK 0.24.7 متحقق منه بعد. لا GitHub Release ولا OTA ولا دمج إلى فروع الإنتاج.


## 0.24.8 — ساعة التركيز الميكانيكية (معاينة تطويرية)
- إضافة تفضيلات ساعة Tick-Tock: تشغيل مستقل، نمط ميكانيكي أو رقمي، ومستوى صوت 0–100%.
- توليد صوت Tick/Tock من Web Audio API دون ملفات صوتية خارجية، وربطه بالمؤقت الحقيقي.
- الساعة تعمل أثناء نشاط التطبيق في الواجهة الأمامية فقط؛ لا يُدّعى تشغيلها في الخلفية أو بعد إغلاق التطبيق.
- إضافة تحكم ومعاينة في الإعدادات وعرض الحالة في مساحة التركيز.
- تحديث اختبارات تفضيلات التطبيق لتغطية القيم الافتراضية والحفظ والحدود.
- Web Version وOTA config: `0.24.8`. Android versionCode المستهدف: `1003248`، بانتظار إثبات CI.
- لم يتم نشر OTA أو GitHub Release أو الدمج إلى فروع الإنتاج.


## نتيجة التحقق من Android 0.24.8 | 2026-12-05
- GitHub Actions run ID: `47498430825`، run #475، الفرع `redesign/holistic-ui-motion-audio-2026-12`، commit المصدر `3a131d49237bac27a0018314bbe9f847a7798c33`.
- النتيجة: Success؛ اكتملت اختبارات الوحدة، وفحوص UID/Firestore wiring وPush API، وتدقيق الاعتماديات، وبناء Vite، ومزامنة Capacitor، وبناء APK الموقّع والتحقق من التوافق والتوقيع ورفع Artifact.
- Artifact: `study_ByOrabi-APK`، ID `15923986132`، الحجم 8,304,259 bytes، SHA-256 لأرشيف Artifact: `d1988bb533b34a311f5a73e422c27c1ffe3ada2dbdaa03a2de8d73198c661d61`، صالح حتى 2027-01-04.
- الإصدار الذي استهدفه Workflow: Android versionName `0.24.8` وversionCode `1003248` وفق معادلة Workflow؛ Package ID المعروف `com.study.dailytasks`. لا ندوّن هذه القيم كتحقق مستقل من manifest إلا بقدر ما تؤكده خطوة APK verification في CI؛ لم يتم استخراج APK محلياً في هذه الجلسة.
- خطوة نشر GitHub Release تم تخطيها على فرع التطوير. لا OTA ولا نشر إنتاجي ولا دمج إلى main/release.
- لم يتم تثبيت APK على هاتف أو محاكي، ولم يتم اختبار الخدمات الحية أو الأذونات ميدانياً.
- رابط CI: https://github.com/mohammaad2005123o-svg/study-daily-tasks/actions/runs/47498430825

## 0.24.8 — توحيد ألوان مساحة العمل (تطوير بعد بناء APK)
- Commit: `3491e8fb534df152163ff492dd0fe5def6097518`.
- تم توحيد ألوان مساحة العمل V2 إلى بنفسجي رئيسي، بنفسجي فاتح، أخضر، وذهبي، مع الحفاظ على ألوان الخلفيات والثيم الداكن والتباين الوظيفي.
- هذا التغيير أحدث من APK في run `47498430825`، لذلك لا يحتويه ذلك الـAPK. يلزم CI جديد قبل اعتماد APK يضم هذا التغيير.


## تحقق APK بعد توحيد لوحة الألوان — 0.24.8 | 2026-12-05
- GitHub Actions run: `47498801340` (run #476)، النتيجة `success`، على commit المصدر `3491e8fb534df152163ff492dd0fe5def6097518`.
- اكتملت بنجاح جميع خطوات CI: تثبيت الاعتماديات، فحوص Firestore/UID وPush API، اختبارات التفضيلات ومجموعة الاختبارات الكاملة، تدقيق الثغرات، بناء الويب، توليد Android، إعداد Firebase، مزامنة Capacitor، بناء APK الموقّع، والتحقق من توافق APK وتوقيعه.
- Version Name: `0.24.8`. Version Code وفق معادلة Workflow: `1003248` (0.24.x → 1003000 + 24×10 + 8). Package ID: `com.study.dailytasks`.
- Artifact: `study_ByOrabi-APK`، ID `15923607941`، الحجم `8,304,241` bytes، SHA-256 لأرشيف Artifact ZIP: `57b38e80c8c61b09ca76edeaad5138a36befb986eb08f608b86e8f91fa88e60d`، صالح حتى 2027-01-04.
- خطوة `Publish direct APK download` تم تخطيها من Workflow؛ لم يتم إنشاء GitHub Release أو نشر OTA. لا دمج إلى فروع الإنتاج.
- لم يتم تثبيت APK أو تشغيله على هاتف فعلي أو محاكي؛ فحوص CI ليست بديلاً عن اختبار الجهاز.
- رابط CI: https://github.com/mohammaad2005123o-svg/study-daily-tasks/actions/runs/47498801340

- بعد تنزيل Artifact ZIP واستخراج APK في بيئة الفحص: اسم الملف `app-release.apk`، حجم APK `8,944,661` bytes، SHA-256 لملف APK نفسه: `938bf5362c4594282a40fd57f226f7e6cd1a081fc7170661a54646f80c67d9e1`. احتوى الأرشيف على `AndroidManifest.xml` وملفات DEX؛ فحص التوقيع والتوافق النهائي موثق بنتيجة CI الناجحة.


## 0.24.8 — UI interaction and audio hardening follow-up | 2026-12-05
- Work branch: `redesign/holistic-ui-motion-audio-2026-12`.
- Corrected the OTA version-check safety baseline: when Capacitor cannot read the built-in native version, the updater now reports verification unavailable and does not invent a fallback version or advertise an update.
- Added a dedicated foreground clock-audio engine using a reused Web Audio context and short mechanical tick/tock transients; the timer now alternates tick then tock at one-second intervals without routing every clock beat through the global UI sound-stop path.
- Expanded navigation drawer touch targets and aligned drawer icons/labels to avoid clipping and overlap. Added a larger invisible hit zone around the glass menu control.
- Moved the drawer to a shared app-level layer so it can be opened from the home screen and the tasks/focus workspace; replaced the workspace settings shortcut with drawer access. Notification and settings/update destinations remain in the drawer. Update indicator is driven only by verified OTA/APK availability; notification indicator uses the unread count.
- Reserved the rightmost 36px RTL edge for drawer gestures so the home pull-to-refresh and workspace swipe handlers do not compete with the drawer edge gesture.
- Commits: `20232d33fbb4bc21dffa58065eb4065270d2083f`, `7fe4f4d04d43ef02d53ca95361ca4692896e453a`, `071382c1ff8adb0e22a74362743b8e7b8de6004c`, `e4cbea77bcc5950f6cf43465db062ec21c13aef1`, `82037882241a6361731f742eda62edc47acbeee6`, `05249a3702979091ffab007df28bf2d36bb0ff07`, `d85cd37c47dc6a7939b70c60890007ba8197edf1`, `f2c70f6adfe53f53a1346b873ae0ea1b9964ffc3`, `261843712f2a153b7236c60bbaf334b38672f28d`, `e863c97750770585a493fff0503e8e972b57c979`.
- CI run #486 / `47516444524` is queued/running on the latest commit. Build and APK signature are not yet confirmed.
- No production deployment, OTA publication, GitHub Release, or merge to `main`/release was performed. No Firebase/Supabase data or project configuration was changed.
- No real-device or emulator interaction/audio test has been performed; touch, drawer latency, visual sharpness, and sound must still be checked on a physical Android device.


### متابعة تخطيط الشاشة الرئيسية | 2026-12-05
- أضيف تخطيط home بارتفاع viewport ديناميكي واحد مع مراعاة safe areas وتقليل أبعاد البطاقات والمسافات على الشاشات القصيرة، مع منع تجاوز الصفحة عمودياً قدر الإمكان.
- commit: `7297635cf10f3211befd6db69727dbcca88d99e2`.
- CI run #487 / `47516536844` queued/pending للتحقق من آخر التعديلات؛ لا يوجد APK نهائي مؤكد بعد.


## 2026-12-05 | 0.24.9 — إصلاحات التفاعل واللمس والصوت (قيد التحقق)
- فرع التطوير: `redesign/holistic-ui-motion-audio-2026-12`.
- Android versionName المستهدف: `0.24.9`؛ versionCode المتوقع وفق معادلة Workflow: `1003249`. لا يُعد هذا إصداراً مثبتاً حتى فحص APK النهائي.
- Package ID محفوظ: `com.study.dailytasks`.
- توحيد الوصول إلى القائمة الجانبية من الشاشة الرئيسية ومساحة المهام/التركيز والمكتبة الصيدلانية، ونقل زر إعدادات المكتبة إلى القائمة المشتركة.
- إضافة زر رجوع واضح في ترويسة مساحة المهام، وإزالة تعارض حركة transform للوحة القائمة مع السحب المباشر.
- تحسين مناطق اللمس والمحاذاة، وتثبيت سلوك التمرير الرأسي مع الإيماءة الأفقية لمساحة العمل.
- فتح WebAudio من ضغطة بدء المؤقت قبل انتظار أذونات Android لتقليل احتمال حظر صوت الساعة، وتصحيح تناوب Tick/Tock.
- تصميم مؤشر تحديث بحلقة سهمين دوارة وشعار الصيدلة في الوسط مع الحفاظ على فحص حقيقي ومدة العرض الدنيا 4 ثوانٍ.
- تم تحديث `package.json` و`capacitor.config.ts` إلى 0.24.9.
- محاولة البناء السابقة run `47516800657` فشلت في Gradle بسبب استجابات Maven Central من نوع HTTP 429 (Too Many Requests)، بعد نجاح الاختبارات وبناء Web ومزامنة Capacitor. لا يوجد APK ناتج عن هذه المحاولة.
- محاولة البناء الأحدث run `47517051364` (#498) بدأت على source commit `518bcf61d7562142b47c8e634e62c920d09091dd`؛ نتيجتها النهائية لم تُثبت بعد.
- لا نشر رسمي ولا OTA ولا دمج إلى main/release. لم يُختبر على هاتف فعلي أو محاكي.


## 0.24.9 — Android release build verified | 2026-12-05
- Branch: `redesign/holistic-ui-motion-audio-2026-12`.
- Source commit used by CI: `518bcf61d7562142b47c8e634e62c920d09091dd`.
- GitHub Actions run #498: `47517051364` — completed successfully.
- Android versionName: `0.24.9`; versionCode: `1003249`; package ID: `com.study.dailytasks`.
- APK Artifact: `study_ByOrabi-APK`, ID `15931148616`; ZIP size 8,305,466 bytes; ZIP SHA-256 `a6c99e924e9495f4501066e6a216483d2228ad8fe284b724ea269397b231663e`.
- Extracted `app-release.apk`: 8,946,185 bytes; APK SHA-256 `e58e8908ad7ebc27aee1bdd2eb5c5ceb758a308e87d8acbf3168f0cf793f3458`.
- CI verified APK archive, DEX, package ID, SDK range, size, and pinned production signer. Gradle build completed successfully.
- Unit tests, preferences migration tests, Firestore UID ownership guard, push API syntax, dependency audit, content/PDF checks, Web build, Capacitor sync, and Android APK validation all passed in this run.
- Direct APK publishing step was skipped. No GitHub Release, OTA rollout, production deployment, or merge to main/release was performed.
- No physical-device or emulator installation/interaction/audio test has been performed; runtime UX and sound remain pending device QA.

## 0.24.10 — إعادة إصلاح القائمة وتجربة المهام والتركيز | 2026-12-05
- فرع العمل: `redesign/drawer-focus-ux-2026-12`، مبني على رأس فرع التطوير السابق `149e742e6c166052c9675a723ca2ff134f6b8ff3`.
- Version Name: `0.24.10`، Version Code وفق معادلة Workflow: `1003250`، Package ID محفوظ: `com.study.dailytasks`.
- إصلاح إيماءة القائمة لتبدأ من مساحة الشاشة بدلاً من حافة 24px فقط، مع دعم السحب السريع، وترك التمرير الرأسي للنظام، وإلغاء النقر العرضي بعد اكتمال السحب.
- إزالة تمويه الخلفية ولوحة القائمة، واستخدام أسطح واضحة غير شفافة.
- إزالة رابط المهام والتركيز من القائمة الجانبية، وإعادة زر «ابدأ بتنظيم وقتك» الأزرق في الشاشة الترحيبية كمدخل واحد إلى مساحة المهام والتركيز.
- إعادة ضبط مرئيات مساحة المهام والتركيز: الألوان، البطاقات، أبعاد مناطق اللمس، الأزرار، الحواف والحركة.
- استبدال مؤثر Tick-Tock الميكانيكي بنبضة جيبية ناعمة منخفضة المستوى، وترحيل تفضيلات النمط القديم إلى النمط الهادئ دون تغيير بيانات المستخدم.
- لم يتم تغيير Firebase أو Firestore أو Supabase أو FCM أو بيانات المستخدمين أو Package ID.
- لم يتم نشر OTA أو GitHub Release أو Vercel Production، ولم يحدث دمج إلى main/release.
- حالة الاختبارات والبناء: بانتظار GitHub Actions لهذا الفرع؛ لا يوجد APK جديد مثبت أو متحقق منه بعد.
- الاختبار على هاتف فعلي أو محاكي: لم يُنفذ بعد.

### تحقق بناء 0.24.10 — 2026-12-05
- Workflow run #505: `47538868991`، النتيجة `success`.
- Source commit: `ff41663eb2f99eebe5518d0d3fec51f910dfa8a6`.
- Web build وCapacitor sync وGradle release build نجحت.
- اختبارات `npm run test:preferences` و`npm test` نجحت، وكذلك فحوص Firestore UID ownership وPush API syntax وdependency audit ومكتبة الأسئلة والمواد.
- Android versionName: `0.24.10`، versionCode: `1003250`، Package ID: `com.study.dailytasks`، minSdk 26، targetSdk 35.
- تم التحقق من APK archive وDEX وManifest والتوقيع باستخدام APK Signature Scheme v2، وبصمة شهادة التوقيع الأصلية: `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`.
- Artifact: `study_ByOrabi-APK`، ID `15940646953`، ZIP size `8,305,909` bytes، ZIP SHA-256 `b478566cd9f84bd62f132db2e00c69724873acf5b9b529d9822b0e75340e3cdb`.
- APK: `PharmaPlus-0.24.10-run505.apk`، size `8,946,749` bytes، SHA-256 `be66197490d2a6eb787c7d57581200c194805352537c6890ec1995548b4a39b8`.
- فحص محتوى APK أكد `appName: نبض الصيدلة` و`appId: com.study.dailytasks` وCapacitor updater version `0.24.10`.
- نشر GitHub Release المباشر تم تخطيه، ونشر OTA تم تخطيه لكون الفرع غير إنتاجي. لا Vercel Production ولا إشعار FCM ولا دمج إلى فروع الإنتاج.
- لا يوجد اختبار على هاتف حقيقي أو محاكي حتى الآن.


## 0.24.11 — Welcome copy restoration and Android QA build | 2026-12-05
- Development branch: `redesign/drawer-focus-ux-2026-12`.
- App source commit used by the successful build: `f1852985172ac571a22236e4ce6b48d3b79d25d2`.
- Web/package version: `0.24.11`; Capacitor updater baseline: `0.24.11`.
- Android versionName: `0.24.11`; versionCode: `1003251`; Package ID: `com.study.dailytasks`; minSdk 26; targetSdk 35.
- Restored the specified welcome message and «ابدأ بتنظيم يومك» primary CTA. Added a source-level regression test for the welcome copy and single home entry into Tasks/Focus.
- GitHub Actions run #511 / `47547947323` succeeded; PR run #513 / `47547986281` succeeded.
- APK Artifact ID: `15944482225`; ZIP SHA-256: `6298a3c952de4810103c1a35f906c01f97f5c612911bba92e6f10359d39633ff`.
- Extracted APK SHA-256: `66078c8b91537ad72cc317bff0c197a40041e83db8dd272c8ef00c74c1b2d583`; size 8,946,845 bytes.
- APK v2 signature verified with pinned production signer certificate SHA-256 `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`.
- Source artifact ID: `15944058074`; corrected local source archive: `PharmaPlus-0.24.11_FULL_SOURCE.zip`.
- No official release, OTA, production deployment, merge, Firebase/Supabase data migration, or mass notification was performed.
- Physical-device/emulator QA remains outstanding.


### 0.24.11 — final verified APK artifact
- Final workflow run #514 / `47548446177` succeeded after the CI-only source archive naming correction.
- APK artifact ID `15944158581`; ZIP size 8,305,945 bytes; ZIP SHA-256 `05d8c3dfd44e0c4905063e8ee1bd5ac8f5594ab461aaa2577132c24fd0a04435`.
- Extracted `PharmaPlus-0.24.11.apk`: 8,946,845 bytes; SHA-256 `b724bc3d49cbb220c3d061c6f369aa92e11e9480d21c1a828a4e7620a0a0475a`.
- Source artifact ID `15944663984`; source archive naming is derived from `package.json` version.
- No production release/OTA/deployment was performed; device QA remains outstanding.


## 0.24.12 — home-only drawer refinement candidate | 2026-12-05
- Status: development candidate; not an official release.
- Branch: `redesign/drawer-focus-ux-2026-12`; PR #8 remains draft and unmerged.
- Changes: redesigned RTL drawer with larger, clearly labeled touch targets; removed all visible backdrop dimming and blur; retained a fully transparent outside-click target for dismissal; limited the drawer trigger and global swipe listeners to the home screen; removed drawer buttons from Tasks and Pharmacy screens.
- Added regression tests for home-only visibility/gesture scope, the single home trigger, destination actions, and the transparent no-blur backdrop.
- Web/package version: `0.24.12`; Android versionName: `0.24.12`; expected versionCode under the workflow mapping: `1003252`.
- Automated validation and signed APK build are pending. No merge, production release, OTA publication, or deployment performed.


## 0.24.13 — تحسين الهوية البصرية والحركة للقائمة الجانبية | 2026-12-05
- مرشح Web/Capacitor/Android: `0.24.13`؛ Android versionCode المتوقع وفق تسلسل Workflow: `1003253`، ويظل غير مثبت حتى نجاح بناء APK وفحصه.
- تحديث القائمة إلى لوحة ألوان عاجي/بيج دافئ وذهبي شامبانيا وبنفسجي متناسق مع هوية الواجهة.
- تطبيق تأثير زجاجي متعدد الطبقات على حاويات الأيقونات: شفافية متدرجة، لمعان داخلي، حدود عاكسة، ظلال ناعمة وbackdrop-filter على الأيقونات فقط؛ بقيت طبقة الخلفية الخارجية شفافة بلا تعتيم أو Blur.
- تحسين حركة الدخول والخروج: إبقاء اللوحة مركبة خلال مدة الخروج، انتقال GPU عبر translate3d وopacity وscale بمنحنى easing ناعم، مع تأخير متدرج لعناصر القائمة ودعم prefers-reduced-motion.
- لم تتغير وظائف عناصر القائمة أو نطاق السحب أو خدمات Firebase/Supabase أو بيانات المستخدمين.
- الاختبارات والبناء الجديد قيد CI؛ لا APK جديد معتمد حتى نجاح التحقق. لا OTA أو GitHub Release أو دمج/نشر رسمي.


## 0.24.14 — نظام الحركة الشامل للواجهة | 2026-12-05
- فرع التطوير: `feature/global-motion-system-2026-12`، مبني على مرشح القائمة الجانبية `0.24.13`.
- إضافة متغيرات CSS مركزية لأزمنة micro-interactions والنوافذ والقائمة الجانبية والصفحات والبطاقات المتتالية.
- توحيد التفاعل الدقيق إلى 180ms مع ease-out وتصغير الضغط إلى scale(0.96).
- ضبط القائمة الجانبية إلى 350ms للفتح و250ms للإغلاق، مع easing المحدد ودعم السحب الحالي.
- إضافة حركات ظهور للنوافذ المنبثقة والتلميحات والقوائم، وانتقالات الصفحات، وظهور متتابع للبطاقات بفارق 45ms.
- إضافة Web Animations API عبر مراقب DOM واحد يقرأ مدد الحركة والفواصل من متغيرات CSS المركزية، دون مكتبات خارجية، وتحريك transform/opacity فقط.
- احترام prefers-reduced-motion في CSS وJavaScript. لم تُنفذ بعد اختبارات البناء أو Android أو الجهاز الفعلي عند تسجيل هذا التغيير.
- لا تغييرات على بيانات Firebase/Supabase أو Package ID أو مفاتيح الإنتاج أو إعدادات الخدمات.
- لا OTA أو نشر رسمي أو دمج إلى main/release.


## 0.24.14 — نظام الحركة الشامل | تحقق Android مكتمل — 2026-12-05
- الفرع: `feature/global-motion-system-2026-12`؛ commit المبني: `0d573ddf2032d69076c9d036618e122ba2d98982`؛ PR #10 ما زال Draft ومفتوحاً وغير مدموج.
- GitHub Actions run #559 / ID `47555420505`: نجاح كامل؛ الاختبارات الكاملة، تدقيق الاعتماديات، Vite build، Capacitor sync، Gradle release build، التحقق من APK، ورفع APK وأرشيف المصدر جميعها نجحت.
- Web/package version وAndroid versionName: `0.24.14`؛ Android versionCode: `1003254`؛ Package ID: `com.study.dailytasks`؛ minSdk 26 وtargetSdk 35 وفق فحوص سير العمل.
- APK Artifact ID `15947329135`؛ الحجم المضغوط 8,308,751 bytes؛ SHA-256 للأرشيف `cbf3162a3d05d383a7561f82e74385c576fc1c93a3ac4b65a9cf622fccf045fc`.
- APK المستخرج `app-release.apk`: 8,949,257 bytes؛ SHA-256 `44ed83c9fda029256fd1ef2f3cc97595443aacea91d45394be690eb3e0551364`.
- توقيع APK Signature Scheme v2 ناجح، ومطابقة بصمة شهادة التوقيع الإنتاجية المثبتة `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`. تحقق CI من Package ID وversionName وversionCode وDEX وSDK range وسلامة الأرشيف.
- Source Artifact ID `15947428358`؛ ZIP الخارجي SHA-256 `721326e5745637908c7c55933fa7e0c615fc39c7b299773d196b767be9d0b97`; يحتوي أرشيف المصدر الداخلي 92 ملفاً.
- لا يوجد نشر OTA أو GitHub Release أو Vercel production أو دمج إلى main/release. خطوة النشر المباشر تخطّيت على فرع التطوير. لم تتغير بيانات Firebase/Supabase أو Package ID أو مفاتيح الإنتاج.
- لم يتم تثبيت APK على محاكي أو هاتف فعلي؛ لا يمكن تأكيد سلاسة 60fps أو الأداء اللمسي ميدانياً حتى إجراء اختبار جهاز.
- CI: https://github.com/mohammaad2005123o-svg/study-daily-tasks/actions/runs/47555420505


## 2026-12-05 | Motion for React migration (غير منشور)
- فرع التطوير: `feature/motion-react-integration-2026-12`، مبني على مصدر الحركة الموثق `0.24.14` دون تغيير أرقام الإصدار.
- تثبيت مكتبة `motion@14.14.0` (MIT) مع React 18.3.1؛ استبدال runtime العام المعتمد على MutationObserver بانتقالات React في تبديل المهام/التركيز وبطاقات المهام والقائمة الجانبية ومحرر المهمة.
- الحفاظ على منطق السحب RTL وإدارة التركيز وإغلاق القائمة، مع احترام إعداد تقليل الحركة داخل التطبيق وتفضيل النظام.
- لا تغييرات على Package ID أو Firebase/Supabase أو بيانات المستخدمين أو إصدار Android أو OTA. لا يوجد APK جديد أو نشر أو دمج.
- GitHub Actions run #567 / `47557397758` اكتمل بنجاح على commit `5bada0b1220760ded4f8ad4d0df6cbd79c3c7d70`: اختبارات Node، تدقيق الاعتماديات، Vite build، Capacitor sync، Gradle release build، فحص سلامة APK والتوقيع، ورفع الأرشيفين.
- Android: versionName `0.24.14`، versionCode `1003254`، Package ID `com.study.dailytasks`، targetSdk 35. بصمة شهادة الإنتاج مطابقة، وAPK Signature Scheme v2 verified.
- APK artifact ID `15948556850`؛ SHA-256 للأرشيف `d11635296095ee5ec272bf1988e546ec5b94222d46dc4ad4be753737482056b9`؛ SHA-256 للـAPK `96e112d257261011ebe60fc3f3b932b9f28ee323cecc04503538ab35384ea6c7`.
- Source artifact ID `15948751359`؛ SHA-256 `d3207d8dee868173a975145c8cd792f34fbc1efb2df2f1ebda2d8e9160a96b43`.
- لم يتم اختبار التثبيت والتشغيل على هاتف أو محاكي فعلي، ولا توجد قياسات FPS. PR #11 ما زال Draft وغير مدموج؛ لا OTA أو GitHub Release أو نشر رسمي.


## Motion drawer follow-up — CSS animation ownership fix (2026-12-05)
- أثناء مراجعة CSS بعد نجاح APK، ظهر تعارض وراثي: قواعد keyframes القديمة في `index.css` كانت ما تزال تستهدف `.sdt-home-drawer` و`.sdt-drawer-link`، وقد تتغلب على transform/opacity التي يديرها Motion.
- عولج السبب في `src/navigation-drawer.css` بتعطيل keyframes القديمة داخل طبقة القائمة فقط، لتصبح حركات اللوحة والروابط مملوكة لـ Motion for React.
- أضيفت assertions تمنع عودة التعارض في `tests/ui-motion.test.js`.
- commits: `1035fc21a25d08842f5484e851b4174e0091e70a` (CSS) ثم `3603f37621420ae3ecfa825de1d8224d255f3e79` و`dd67e86664785ba308cd0140133cd7f9c0104117` (tests).
- تحقق محلي من ملفات المصدر المحدثة: 10/10 اختبارات مستهدفة للقائمة والحركة نجحت باستخدام Node 22. لم يُنفذ Vite build أو Android build بعد هذا التصحيح؛ APK السابق مبني من commit أقدم ولا يحتوي إصلاح CSS هذا.
- يجب إعادة تشغيل CI وبناء APK جديد قبل استخدامه للاختبار على الهاتف. لم يتغير إصدار Android أو Package ID، ولا توجد تغييرات بيانات أو خدمات أو نشر.


## 2026-12-05 | Motion for React drawer animation regression fix (QA branch only)
- Branch: `feature/motion-react-integration-2026-12`; PR #11 remains Draft and unmerged.
- Commits: `7fccd870add45402c0a97f1ffd8a5e59cce49247` removes conflicting legacy drawer-item keyframes; `1da8bc5a2ed313f17d7d374cff2bf745c53f687c` adds a regression assertion that Motion is the sole owner of drawer-item animation.
- Version: unchanged at package/Web candidate `0.24.14`; no Android versionName/versionCode or OTA release was created for this CSS/test-only correction.
- Verification: full local Node suite passed 44/44 against the corrected source snapshot. No new Vite/Android build or APK signature/manifest verification has yet been performed for these commits; no emulator or physical-device test is claimed.
- CI: no GitHub Actions push or pull_request run was returned for commit `1da8bc5a2ed313f17d7d374cff2bf745c53f687c` when checked. The previously successful APK artifact predates this correction and must not be used as proof of the fix.


## 2026-12-05 | Motion for React drawer CSS fix — CI verified (غير منشور)
- CI run #573 / `47558759371` succeeded on app-code commit `1369f1745bf720cfbc0171541bbe9d8cf5cc9550`.
- Passed 44/44 Node tests, npm audit, Vite production build, Capacitor sync, signed Gradle APK build, APK archive/DEX/manifest checks, and signature verification.
- Android APK metadata: versionName `0.24.14`; versionCode `1003254`; Package ID `com.study.dailytasks`; minSdk 26; targetSdk 35.
- Production signing certificate SHA-256: `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`; APK Signature Scheme v2 verified.
- APK artifact ID `15948753946`; ZIP artifact digest `0e2e1b0c5c04458dc5274fd87fcf140f74adb4c03b59c0836292bb3f4a55cd01`; extracted APK SHA-256 `1bacaf2f70e97341897d4ceabe15696ec170714a3c88d869175a85d85fcf17a9`.
- Source artifact ID `15948694017`; artifact digest `89dfbecd1f08d8fb57aa86eddfcc2f015482848f599ac6a8499ac888fb0c8527`; source ZIP SHA-256 `591a2f5a7cbb1642fd55b25364cd0ab3fd924503d46712197d1a0f4022fc3d66`.
- No Android version increment was made because the correction is CSS/test-only. This is a QA artifact, not an official release; no OTA, GitHub Release, production deployment, or merge occurred. Physical-device/emulator testing remains outstanding.


## 2026-12-05 | App-wide touch responsiveness optimization candidate (غير منشور)
- Branch: `feature/app-wide-performance-optimization-2026-12`; Draft PR #12; no merge/release.
- Drawer swipe now uses MotionValues instead of React state on every pointermove. Horizontal gesture activation toggles React state once; subsequent pointer frames update MotionValues only.
- Reduced drawer-link stagger and expensive blur; removed global transform/icon pulse animations and changed generic touch feedback to opacity; removed task-card layout animation/stagger; Tasks/Focus transition no longer waits for the outgoing screen.
- Android versionName remains `0.24.14`, versionCode `1003254`, Package ID `com.study.dailytasks`; no Native/API change.
- Local complete unit suite: 44/44 passed. GitHub Actions run #580 / `47560359997` is the current CI candidate on app-code SHA `f61c6d4d8baeaf6510781dcdac3abca1d4b90514`; APK build and verification not yet confirmed at documentation time.
- No physical-device test, emulator test or FPS measurement is claimed. No official APK/OTA/Release/production deployment or data/service change.

## 2026-12-05 | Home pull-to-refresh rendering optimization
- Home-screen touchmove no longer updates React state every frame. Indicator position/opacity now use CSS custom properties updated directly; state changes only at appearance and threshold transitions.
- Preserved gesture axis arbitration, refresh threshold, real refresh callback and minimum progress display. Reduced pull-indicator backdrop blur on touch devices.
- Local full suite: 45/45. CI run #583 `47560766465` pending for latest source commit `09bfd4495d086f97ee9f8e6bc95d9b23f7edb324`.
- No version, Android package, data/service, release or production deployment changes.


## 2026-12-05 | Workspace CSS/Motion ownership conflict fix
- Removed legacy `sdt-v2-page-in` and `sdt-v2-row-in` CSS animations from React elements already animated by Motion; removed task-row transform transition that could interpolate Motion's live transform.
- Regression test verifies Motion is the sole owner of page/task transforms.
- Local Node suite: 46/46. CI run #586 `47560962959` pending on app-code SHA `d08d28902e23cd1eddebc275af6010955a496b91`.
- No data, native identity, package ID, Firebase/Supabase or release settings changed.


## 0.24.15 — Performance QA candidate (غير منشور) | 2026-12-05
- Package/Web version source: `0.24.15`; Android versionName expected `0.24.15`; workflow-mapped versionCode expected `1003255`; Package ID remains `com.study.dailytasks`.
- Version increment is required so the new APK can update the already-installed `0.24.14` test build in place, without uninstalling and risking local data.
- App-wide performance changes: MotionValue-based drawer gesture; no React rerender per pointermove; home pull-to-refresh direct CSS variable updates; removed duplicate CSS/Motion page and task animations; simplified global touch feedback and reduced blur/stagger/layout work.
- Run #586 / `47560962959` passed all 46 tests, Vite build, Capacitor sync, signed Android build and APK signature/manifest checks for app code on SHA `d08d28902e23cd1eddebc275af6010955a496b91`, but that artifact remained 0.24.14 / 1003254.
- Versioned run #587 / `47561244793` pending on commit `20244454ee3b2b90e587389f371d4f15f3ae68de`; no new 0.24.15 APK confirmed yet.
- Not an official release; no OTA, GitHub Release, merge, Vercel production deployment or data/service change.


## 0.24.16 — Motion 15 / direct workspace gesture QA candidate (غير منشور) | 2026-12-05
- Web/package version: 0.24.16. Motion dependency pinned to 15.0.1 (React 18/19 peer compatibility from upstream manifest). Android versionName/versionCode await CI metadata verification.
- Upstream review: https://github.com/motiondivision/motion/tree/main; latest inspected package manifest 15.0.1 and changelog 2026-12-04.
- Replaced touchend-only Tasks/Focus switching with finger-tracked Pointer Events + MotionValue + velocity-aware spring transition. One moving content layer preserves direct manipulation through release and transition.
- Reduced background rerenders: Pomodoro tick no longer updates React state while Tasks view is visible; displayed timer updates once per second while Focus is visible.
- Respects reduced-motion setting and retains RTL drawer edge exclusion.
- Draft PR #13: https://github.com/mohammaad2005123o-svg/study-daily-tasks/pull/13. CI run #590 / 47563049446 pending at the time of writing. Not an official release.
- No physical-device/emulator QA or FPS evidence yet. No user data/service/package identity changes, OTA, GitHub Release, merge or production deployment.

- Additional PharmacyHub PDF pinch path: removed per-touchmove React setZoom updates that caused PDF page canvases to rerender repeatedly. Live pinch is a direct preview transform; commit final zoom once on touchend/cancel. Added regression test; CI run #592 / 47563242956 pending on d4e00f59e673c0daa3a2d439925c72f49709b227.


## Final CI verification — 0.24.16 Motion QA candidate (2026-12-05)
- GitHub Actions run #592 / ID `47563242956` completed successfully for application source commit `d4e00f59e673c0daa3a2d439925c72f49709b227` (branch `feature/motion-15-native-workspace-gestures-2026-12`). Complete unit test suite, dependency audit, Vite production build, Capacitor sync, Gradle release build, APK integrity/manifest/signature verification and source archive packaging all succeeded.
- Android: versionName `0.24.16`; versionCode `1003256`; Package ID `com.study.dailytasks`; minSdk 26; targetSdk 35.
- APK SHA-256: `43c959933b2fecc12e47c3e9da5019b74b840e315c4af0dc0d626e7fcff0a521`. Signature Scheme v2 verified; production certificate fingerprint remains `95f7d2e3ea036c8791839e8c94a00e8296b2c8d723e75252a400037337699fd5`.
- APK artifact ID `15950673841` (8,371,471-byte ZIP). Source artifact ID `15950683840` (214,441-byte ZIP); source archive SHA-256 `31428106fdd32c42c6550d7dbaa95d42c95384a0e42067b68cb5292b78feae47`. Both archives downloaded and ZIP integrity checked locally; extracted APK SHA-256 matches CI output.
- APK and source are QA artifacts, not official releases. Direct publish step was skipped on the development branch. No OTA, GitHub Release, production deployment, merge, Firebase/Supabase/data migration, or physical-device/emulator QA was performed.
- Required next validation: install APK over 0.24.15 without uninstalling, then test finger-following Tasks/Focus swipes, drawer gestures, rapid button presses, and PDF pinch zoom on the user's Android device. Smoothness/FPS is not yet proven on hardware.
