import React from 'react';
import { X, Volume2, Sun, Moon, Check, RefreshCw, DownloadCloud } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { checkRemoteUpdate, installRemoteUpdate } from './app-updates.js';
import { playStudySound, stopStudySound } from './study-notifications.js';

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

export default function AppSettings({ darkMode, onClose, soundChoices, setSoundChoices, updateInfo, onUpdateInfo }) {
  const [updateBusy, setUpdateBusy] = React.useState(false);
  const [updateMessage, setUpdateMessage] = React.useState('');
  const [adminToken, setAdminToken] = React.useState('');
  const [announcementTitle, setAnnouncementTitle] = React.useState('');
  const [announcementBody, setAnnouncementBody] = React.useState('');
  const [announcementUrl, setAnnouncementUrl] = React.useState('');
  const [announcementStatus, setAnnouncementStatus] = React.useState('');
  const [announcementBusy, setAnnouncementBusy] = React.useState(false);
  const checkUpdates = async () => {
    setUpdateBusy(true); setUpdateMessage('جارٍ الاتصال بخادم التحديثات...');
    try { const result = await checkRemoteUpdate(); onUpdateInfo?.(result?.available ? result : null); setUpdateMessage(result?.available ? 'يتوفر الإصدار ' + result.version : 'التطبيق محدّث إلى آخر إصدار متاح.'); }
    catch (error) { setUpdateMessage(error?.message || 'تعذّر الاتصال بخادم التحديثات.'); }
    finally { setUpdateBusy(false); }
  };
  const installUpdate = async () => {
    if (!updateInfo?.available || !Capacitor.isNativePlatform()) return;
    setUpdateBusy(true); setUpdateMessage('جارٍ تنزيل التحديث والتحقق منه...');
    try { await installRemoteUpdate(updateInfo); setUpdateMessage('اكتمل التنزيل، جارٍ تطبيق التحديث داخل التطبيق...'); }
    catch (error) { setUpdateMessage(error?.message || 'فشل تثبيت التحديث. بقي الإصدار الحالي كما هو.'); setUpdateBusy(false); }
  };
  const panel = darkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const field = darkMode ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-900';
  React.useEffect(() => () => stopStudySound(), []);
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
      <section className={"mb-5 rounded-2xl border p-4 " + field}><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-500"><DownloadCloud className="h-5 w-5"/></div><div className="min-w-0 flex-1"><b className="text-sm">تحديث التطبيق</b><p className="mt-1 text-xs opacity-60">{updateInfo?.available ? "يتوفر الإصدار " + updateInfo.version : "تحقق من توفر إصدار جديد"}</p></div><button disabled={updateBusy} onClick={checkUpdates} className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white disabled:opacity-50" aria-label="التحقق من التحديثات"><RefreshCw className={"h-4 w-4 " + (updateBusy ? "animate-spin" : "")}/></button></div>{updateInfo?.available && <button disabled={updateBusy} onClick={installUpdate} className="mt-3 min-h-11 w-full rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white disabled:opacity-50">تنزيل وتطبيق التحديث الآن</button>}{updateMessage && <p className="mt-3 text-xs leading-6 opacity-75" role="status">{updateMessage}</p>}</section>
      <section className={"mb-5 rounded-2xl border p-4 " + field}><div className="mb-3"><b className="text-sm">إرسال إعلان لمستخدمي التطبيق</b><p className="mt-1 text-xs leading-6 opacity-60">ينشر رسالة في مركز الإشعارات داخل التطبيق. يلزم ضبط مفتاح الإدارة السري على Vercel أولاً.</p></div><input type="password" value={adminToken} onChange={event => setAdminToken(event.target.value)} placeholder="مفتاح الإدارة" autoComplete="off" className="mb-2 min-h-11 w-full rounded-xl border border-slate-400/30 bg-transparent px-3 text-sm"/><input value={announcementTitle} onChange={event => setAnnouncementTitle(event.target.value)} maxLength={100} placeholder="عنوان الإشعار" className="mb-2 min-h-11 w-full rounded-xl border border-slate-400/30 bg-transparent px-3 text-sm"/><textarea value={announcementBody} onChange={event => setAnnouncementBody(event.target.value)} maxLength={2000} rows={3} placeholder="نص الإشعار..." className="mb-2 w-full rounded-xl border border-slate-400/30 bg-transparent p-3 text-sm"/><input value={announcementUrl} onChange={event => setAnnouncementUrl(event.target.value)} placeholder="رابط HTTPS اختياري" className="mb-3 min-h-11 w-full rounded-xl border border-slate-400/30 bg-transparent px-3 text-sm"/><button disabled={announcementBusy || !adminToken || !announcementTitle.trim() || !announcementBody.trim()} onClick={async () => { setAnnouncementBusy(true); setAnnouncementStatus("جارٍ النشر..."); try { const response = await fetch("/api/admin/announcements", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + adminToken }, body: JSON.stringify({ title: announcementTitle, body: announcementBody, url: announcementUrl || undefined }) }); const result = await response.json(); if (!response.ok) throw new Error(response.status === 401 ? "مفتاح الإدارة غير صحيح أو لم يُضبط بعد." : (result.error || "تعذّر نشر الإشعار.")); setAnnouncementTitle(""); setAnnouncementBody(""); setAnnouncementUrl(""); setAnnouncementStatus("تم نشر الإعلان في مركز الإشعارات."); } catch (error) { setAnnouncementStatus(error.message || "تعذّر نشر الإعلان."); } finally { setAnnouncementBusy(false); } }} className="min-h-11 w-full rounded-xl bg-violet-600 px-4 text-sm font-extrabold text-white disabled:opacity-40">{announcementBusy ? "جارٍ الإرسال..." : "نشر الإشعار"}</button>{announcementStatus && <p role="status" className="mt-3 text-xs leading-6 opacity-75">{announcementStatus}</p>}</section>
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
