import React from 'react';
import { X, Volume2, Sun, Moon, Check, RefreshCw, DownloadCloud, Palette, Bell, Accessibility, Info, Database, Type, VolumeX, RotateCcw, Monitor, ShieldCheck } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { checkRemoteUpdate, installRemoteUpdate, downloadFullApkUpdate } from './app-updates.js';
import { playStudySound, stopStudySound, requestStudyNotificationPermission } from './study-notifications';

const CATALOG = [
  { key: 'tap', title: 'نقرات الواجهة', detail: 'ضغط الأزرار والتنقل', options: [
    ['soft-click','نقرة ناعمة'],['digital-tick','نبضة رقمية'],['crystal-tap','لمسة بلورية']
  ]},
  { key: 'task', title: 'إنجاز المهام', detail: 'عند إكمال مهمة', options: [
    ['success-bright','نجاح مشرق'],['marimba','ماريمبا هادئة'],['crystal-success','رنين بلوري']
  ]},
  { key: 'focus', title: 'انتهاء جلسة التركيز', detail: 'عند انتهاء مؤقت التركيز', options: [
    ['focus-bell','جرس التركيز'],['ascending','نغمة صاعدة'],['soft-bell','جرس ناعم']
  ]},
  { key: 'reminder', title: 'التذكيرات والاستراحة', detail: 'بداية الاستراحة ونهايتها', options: [
    ['soft-ping','تنبيه هادئ'],['double-chime','رنين مزدوج'],['pulse','نبضة تنبيه']
  ]},
];

function getStorageUsage() {
  try { let bytes = 0; for (let i = 0; i < localStorage.length; i += 1) { const key = localStorage.key(i) || ''; bytes += (key.length + (localStorage.getItem(key) || '').length) * 2; } return bytes < 1024 * 1024 ? (bytes / 1024).toFixed(1) + ' كيلوبايت تقريباً' : (bytes / (1024 * 1024)).toFixed(2) + ' ميغابايت تقريباً'; }
  catch { return 'غير متاح في هذا المتصفح'; }
}

export default function AppSettings({ darkMode, onClose, soundChoices, setSoundChoices, updateInfo, onUpdateInfo, mode = 'all', themeMode = 'light', onThemeModeChange = () => {}, appPreferences = { fontScale: 1, reducedMotion: false, soundEnabled: true }, onUpdatePreferences = () => {} }) {
  const [updateBusy, setUpdateBusy] = React.useState(false);
  const [updateMessage, setUpdateMessage] = React.useState('');
  const [permissionStatus, setPermissionStatus] = React.useState('جارٍ التحقق...');
  const [permissionBusy, setPermissionBusy] = React.useState(false);
  const [storageUsage, setStorageUsage] = React.useState('');
  const refreshPermissionStatus = React.useCallback(async () => {
    try {
      if (Capacitor.isNativePlatform()) {
        const [local, push] = await Promise.all([LocalNotifications.checkPermissions(), PushNotifications.checkPermissions()]);
        const localGranted = local.display === 'granted'; const pushGranted = push.receive === 'granted';
        setPermissionStatus(localGranted && pushGranted ? 'ممنوحة للإشعارات المحلية والبعيدة' : localGranted ? 'ممنوحة للتذكيرات المحلية فقط' : 'غير ممنوحة أو محدودة');
      } else if ('Notification' in window) setPermissionStatus(Notification.permission === 'granted' ? 'ممنوحة' : Notification.permission === 'denied' ? 'مرفوضة من إعدادات المتصفح' : 'لم يُطلب الإذن بعد');
      else setPermissionStatus('الإشعارات غير مدعومة في بيئة التشغيل الحالية');
    } catch { setPermissionStatus('تعذّر قراءة حالة الإذن'); }
  }, []);
  React.useEffect(() => { refreshPermissionStatus(); setStorageUsage(getStorageUsage()); }, [refreshPermissionStatus]);
  const requestPermissions = async () => { setPermissionBusy(true); try { await requestStudyNotificationPermission(); await refreshPermissionStatus(); } finally { setPermissionBusy(false); } };
  const checkUpdates = async () => {
    setUpdateBusy(true); setUpdateMessage('جارٍ الاتصال بخادم التحديثات...');
    try { const result = await checkRemoteUpdate(); onUpdateInfo?.(result?.available ? result : null); setUpdateMessage(result?.fullUpdateRequired ? 'يتوفر تحديث كامل جديد يتطلب تثبيت ملف APK.' : result?.available ? 'يتوفر تحديث برمجي ' + result.version : 'التطبيق محدّث إلى آخر إصدار متاح.'); }
    catch (error) { setUpdateMessage(error?.message || 'تعذّر الاتصال بخادم التحديثات.'); }
    finally { setUpdateBusy(false); }
  };
  const installUpdate = async () => {
    if (!updateInfo?.available || !Capacitor.isNativePlatform()) return;
    setUpdateBusy(true); setUpdateMessage('جارٍ تنزيل التحديث والتحقق منه...');
    try { if (updateInfo.fullUpdateRequired) { await downloadFullApkUpdate(updateInfo); setUpdateMessage('بدأ تنزيل ملف التحديث عبر Android. بعد اكتماله، اضغط إشعار التنزيل لفتح مُثبّت النظام وإكمال التثبيت.'); } else { await installRemoteUpdate(updateInfo); setUpdateMessage('اكتمل التنزيل، جارٍ تطبيق التحديث البرمجي داخل التطبيق...'); } }
    catch (error) { setUpdateMessage(error?.message || 'فشل تثبيت التحديث. بقي الإصدار الحالي كما هو.'); setUpdateBusy(false); }
  };
  const panel = darkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const field = darkMode ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900';
  React.useEffect(() => () => stopStudySound(), []);
  const preview = (key) => { stopStudySound(); const defaults = { tap: 'soft-click', task: 'success-bright', focus: 'focus-bell', reminder: 'double-chime' }; playStudySound(key, soundChoices[key] || defaults[key]); };
  return <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="app-settings-title" onClick={e=>e.stopPropagation()} className={`w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border p-5 shadow-2xl ${panel}`}>
      <header className="mb-5 flex items-center justify-between gap-3">
        <div><p className="text-xs font-bold tracking-widest text-indigo-500">{mode === "update" ? "APP UPDATE" : "PERSONALIZATION"}</p><h2 id="app-settings-title" className="mt-1 text-xl font-black">{mode === "update" ? "تحديث التطبيق" : "تخصيص التطبيق"}</h2></div>
        <button onClick={()=>{stopStudySound();onClose();}} aria-label="إغلاق الإعدادات" className={`grid h-11 w-11 place-items-center rounded-xl border ${field}`}><X className="h-5 w-5"/></button>
      </header>
      {mode !== "update" && (
      <section className="mb-5 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-4">
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white">{darkMode?<Moon/>:<Sun/>}</div><div className="flex-1"><b className="text-sm">المظهر الحالي</b><p className="text-xs opacity-65">{darkMode?'الوضع الداكن':'الوضع الفاتح'}</p></div></div>
        <p className="mt-3 text-xs leading-6 opacity-70">يمكن تغيير المظهر من زر الشمس أو القمر في شريط التطبيق، وسيُحفظ اختيارك تلقائياً.</p>
      </section>
      )}
      {mode === "update" && (
      <section className={"mb-5 rounded-2xl border p-4 " + field}><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500"><DownloadCloud className="h-5 w-5"/></div><div className="min-w-0 flex-1"><b className="text-sm">تحديث التطبيق</b><p className="mt-1 text-xs opacity-60">{updateInfo?.available ? "يتوفر الإصدار " + updateInfo.version : "تحقق من توفر إصدار جديد"}</p></div><button disabled={updateBusy} onClick={checkUpdates} className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white disabled:opacity-50" aria-label="التحقق من التحديثات"><RefreshCw className={"h-4 w-4 " + (updateBusy ? "animate-spin" : "")}/></button></div>{updateInfo?.available && <button disabled={updateBusy} onClick={installUpdate} className="mt-3 min-h-11 w-full rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white disabled:opacity-50">{updateInfo.fullUpdateRequired ? "تنزيل تحديث APK وفتحه بمُثبّت Android" : "تنزيل وتطبيق التحديث البرمجي"}</button>}{updateMessage && <p className="mt-3 text-xs leading-6 opacity-75" role="status">{updateMessage}</p>}</section>
      )}
      {mode !== "update" && (
      <>
      <section className="mb-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Palette className="h-4 w-4 text-indigo-500"/> المظهر وتجربة العرض</h3>
        <div className={"rounded-2xl border p-4 " + field}>
          <p className="mb-2 text-xs font-bold">نمط الألوان</p>
          <div className="grid grid-cols-3 gap-2">
            {[['light','فاتح',Sun],['dark','داكن',Moon],['system','حسب النظام',Monitor]].map(([value,label,Icon]) => <button key={value} type="button" aria-pressed={themeMode === value} onClick={() => onThemeModeChange(value)} className={'flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-bold ' + (themeMode === value ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500' : 'border-slate-500/20')}><Icon className="h-4 w-4"/>{label}</button>)}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3"><label htmlFor="font-scale" className="flex items-center gap-2 text-xs font-bold"><Type className="h-4 w-4 text-indigo-500"/> حجم النصوص</label><span className="text-xs tabular-nums">{Math.round((appPreferences.fontScale || 1) * 100)}%</span></div>
          <input id="font-scale" type="range" min="0.9" max="1.15" step="0.05" value={appPreferences.fontScale || 1} onChange={event => onUpdatePreferences({ fontScale: Number(event.target.value) })} className="mt-2 w-full accent-indigo-600"/>
          <label className="mt-3 flex min-h-11 items-center justify-between gap-3 text-xs"><span className="flex items-center gap-2"><Accessibility className="h-4 w-4 text-indigo-500"/> تقليل الحركة والانتقالات</span><input type="checkbox" checked={!!appPreferences.reducedMotion} onChange={event => onUpdatePreferences({ reducedMotion: event.target.checked })} className="h-5 w-5 accent-indigo-600"/></label>
          <button type="button" onClick={() => onUpdatePreferences({ themeMode: 'light', fontScale: 1, reducedMotion: false })} className={'mt-2 inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-xs font-bold ' + field}><RotateCcw className="h-3.5 w-3.5"/> استعادة إعدادات العرض الافتراضية</button>
        </div>
      </section>
      <section className="mb-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Bell className="h-4 w-4 text-indigo-500"/> الإشعارات والأذونات</h3>
        <div className={"rounded-2xl border p-4 " + field}>
          <p className="text-xs font-bold">حالة إذن الإشعارات</p><p className="mt-2 text-xs leading-6" role="status">{permissionStatus}</p>
          <div className="mt-3 flex gap-2"><button type="button" disabled={permissionBusy} onClick={requestPermissions} className="min-h-11 flex-1 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white disabled:opacity-50">{permissionBusy ? "جارٍ الطلب..." : "طلب / تحديث الإذن"}</button><button type="button" onClick={refreshPermissionStatus} className={"grid h-11 w-11 place-items-center rounded-xl border " + field} aria-label="تحديث حالة الإذن"><RefreshCw className="h-4 w-4"/></button></div>
          <p className="mt-2 text-[10px] leading-5 opacity-60">لن يطلب التطبيق الإذن تلقائياً من هذه الشاشة دون ضغطك.</p>
        </div>
      </section>
      <div className={"mb-3 flex min-h-12 items-center justify-between rounded-2xl border px-4 " + field}><span className="flex items-center gap-2 text-xs font-bold">{appPreferences.soundEnabled ? <Volume2 className="h-4 w-4 text-indigo-500"/> : <VolumeX className="h-4 w-4 opacity-60"/>} أصوات التفاعل</span><input type="checkbox" checked={appPreferences.soundEnabled !== false} onChange={event => onUpdatePreferences({ soundEnabled: event.target.checked })} className="h-5 w-5 accent-indigo-600" aria-label="تفعيل أصوات التفاعل"/></div>
      <div className="mb-3 flex items-center gap-2"><Volume2 className="h-5 w-5 text-indigo-500"/><h3 className="font-extrabold">مكتبة الأصوات</h3></div>
      <p className="mb-4 text-xs leading-6 opacity-65">اختر نغمة مستقلة لكل حدث، ثم اضغط زر المعاينة للاستماع قبل اعتماد اختيارك.</p>
      <div className="space-y-3">
        {CATALOG.map(item=><article key={item.key} className={`rounded-2xl border p-4 ${field}`}>
          <div className="mb-3"><b className="text-sm">{item.title}</b><p className="mt-1 text-xs opacity-60">{item.detail}</p></div>
          <div className="flex gap-2">
            <select aria-label={`اختيار صوت ${item.title}`} value={soundChoices[item.key]||({tap:'soft-click',task:'success-bright',focus:'focus-bell',reminder:'double-chime'}[item.key])} onChange={e=>setSoundChoices(prev=>({...prev,[item.key]:e.target.value}))} className="min-h-11 min-w-0 flex-1 rounded-xl border px-3 text-sm">
              {item.options.map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select>
            <button onClick={()=>preview(item.key)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white"><Volume2 className="h-4 w-4"/> تجربة</button>
          </div>
        </article>)}
      </div>
      <section className="mt-5 mb-4">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Database className="h-4 w-4 text-indigo-500"/> البيانات والتخزين</h3>
        <div className={"rounded-2xl border p-4 " + field}><div className="flex items-center justify-between gap-3 text-xs"><span>استخدام التخزين المحلي</span><span className="tabular-nums">{storageUsage}</span></div><p className="mt-2 text-[10px] leading-5 opacity-60">تقدير تقريبي لبيانات LocalStorage فقط، ولا يشمل ملفات PDF أو مساحة Firebase والسحابة.</p><div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-[11px] leading-5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0"/> لا يتوفر حالياً نظام نسخ احتياطي موثوق من هذه الشاشة.</div></div>
      </section>
      <section className="mb-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Info className="h-4 w-4 text-indigo-500"/> معلومات التطبيق</h3>
        <div className={"rounded-2xl border p-4 " + field}><div className="flex items-center justify-between text-xs"><span className="opacity-60">اسم التطبيق</span><b>study_ByOrabi</b></div><div className="mt-3 flex items-center justify-between text-xs"><span className="opacity-60">الإصدار</span><b>1.3.4</b></div><div className="mt-3 flex items-center justify-between text-xs"><span className="opacity-60">معرّف الحزمة</span><b dir="ltr" className="text-[10px]">com.study.dailytasks</b></div></div>
      </section>
      <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-300"><span className="flex items-center gap-2"><Check className="h-4 w-4"/> تُحفظ تفضيلات الأصوات على هذا الجهاز</span></div>
      <button onClick={()=>{stopStudySound();onClose();}} className="mt-4 min-h-12 w-full rounded-xl bg-indigo-600 font-bold text-white">حفظ وإغلاق</button>
      </>
      )}

    </section>
  </div>;
}
