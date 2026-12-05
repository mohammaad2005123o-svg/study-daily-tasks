import React, { useEffect, useRef, useState } from 'react';
import './navigation-drawer.css';
import { shouldCloseRtlDrawer, shouldOpenRtlDrawer } from './drawer-gesture.js';
import {
  BookOpen, Bell, CheckSquare, ChevronLeft, DownloadCloud,
  LayoutDashboard, Settings, X
} from 'lucide-react';

/**
 * RTL drawer with real edge-open and drag-to-close gestures.
 * In RTL the drawer is anchored to the right: swipe left from the right edge
 * to open, and swipe right on the panel to close.
 */
export default function NavigationDrawer({
  open,
  onOpenChange,
  active = true,
  darkMode,
  onNavigate,
  onNotifications,
  onUpdates,
  onSettings,
  unreadNotificationCount = 0,
  hasUpdate = false,
}) {
  const [dragX, setDragX] = useState(0);
  const [edgeDragging, setEdgeDragging] = useState(false);
  const gestureRef = useRef(null);
  const panelRef = useRef(null);
  const returnFocusRef = useRef(null);
  const suppressClickRef = useRef(false);
  const widthRef = useRef(360);

  useEffect(() => {
    widthRef.current = Math.min(370, Math.round((window.innerWidth || 400) * 0.88));
  }, [open, active]);

  useEffect(() => {
    if (!active) return undefined;
    const onPointerDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const x = event.clientX;
      const y = event.clientY;
      const target = event.target instanceof Element ? event.target : null;

      if (!open) {
        // Right-edge gesture is reserved for opening the RTL navigation drawer.
        if (x >= (window.innerWidth - 24)) {
          gestureRef.current = { mode: 'open', x, y, lastX: x, axis: null, pointerId: event.pointerId };
          setEdgeDragging(false);
          setDragX(0);
        }
        return;
      }

      if (target?.closest('[data-drawer-panel]')) {
        gestureRef.current = { mode: 'close', x, y, lastX: x, axis: null, pointerId: event.pointerId };
      }
    };

    const onPointerMove = (event) => {
      const g = gestureRef.current;
      if (!g || (g.pointerId != null && event.pointerId !== g.pointerId)) return;
      const dx = event.clientX - g.x;
      const dy = event.clientY - g.y;
      if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
        g.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'horizontal' : 'vertical';
      }
      if (g.axis !== 'horizontal') return;
      event.preventDefault?.();
      g.lastX = event.clientX;
      if (g.mode === 'open') {
        setEdgeDragging(true);
        setDragX(Math.max(-widthRef.current, Math.min(0, dx)));
      }
      else setDragX(Math.max(0, Math.min(widthRef.current, dx)));
    };

    const onPointerUp = (event) => {
      const g = gestureRef.current;
      if (!g || (g.pointerId != null && event.pointerId !== g.pointerId)) return;
      const dx = event.clientX - g.x;
      const dy = event.clientY - g.y;
      const horizontal = g.axis === 'horizontal' || Math.abs(dx) > Math.abs(dy) * 1.2;
      const threshold = Math.max(64, widthRef.current * 0.22);
      if (horizontal && g.mode === 'open' && shouldOpenRtlDrawer(dx, dy, threshold)) {
        onOpenChange(true);
        suppressClickRef.current = true;
      } else if (horizontal && g.mode === 'close' && shouldCloseRtlDrawer(dx, dy, threshold)) {
        onOpenChange(false);
        suppressClickRef.current = true;
      }
      gestureRef.current = null;
      setEdgeDragging(false);
      setDragX(0);
      if (suppressClickRef.current) {
        window.setTimeout(() => { suppressClickRef.current = false; }, 80);
      }
    };

    const onPointerCancel = () => {
      gestureRef.current = null;
      setEdgeDragging(false);
      setDragX(0);
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointermove', onPointerMove, { capture: true, passive: false });
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerCancel, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerCancel, true);
    };
  }, [active, open, onOpenChange]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    returnFocusRef.current = document.activeElement;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onOpenChange(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = panelRef.current?.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      returnFocusRef.current?.focus?.();
    };
  }, [open, onOpenChange]);

  const visible = open || edgeDragging;
  if (!visible) return null;

  const width = widthRef.current;
  const panelTransform = open ? `translate3d(${dragX}px,0,0)` : `translate3d(calc(100% + ${dragX}px),0,0)`;
  const backdropOpacity = open
    ? Math.max(0.12, 0.58 * (1 - dragX / Math.max(width, 1)))
    : Math.max(0, Math.min(0.58, Math.abs(dragX) / Math.max(width, 1) * 0.58));

  const close = () => {
    if (suppressClickRef.current) return;
    onOpenChange(false);
  };
  const navigate = (section) => {
    onOpenChange(false);
    onNavigate?.(section);
  };

  const items = [
    { label: 'الرئيسية', icon: LayoutDashboard, action: () => navigate('home') },
    { label: 'المهام والتركيز', icon: CheckSquare, action: () => navigate('tasks') },
    { label: 'المكتبة الصيدلانية', icon: BookOpen, action: () => navigate('pharmacy') },
    { label: 'مركز الإشعارات', icon: Bell, hasUnread: Number(unreadNotificationCount) > 0, action: () => { onOpenChange(false); onNotifications?.(); } },
    { label: 'التحديثات', icon: DownloadCloud, hasUnread: !!hasUpdate, action: () => { onOpenChange(false); onUpdates?.(); } },
    { label: 'الإعدادات والتخصيص', icon: Settings, action: () => { onOpenChange(false); onSettings?.(); } },
  ];

  return (
    <div className="sdt-drawer-layer" dir="rtl" data-no-pull-refresh>
      <button
        type="button"
        className="sdt-drawer-backdrop"
        style={{ opacity: backdropOpacity }}
        aria-label="إغلاق القائمة الجانبية"
        onClick={close}
      />
      <aside
        ref={panelRef}
        tabIndex={-1}
        data-drawer-panel
        role="dialog"
        aria-modal="true"
        aria-label="القائمة الرئيسية"
        className={`sdt-home-drawer ${darkMode ? 'sdt-home-drawer-dark' : 'sdt-home-drawer-light'}`}
        style={{ width: `min(88vw, 370px)`, transform: panelTransform, transition: gestureRef.current?.axis === 'horizontal' ? 'none' : 'transform 260ms cubic-bezier(.2,.8,.2,1)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold tracking-[.22em] text-indigo-500">PHARMA PLUS</p>
            <h2 className="mt-1 text-xl font-black">لوحة التحكم</h2>
            <p className="mt-1 text-xs opacity-65">وصول منظم إلى أدواتك الأساسية</p>
          </div>
          <button type="button" onClick={() => onOpenChange(false)} className="grid h-10 w-10 place-items-center rounded-xl border border-current/10" aria-label="إغلاق القائمة">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-7 space-y-2">
          {items.map(({ label, icon: Icon, action, hasUnread }, index) => (
            <button key={label} type="button" aria-label={hasUnread ? (label === 'مركز الإشعارات' ? `${label}، ${unreadNotificationCount} إشعار غير مقروء` : `${label}، يتوفر تحديث حقيقي`) : label} onClick={action} style={{ '--drawer-index': index }} className="sdt-drawer-link">
              <Icon className="h-5 w-5" />
              <span>{label}</span>
              {hasUnread && <span className="sdt-unread-dot" aria-hidden="true" />}
              <ChevronLeft className="mr-auto h-4 w-4 opacity-50" />
            </button>
          ))}
        </div>
        <div className="mt-auto rounded-2xl border border-indigo-500/15 bg-indigo-500/5 p-4">
          <p className="text-xs font-bold">Pharma Plus</p>
          <p className="mt-1 text-[11px] leading-6 opacity-65">المهام، التركيز، المواد، ومكتبة الصيدلة في مكان واحد.</p>
          <p className="mt-3 text-[10px] opacity-45">اسحب القائمة إلى اليمين لإغلاقها</p>
        </div>
      </aside>
    </div>
  );
}
