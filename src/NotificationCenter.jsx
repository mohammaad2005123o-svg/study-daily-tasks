import React, { useEffect, useMemo, useState } from 'react';
import { SERVER_BASE_URL } from './app-updates.js';

const READ_KEY = 'sdt_announcement_read_ids_v1';
// Hide the pre-reset archive while keeping every announcement published after this release.
const HISTORY_RESET_AT = Date.parse('2026-12-04T12:49:00Z');
const visibleAnnouncements = payload => (Array.isArray(payload?.items) ? payload.items : [])
  .filter(item => Number.isFinite(Date.parse(item.publishedAt || '')) && Date.parse(item.publishedAt) >= HISTORY_RESET_AT);

function readIds() {
  try {
    const value = JSON.parse(localStorage.getItem(READ_KEY) || '[]');
    return Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];
  } catch { return []; }
}

export default function NotificationCenter({ darkMode, onClose }) {
  const [items, setItems] = useState([]);
  const [read, setRead] = useState([]);
  useEffect(() => { try { localStorage.removeItem(READ_KEY); } catch {} }, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch(SERVER_BASE_URL + '/api/announcements', { cache: 'no-store' })
      .then(response => { if (!response.ok) throw new Error('تعذّر تحميل الإشعارات'); return response.json(); })
      .then(payload => { if (active) setItems(visibleAnnouncements(payload)); })
      .catch(() => { if (active) setError('تعذّر الاتصال بمركز الإشعارات. تحقق من الإنترنت ثم أعد المحاولة.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const unread = useMemo(() => items.filter(item => !read.includes(item.id)).length, [items, read]);
  const markRead = id => {
    setRead(previous => {
      const next = [...new Set([...previous, id])].slice(-500);
      try { localStorage.setItem(READ_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const markAllRead = () => {
    const next = [...new Set([...read, ...items.map(item => item.id)])].slice(-500);
    try { localStorage.setItem(READ_KEY, JSON.stringify(next)); } catch {}
    setRead(next);
  };
  const panel = darkMode ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900';
  const muted = darkMode ? 'text-slate-400' : 'text-slate-500';

  return <div className="fixed inset-0 z-[220] flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
    <section dir="rtl" role="dialog" aria-modal="true" aria-labelledby="notification-center-title" onClick={event => event.stopPropagation()} className={`sdt-modal-enter flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-3xl ${panel}`}>
      <header className="flex items-center justify-between gap-3 border-b border-current/10 p-5">
        <div><h2 id="notification-center-title" className="text-lg font-black">مركز الإشعارات</h2><p className={`mt-1 text-xs ${muted}`}>{unread ? `لديك ${unread} إشعار غير مقروء` : 'أنت على اطلاع بكل الإشعارات'}</p></div>
        <button onClick={onClose} aria-label="إغلاق مركز الإشعارات" className="rounded-xl border border-current/15 px-3 py-2 text-sm">إغلاق</button>
      </header>
      <div className="flex items-center justify-between border-b border-current/10 px-5 py-3">
        <span className={`text-xs ${muted}`}>{items.length} إشعار في السجل</span>
        <span className={`text-xs ${muted}`}>سيظهر هنا كل إشعار جديد</span>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {loading && <p className={`py-10 text-center text-sm ${muted}`}>جارٍ تحميل سجل الإشعارات...</p>}
        {!loading && error && <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">{error}<button onClick={() => { setLoading(true); setError(''); fetch(SERVER_BASE_URL + '/api/announcements', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(v => setItems(Array.isArray(v.items) ? v.items : [])).catch(() => setError('تعذّرت إعادة المحاولة.')).finally(() => setLoading(false)); }} className="mt-3 block font-bold text-indigo-500">إعادة المحاولة</button></div>}
        {!loading && !error && items.length === 0 && <div className={`sdt-notification-empty flex flex-col items-center py-14 text-center ${muted}`}><span className={`mb-4 grid h-16 w-16 place-items-center rounded-2xl ${darkMode ? 'bg-indigo-400/10 text-indigo-300' : 'bg-indigo-50 text-indigo-600'}`}><span className="text-3xl">♧</span></span><p className="text-sm font-bold">سجل الإشعارات فارغ</p><p className="mt-2 text-xs">ستظهر الإشعارات الجديدة هنا عند وصولها</p></div>}
        {!loading && !error && items.map(item => {
          const isRead = read.includes(item.id);
          return <article key={item.id} onClick={() => markRead(item.id)} className={`cursor-pointer rounded-2xl border p-4 transition ${isRead ? 'border-current/10 opacity-75' : 'border-indigo-400/40 bg-indigo-500/5'}`}>
            <div className="flex items-start justify-between gap-3"><h3 className="text-sm font-extrabold">{item.title || 'إشعار جديد'}</h3><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${isRead ? 'bg-slate-500/10' : 'bg-indigo-500/15 text-indigo-500'}`}>{isRead ? 'مقروء' : 'جديد'}</span></div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 opacity-85">{item.body}</p>
            <p className={`mt-3 text-[10px] ${muted}`}>{item.dateLabel || (item.publishedAt ? new Date(item.publishedAt).toLocaleString('ar') : '')}</p>
          </article>;
        })}
      </div>
    </section>
  </div>;
}
