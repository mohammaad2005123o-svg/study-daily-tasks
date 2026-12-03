import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const write = (path, value) => writeFileSync(path, value, 'utf8');
function replaceOnce(source, before, after, label) {
  const first = source.indexOf(before);
  if (first < 0) {
    if (source.includes(after)) return source;
    throw new Error('Missing patch anchor: ' + label);
  }
  if (source.indexOf(before, first + before.length) >= 0) throw new Error('Ambiguous patch anchor: ' + label);
  return source.slice(0, first) + after + source.slice(first + before.length);
}

const preferences = [
'/** Versioned local preferences. User content and account data stay outside this module. */',
"export const APP_PREFERENCES_KEY = 'sdt_app_preferences_v1';",
'export const DEFAULT_APP_PREFERENCES = Object.freeze({ themeMode: "light", fontScale: 1, reducedMotion: false, soundEnabled: true, focusDuration: 25, breakDuration: 5 });',
'const clamp = (value, min, max) => Math.min(max, Math.max(min, value));',
'export function normalizeAppPreferences(value = {}) {',
"  if (!value || typeof value !== 'object' || Array.isArray(value)) value = {};",
"  const themeMode = ['light', 'dark', 'system'].includes(value.themeMode) ? value.themeMode : 'light';",
'  const parsedScale = Number(value.fontScale);',
'  const fontScale = Number.isFinite(parsedScale) ? Math.round(clamp(parsedScale, 0.9, 1.15) * 100) / 100 : 1;',
'  return { themeMode, fontScale, reducedMotion: value.reducedMotion === true, soundEnabled: value.soundEnabled !== false, focusDuration: Math.round(clamp(Number(value.focusDuration) || 25, 1, 120)), breakDuration: Math.round(clamp(Number(value.breakDuration) || 5, 1, 60)) };',
'}',
'export function readAppPreferences(storage = globalThis.localStorage) {',
'  let saved = {};',
'  try { const raw = storage?.getItem(APP_PREFERENCES_KEY); if (raw) saved = JSON.parse(raw); } catch { saved = {}; }',
"  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};",
"  if (!saved.themeMode) { try { saved.themeMode = storage?.getItem('sdt_theme') === 'dark' ? 'dark' : 'light'; } catch { saved.themeMode = 'light'; } }",
"  try { if (storage?.getItem('sdt_sound_enabled') === 'false') saved.soundEnabled = false; } catch {}",
'  return normalizeAppPreferences(saved);',
'}',
'export function writeAppPreferences(patch, storage = globalThis.localStorage) {',
'  const next = normalizeAppPreferences({ ...readAppPreferences(storage), ...patch });',
'  try { storage?.setItem(APP_PREFERENCES_KEY, JSON.stringify(next)); if (next.themeMode !== "system") storage?.setItem("sdt_theme", next.themeMode); storage?.setItem("sdt_sound_enabled", String(next.soundEnabled)); } catch {}',
'  return next;',
'}',
"export function resolveThemeMode(mode, systemDark = false) { return mode === 'system' ? !!systemDark : mode === 'dark'; }",
'',
].join('\n');

const tests = [
"import test from 'node:test';",
"import assert from 'node:assert/strict';",
"import { APP_PREFERENCES_KEY, normalizeAppPreferences, readAppPreferences, writeAppPreferences, resolveThemeMode } from '../src/app-preferences.js';",
'function createStorage(initial = {}) { const data = new Map(Object.entries(initial)); return { getItem: key => data.has(key) ? data.get(key) : null, setItem: (key, value) => data.set(key, String(value)) }; }',
"test('migrates legacy theme and sound without touching task data', () => { const storage = createStorage({ sdt_theme: 'dark', sdt_sound_enabled: 'false', sdt_tasks: '[{\"id\":\"keep\"}]' }); const value = readAppPreferences(storage); assert.equal(value.themeMode, 'dark'); assert.equal(value.soundEnabled, false); assert.equal(storage.getItem('sdt_tasks'), '[{\"id\":\"keep\"}]'); });",
"test('writes normalized preferences and mirrors legacy keys', () => { const storage = createStorage({ sdt_subjects: '[{\"name\":\"Pharmacy\"}]' }); const value = writeAppPreferences({ themeMode: 'system', fontScale: 1.1, reducedMotion: true }, storage); assert.equal(value.themeMode, 'system'); assert.equal(value.fontScale, 1.1); assert.equal(value.reducedMotion, true); assert.equal(JSON.parse(storage.getItem(APP_PREFERENCES_KEY)).themeMode, 'system'); assert.equal(storage.getItem('sdt_sound_enabled'), 'true'); assert.equal(storage.getItem('sdt_subjects'), '[{\"name\":\"Pharmacy\"}]'); });",
"test('bounds font scaling and rejects unknown theme modes', () => { const value = normalizeAppPreferences({ themeMode: 'sepia', fontScale: 8, reducedMotion: 1 }); assert.equal(value.themeMode, 'light'); assert.equal(value.fontScale, 1.15); assert.equal(value.reducedMotion, false); });",
"test('resolves system theme from the operating-system preference', () => { assert.equal(resolveThemeMode('system', true), true); assert.equal(resolveThemeMode('system', false), false); assert.equal(resolveThemeMode('dark', false), true); });",
"test('recovers from malformed persisted JSON', () => { const value = readAppPreferences(createStorage({ [APP_PREFERENCES_KEY]: 'null' })); assert.equal(value.themeMode, 'light'); assert.equal(value.fontScale, 1); });",
"test('persists bounded timer durations without changing task records', () => { const storage = createStorage({ sdt_tasks: '[{\"id\":\"preserve\"}]' }); const value = writeAppPreferences({ focusDuration: 150, breakDuration: 0 }, storage); assert.equal(value.focusDuration, 120); assert.equal(value.breakDuration, 5); assert.equal(storage.getItem('sdt_tasks'), '[{\"id\":\"preserve\"}]'); assert.deepEqual(readAppPreferences(storage), value); });",
"test('normalizes null and array payloads safely', () => { assert.equal(normalizeAppPreferences(null).themeMode, 'light'); assert.equal(normalizeAppPreferences([]).focusDuration, 25); });",
'',
].join('\n');

let app = read('src/App.jsx');
app = replaceOnce(app, "import AppSettings from './AppSettings.jsx';\n", "import AppSettings from './AppSettings.jsx';\nimport { readAppPreferences, normalizeAppPreferences, writeAppPreferences, resolveThemeMode } from './app-preferences.js';\n", 'App preferences import');
app = replaceOnce(app, 'function TasksApp({ darkMode, setDarkMode, onBack, onOpenSettings, soundChoices }) {', 'function TasksApp({ darkMode, setDarkMode, onBack, onOpenSettings, soundChoices, soundEnabled, setSoundEnabled }) {', 'TasksApp preference props');
app = replaceOnce(app, "  const [focusDuration, setFocusDuration] = useState(25);\n  const [breakDuration, setBreakDuration] = useState(5);\n  const [timerMode, setTimerMode] = useState('focus'); // focus | break\n  const [secondsLeft, setSecondsLeft] = useState(25 * 60);", "  const [focusDuration, setFocusDuration] = useState(() => readAppPreferences().focusDuration);\n  const [breakDuration, setBreakDuration] = useState(() => readAppPreferences().breakDuration);\n  const [timerMode, setTimerMode] = useState('focus'); // focus | break\n  const [secondsLeft, setSecondsLeft] = useState(() => readAppPreferences().focusDuration * 60);", 'Persisted timer initial state');
app = replaceOnce(app, "  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem('sdt_sound_enabled') !== 'false');\n", '', 'Remove duplicate sound state');
app = replaceOnce(app, "  useEffect(() => { localStorage.setItem('sdt_sound_enabled', String(soundEnabled)); }, [soundEnabled]);\n", '', 'Remove legacy sound writer');
app = replaceOnce(app, "  useEffect(() => { localStorage.setItem('sdt_reminder_time', reminderTime); }, [reminderTime]);\n", "  useEffect(() => { localStorage.setItem('sdt_reminder_time', reminderTime); }, [reminderTime]);\n  useEffect(() => { writeAppPreferences({ focusDuration, breakDuration }); }, [focusDuration, breakDuration]);\n", 'Persist timer preferences');
app = replaceOnce(app, "  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('sdt_theme') === 'dark');\n  const [showAppSettings, setShowAppSettings] = useState(false);\n", "  const [appPreferences, setAppPreferences] = useState(() => readAppPreferences());\n  const [darkMode, setDarkModeState] = useState(() => resolveThemeMode(readAppPreferences().themeMode, typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches));\n  const setDarkMode = (nextValue) => {\n    const resolved = typeof nextValue === 'function' ? nextValue(darkMode) : nextValue;\n    setDarkModeState(!!resolved);\n    setAppPreferences(previous => { const next = normalizeAppPreferences({ ...previous, themeMode: resolved ? 'dark' : 'light' }); writeAppPreferences(next); return next; });\n  };\n  const updateAppPreferences = (patch) => {\n    setAppPreferences(previous => { const next = normalizeAppPreferences({ ...previous, ...patch }); writeAppPreferences(next); return next; });\n  };\n  useEffect(() => {\n    const media = window.matchMedia?.('(prefers-color-scheme: dark)');\n    const apply = () => setDarkModeState(resolveThemeMode(appPreferences.themeMode, !!media?.matches));\n    apply();\n    if (appPreferences.themeMode !== 'system' || !media) return undefined;\n    media.addEventListener?.('change', apply);\n    return () => media.removeEventListener?.('change', apply);\n  }, [appPreferences.themeMode]);\n  useEffect(() => {\n    document.documentElement.style.setProperty('--sdt-font-scale', String(appPreferences.fontScale));\n    document.documentElement.classList.toggle('sdt-reduce-motion', appPreferences.reducedMotion);\n  }, [appPreferences.fontScale, appPreferences.reducedMotion]);\n  const [showAppSettings, setShowAppSettings] = useState(false);\n", 'Root preference state');
app = replaceOnce(app, "  useEffect(() => { localStorage.setItem('sdt_theme', darkMode ? 'dark' : 'light'); }, [darkMode]);", "  useEffect(() => { try { localStorage.setItem('sdt_theme', darkMode ? 'dark' : 'light'); } catch {} }, [darkMode]);", 'Safe legacy theme mirror');
app = replaceOnce(app, "      {setupDone && section === 'tasks' && <TasksApp darkMode={darkMode} setDarkMode={setDarkMode} onBack={() => setSection('home')} onOpenSettings={() => { setAppSettingsMode(\"all\"); setShowAppSettings(true); }} soundChoices={soundChoices} />}", "      {setupDone && section === 'tasks' && <TasksApp darkMode={darkMode} setDarkMode={setDarkMode} onBack={() => setSection('home')} onOpenSettings={() => { setAppSettingsMode(\"all\"); setShowAppSettings(true); }} soundChoices={soundChoices} soundEnabled={appPreferences.soundEnabled} setSoundEnabled={enabled => updateAppPreferences({ soundEnabled: enabled })} />}", 'TasksApp mount');
app = replaceOnce(app, "      {showAppSettings && <AppSettings darkMode={darkMode} mode={appSettingsMode} onClose={() => setShowAppSettings(false)} soundChoices={soundChoices} setSoundChoices={setSoundChoices} updateInfo={updateInfo} onUpdateInfo={setUpdateInfo} />}", "      {showAppSettings && <AppSettings darkMode={darkMode} mode={appSettingsMode} onClose={() => setShowAppSettings(false)} soundChoices={soundChoices} setSoundChoices={setSoundChoices} updateInfo={updateInfo} onUpdateInfo={setUpdateInfo} themeMode={appPreferences.themeMode} onThemeModeChange={themeMode => updateAppPreferences({ themeMode })} appPreferences={appPreferences} onUpdatePreferences={updateAppPreferences} />}", 'AppSettings mount');
write('src/App.jsx', app);

let settings = read('src/AppSettings.jsx');
settings = replaceOnce(settings, "import { X, Volume2, Sun, Moon, Check, RefreshCw, DownloadCloud } from 'lucide-react';", "import { X, Volume2, Sun, Moon, Check, RefreshCw, DownloadCloud, Palette, Bell, Accessibility, Info, Database, Type, VolumeX, RotateCcw, Monitor, ShieldCheck } from 'lucide-react';", 'Settings icons');
settings = replaceOnce(settings, "import { Capacitor } from '@capacitor/core';", "import { Capacitor } from '@capacitor/core';\nimport { LocalNotifications } from '@capacitor/local-notifications';\nimport { PushNotifications } from '@capacitor/push-notifications';", 'Settings notification plugins');
settings = replaceOnce(settings, "import { playStudySound, stopStudySound } from './study-notifications.js';", "import { playStudySound, stopStudySound, requestStudyNotificationPermission } from './study-notifications';", 'Settings permission helper');
settings = replaceOnce(settings, "export default function AppSettings({ darkMode, onClose, soundChoices, setSoundChoices, updateInfo, onUpdateInfo, mode = 'all' }) {", "function getStorageUsage() {\n  try { let bytes = 0; for (let i = 0; i < localStorage.length; i += 1) { const key = localStorage.key(i) || ''; bytes += (key.length + (localStorage.getItem(key) || '').length) * 2; } return bytes < 1024 * 1024 ? (bytes / 1024).toFixed(1) + ' كيلوبايت تقريباً' : (bytes / (1024 * 1024)).toFixed(2) + ' ميغابايت تقريباً'; }\n  catch { return 'غير متاح في هذا المتصفح'; }\n}\n\nexport default function AppSettings({ darkMode, onClose, soundChoices, setSoundChoices, updateInfo, onUpdateInfo, mode = 'all', themeMode = 'light', onThemeModeChange = () => {}, appPreferences = { fontScale: 1, reducedMotion: false, soundEnabled: true }, onUpdatePreferences = () => {} }) {", 'Settings props');
settings = replaceOnce(settings, "  const [updateMessage, setUpdateMessage] = React.useState('');", "  const [updateMessage, setUpdateMessage] = React.useState('');\n  const [permissionStatus, setPermissionStatus] = React.useState('جارٍ التحقق...');\n  const [permissionBusy, setPermissionBusy] = React.useState(false);\n  const [storageUsage, setStorageUsage] = React.useState('');\n  const refreshPermissionStatus = React.useCallback(async () => {\n    try {\n      if (Capacitor.isNativePlatform()) {\n        const [local, push] = await Promise.all([LocalNotifications.checkPermissions(), PushNotifications.checkPermissions()]);\n        const localGranted = local.display === 'granted'; const pushGranted = push.receive === 'granted';\n        setPermissionStatus(localGranted && pushGranted ? 'ممنوحة للإشعارات المحلية والبعيدة' : localGranted ? 'ممنوحة للتذكيرات المحلية فقط' : 'غير ممنوحة أو محدودة');\n      } else if ('Notification' in window) setPermissionStatus(Notification.permission === 'granted' ? 'ممنوحة' : Notification.permission === 'denied' ? 'مرفوضة من إعدادات المتصفح' : 'لم يُطلب الإذن بعد');\n      else setPermissionStatus('الإشعارات غير مدعومة في بيئة التشغيل الحالية');\n    } catch { setPermissionStatus('تعذّر قراءة حالة الإذن'); }\n  }, []);\n  React.useEffect(() => { refreshPermissionStatus(); setStorageUsage(getStorageUsage()); }, [refreshPermissionStatus]);\n  const requestPermissions = async () => { setPermissionBusy(true); try { await requestStudyNotificationPermission(); await refreshPermissionStatus(); } finally { setPermissionBusy(false); } };", 'Settings permission state');
const appearanceUi = [
'      <section className="mb-5">',
'        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Palette className="h-4 w-4 text-indigo-500"/> المظهر وتجربة العرض</h3>',
'        <div className={"rounded-2xl border p-4 " + field}>',
'          <p className="mb-2 text-xs font-bold">نمط الألوان</p>',
'          <div className="grid grid-cols-3 gap-2">',
"            {[['light','فاتح',Sun],['dark','داكن',Moon],['system','حسب النظام',Monitor]].map(([value,label,Icon]) => <button key={value} type=\"button\" aria-pressed={themeMode === value} onClick={() => onThemeModeChange(value)} className={'flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-bold ' + (themeMode === value ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500' : 'border-slate-500/20')}><Icon className=\"h-4 w-4\"/>{label}</button>)}",
'          </div>',
'          <div className="mt-4 flex items-center justify-between gap-3"><label htmlFor="font-scale" className="flex items-center gap-2 text-xs font-bold"><Type className="h-4 w-4 text-indigo-500"/> حجم النصوص</label><span className="text-xs tabular-nums">{Math.round((appPreferences.fontScale || 1) * 100)}%</span></div>',
'          <input id="font-scale" type="range" min="0.9" max="1.15" step="0.05" value={appPreferences.fontScale || 1} onChange={event => onUpdatePreferences({ fontScale: Number(event.target.value) })} className="mt-2 w-full accent-indigo-600"/>',
'          <label className="mt-3 flex min-h-11 items-center justify-between gap-3 text-xs"><span className="flex items-center gap-2"><Accessibility className="h-4 w-4 text-indigo-500"/> تقليل الحركة والانتقالات</span><input type="checkbox" checked={!!appPreferences.reducedMotion} onChange={event => onUpdatePreferences({ reducedMotion: event.target.checked })} className="h-5 w-5 accent-indigo-600"/></label>',
"          <button type=\"button\" onClick={() => onUpdatePreferences({ themeMode: 'light', fontScale: 1, reducedMotion: false })} className={'mt-2 inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-xs font-bold ' + field}><RotateCcw className=\"h-3.5 w-3.5\"/> استعادة إعدادات العرض الافتراضية</button>",
'        </div>',
'      </section>',
'      <section className="mb-5">',
'        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Bell className="h-4 w-4 text-indigo-500"/> الإشعارات والأذونات</h3>',
'        <div className={"rounded-2xl border p-4 " + field}>',
'          <p className="text-xs font-bold">حالة إذن الإشعارات</p><p className="mt-2 text-xs leading-6" role="status">{permissionStatus}</p>',
'          <div className="mt-3 flex gap-2"><button type="button" disabled={permissionBusy} onClick={requestPermissions} className="min-h-11 flex-1 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white disabled:opacity-50">{permissionBusy ? "جارٍ الطلب..." : "طلب / تحديث الإذن"}</button><button type="button" onClick={refreshPermissionStatus} className={"grid h-11 w-11 place-items-center rounded-xl border " + field} aria-label="تحديث حالة الإذن"><RefreshCw className="h-4 w-4"/></button></div>',
'          <p className="mt-2 text-[10px] leading-5 opacity-60">لن يطلب التطبيق الإذن تلقائياً من هذه الشاشة دون ضغطك.</p>',
'        </div>',
'      </section>',
'      <div className={"mb-3 flex min-h-12 items-center justify-between rounded-2xl border px-4 " + field}><span className="flex items-center gap-2 text-xs font-bold">{appPreferences.soundEnabled ? <Volume2 className="h-4 w-4 text-indigo-500"/> : <VolumeX className="h-4 w-4 opacity-60"/>} أصوات التفاعل</span><input type="checkbox" checked={appPreferences.soundEnabled !== false} onChange={event => onUpdatePreferences({ soundEnabled: event.target.checked })} className="h-5 w-5 accent-indigo-600" aria-label="تفعيل أصوات التفاعل"/></div>',
'',
].join('\n');
settings = replaceOnce(settings, '      <div className="mb-3 flex items-center gap-2"><Volume2 className="h-5 w-5 text-indigo-500"/><h3 className="font-extrabold">مكتبة الأصوات</h3></div>', appearanceUi + '      <div className="mb-3 flex items-center gap-2"><Volume2 className="h-5 w-5 text-indigo-500"/><h3 className="font-extrabold">مكتبة الأصوات</h3></div>', 'Appearance and permission UI');
const storageUi = [
'      <section className="mt-5 mb-4">',
'        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Database className="h-4 w-4 text-indigo-500"/> البيانات والتخزين</h3>',
'        <div className={"rounded-2xl border p-4 " + field}><div className="flex items-center justify-between gap-3 text-xs"><span>استخدام التخزين المحلي</span><span className="tabular-nums">{storageUsage}</span></div><p className="mt-2 text-[10px] leading-5 opacity-60">تقدير تقريبي لبيانات LocalStorage فقط، ولا يشمل ملفات PDF أو مساحة Firebase والسحابة.</p><div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-[11px] leading-5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0"/> لا يتوفر حالياً نظام نسخ احتياطي موثوق من هذه الشاشة.</div></div>',
'      </section>',
'      <section className="mb-5">',
'        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Info className="h-4 w-4 text-indigo-500"/> معلومات التطبيق</h3>',
'        <div className={"rounded-2xl border p-4 " + field}><div className="flex items-center justify-between text-xs"><span className="opacity-60">اسم التطبيق</span><b>study_ByOrabi</b></div><div className="mt-3 flex items-center justify-between text-xs"><span className="opacity-60">الإصدار</span><b>1.3.4</b></div><div className="mt-3 flex items-center justify-between text-xs"><span className="opacity-60">معرّف الحزمة</span><b dir="ltr" className="text-[10px]">com.study.dailytasks</b></div></div>',
'      </section>',
'',
].join('\n');
settings = replaceOnce(settings, '      <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-300">', storageUi + '      <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-300">', 'Storage and app information');
write('src/AppSettings.jsx', settings);

mkdirSync('tests', { recursive: true });
write('src/app-preferences.js', preferences);
write('tests/app-preferences.test.js', tests);

let css = read('src/index.css');
if (!css.includes('sdt-reduce-motion')) {
  css += '\n/* User-controlled accessibility preferences. */\nhtml { font-size: calc(16px * var(--sdt-font-scale, 1)); }\n.sdt-reduce-motion *, .sdt-reduce-motion *::before, .sdt-reduce-motion *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; transition-duration: 0.01ms !important; }\n';
  write('src/index.css', css);
}

const pkg = JSON.parse(read('package.json'));
pkg.version = '1.3.4';
pkg.scripts['test:preferences'] = 'node --test tests/app-preferences.test.js';
write('package.json', JSON.stringify(pkg, null, 2) + '\n');

let workflow = read('.github/workflows/android-apk.yml');
workflow = replaceOnce(workflow, 'branches: [main, fix/study-byorabi-release-1-2-0, stady_by_orabi_0.1]', 'branches: [main, fix/study-byorabi-release-1-2-0, stady_by_orabi_0.1, feature/app-preferences-v1-3-4]', 'Android CI feature branch');
if (!workflow.includes("'tests/**'")) workflow = replaceOnce(workflow, "      - 'scripts/**'\n", "      - 'scripts/**'\n      - 'tests/**'\n", 'Android CI test path');
if (!workflow.includes('Test versioned app preferences')) workflow = replaceOnce(workflow, '      - name: Install dependencies\n        run: npm install --no-audit --no-fund --fetch-retries=5 --fetch-timeout=300000\n\n', '      - name: Install dependencies\n        run: npm install --no-audit --no-fund --fetch-retries=5 --fetch-timeout=300000\n\n      - name: Test versioned app preferences and legacy migration\n        run: npm run test:preferences\n\n', 'Android CI preference tests');
write('.github/workflows/android-apk.yml', workflow);

write('docs/app-preferences-v1.md', '# Versioned local app preferences (v1)\n\nThis release stores presentation and timer preferences in sdt_app_preferences_v1.\n\n## Included settings\n- Light, dark, or operating-system theme.\n- UI font scaling bounded to 90%-115%.\n- Reduced motion.\n- Interactive sound enablement.\n- Pomodoro focus duration (1-120 minutes) and break duration (1-60 minutes).\n\n## Compatibility and data safety\n- Legacy sdt_theme and sdt_sound_enabled values are read during migration and mirrored for older builds.\n- Tasks, subjects, study logs, account identifiers, Firebase collections, and synchronization data are not migrated, rewritten, or deleted by this module.\n- Malformed preferences fall back to defaults; storage errors do not crash the app.\n\n## Verification\nRun npm run test:preferences for migration, data-preservation, normalization, theme, malformed-payload, and timer-duration tests.\n');

console.log('Preference integration patch applied.');
