import React from 'react';
import { X, Volume2, Sun, Moon, Check } from 'lucide-react';
import { playStudySound, stopStudySound, checkExactAlarmPermission, openExactAlarmSettings } from './study-notifications.js';

const CATALOG = [
  { key: 'tap', title: 'نقرات الواجهة', detail: 'ضغط الأزرار والتنقل', options: [
    ['soft-click','نقرة ناعمة'],['digital-tick','نبضة رقمية'],['crystal-tap','لمسة بلورية'],['classic','الصوت الأساسي']
  ]},
  { key: 'task', title: 'إنجاز المهام', detail: 'عند إكمال مهمة', options: [
    ['success-bright','نجاح مشرق'],['marimba','ماريمبا هادئة'],['crystal-success','رنين بلوري'],['classic','الصوت الأساسي']
  ]},
  { key: 'focus', title: 'انتهاء جلسة التركيز', detail: 'عند انتهاء مؤقت التركيز', options: [
    ['focus-bell','جرس التركيز'],['ascending','نغمة صاعدة'],['soft-bell','جرس ناعم'],['classic','الصوت الأساسي']
  ]},
  { key: 'reminder', title: 'التذكيرات والاستراحة', detail: 'بداية الاستراحة ونهايتها', options: [
    ['soft-ping','تنبيه هادئ'],['double-chime','رنين مزدوج'],['pulse','نبضة تنبيه'],['classic','الصوت الأساسي']
  ]},
];

export default function AppSettings({ darkMode, onClose, soundChoices, setSoundChoices }) {
  const panel = darkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const field = darkMode ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900';
  const [exactAlarmStatus, setExactAlarmStatus] = React.useState('checking');
  const [exactAlarmBusy, setExactAlarmBusy] = React.useState(false);
  React.useEffect(() => () => stopStudySound(), []);
  React.useEffect(() => {
    let active = true;
    checkExactAlarmPermission().then(status => { if (active) setExactAlarmStatus(status); });
    return () => { active = false; };
  }, []);
  const refreshExactAlarmStatus = async () => {
    setExactAlarmBusy(true);
    try { setExactAlarmStatus(await checkExactAlarmPermission()); }
    finally { setExactAlarmBusy(false); }
  };
  const handleOpenExactAlarmSettings = async () => {
    setExactAlarmBusy(true);
    try {
      const result = await openExactAlarmSettings();
      if (result === 'unsupported') setExactAlarmStatus('unsupported');
      else if (result !== 'not-applicable') setExactAlarmStatus('check-required');
    } catch (error) {
      console.warn('Could not open exact alarm settings:', error);
      setExactAlarmStatus('unknown');
    } finally { setExactAlarmBusy(false); }
  };
  const exactAlarmCopy = {
    checking: ['جارٍ فحص حالة التنبيهات الدقيقة…', 'text-slate-500'],
    granted: ['التنبيهات الدقيقة مفعّلة على هذا الجهاز', 'text-emerald-600 dark:text-emerald-300'],
    denied: ['التنبيهات الدقيقة غير مفعّلة؛ قد تتأخر التنبيهات المجدولة', 'text-amber-600 dark:text-amber-300'],
    prompt: ['لم يتم تحديد السماح بالتنبيهات الدقيقة بعد', 'text-amber-600 dark:text-amber-300'],
    'prompt-with-rationale': ['يلزم تأكيد إعداد التنبيهات الدقيقة من النظام', 'text-amber-600 dark:text-amber-300'],
    'check-required': ['ارجع من إعدادات النظام ثم اضغط «فحص الحالة»', 'text-indigo-600 dark:text-indigo-300'],
    unsupported: ['فحص التنبيهات الدقيقة غير متاح في إصدار المكوّن الحالي', 'text-amber-600 dark:text-amber-300'],
    'not-applicable': ['هذا الإعداد خاص بأجهزة Android', 'text-slate-500'],
    unknown: ['تعذر قراءة حالة التنبيهات الدقيقة؛ أعد الفحص', 'text-amber-600 dark:text-amber-300'],
  };
  const [exactAlarmMessage, exactAlarmColor] = exactAlarmCopy[exactAlarmStatus] || exactAlarmCopy.unknown;
  const preview = (key) => { stopStudySound(); playStudySound(key, soundChoices[key] || (key === 'tap' ? 'soft-click' : 'classic')); };
  return <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/65 p-4 backdrop-blur-sm" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="app-settings-title" onClick={e=>e.stopPropagation()} className={`w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border p-5 shadow-2xl ${panel}`}>
      <header className="mb-5 flex items-center justify-between gap-3">
        <div><p className="text-xs font-bold tracking-widest text-indigo-500">PERSONALIZATION</p><h2 id="app-settings-title" className="mt-1 text-xl font-black">تخصيص التطبيق</h2></div>
        <button onClick={()=>{stopStudySound();onClose();}} aria-label="إغلاق الإعدادات" className={`grid h-11 w-11 place-items-center rounded-xl border ${field}`}><X className="h-5 w-5"/></button>
      </header>
      <section className="mb-5 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-4">
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white">{darkMode?<Moon/>:<Sun/>}</div><div className="flex-1"><b className="text-sm">المظهر الحالي</b><p className="text-xs opacity-65">{darkMode?'الوضع الداكن':'الوضع الفاتح'}</p></div></div>
        <p className="mt-3 text-xs leading-6 opacity-70">يمكن تغيير المظهر من زر الشمس أو القمر في شريط التطبيق، وسيُحفظ اختيارك تلقائياً.</p>
      </section>
      <section className={`mb-5 rounded-2xl border p-4 ${field}`}>
        <div className="mb-2 flex items-center justify-between gap-3">
          <b className="text-sm">دقة التنبيهات المجدولة</b>
          <span className={`text-xs font-bold ${exactAlarmColor}`}>{exactAlarmStatus === "granted" ? "مفعّلة" : exactAlarmStatus === "denied" ? "غير مفعّلة" : "الحالة"}</span>
        </div>
        <p role="status" className="text-xs leading-6 opacity-80">{exactAlarmMessage}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={exactAlarmBusy || exactAlarmStatus === "not-applicable"} onClick={refreshExactAlarmStatus} className="min-h-10 flex-1 rounded-xl border border-indigo-500/30 px-3 text-xs font-bold disabled:opacity-50">{exactAlarmBusy ? "جارٍ التنفيذ…" : "فحص الحالة"}</button>
          {exactAlarmStatus !== "not-applicable" && exactAlarmStatus !== "unsupported" && <button type="button" disabled={exactAlarmBusy} onClick={handleOpenExactAlarmSettings} className="min-h-10 flex-1 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white disabled:opacity-50">فتح إعدادات النظام</button>}
        </div>
        <p className="mt-2 text-[11px] leading-5 opacity-60">فتح إعدادات النظام يتم بطلبك فقط. وجود الإذن في التطبيق لا يعني أنه مُفعّل تلقائياً.</p>
      </section>
      <div className="mb-3 flex items-center gap-2"><Volume2 className="h-5 w-5 text-indigo-500"/><h3 className="font-extrabold">مكتبة الأصوات</h3></div>
      <p className="mb-4 text-xs leading-6 opacity-65">اختر نغمة مستقلة لكل حدث، ثم اضغط زر المعاينة للاستماع قبل اعتماد اختيارك.</p>
      <div className="space-y-3">
        {CATALOG.map(item=><article key={item.key} className={`rounded-2xl border p-4 ${field}`}>
          <div className="mb-3"><b className="text-sm">{item.title}</b><p className="mt-1 text-xs opacity-60">{item.detail}</p></div>
          <div className="flex gap-2">
            <select aria-label={`اختيار صوت ${item.title}`} value={soundChoices[item.key]||(item.key==='tap'?'soft-click':'classic')} onChange={e=>setSoundChoices(prev=>({...prev,[item.key]:e.target.value}))} className="min-h-11 min-w-0 flex-1 rounded-xl border px-3 text-sm">
              {item.options.map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select>
            <button onClick={()=>preview(item.key)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white"><Volume2 className="h-4 w-4"/> تجربة</button>
          </div>
        </article>)}
      </div>
      <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-300"><span className="flex items-center gap-2"><Check className="h-4 w-4"/> تُحفظ تفضيلات الأصوات على هذا الجهاز</span></div>
      <button onClick={()=>{stopStudySound();onClose();}} className="mt-4 min-h-12 w-full rounded-xl bg-indigo-600 font-bold text-white">حفظ وإغلاق</button>
    </section>
  </div>;
}
