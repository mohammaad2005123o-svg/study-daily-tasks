import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import './navigation-drawer.css';
import { shouldCloseRtlDrawer, shouldOpenRtlDrawer } from './drawer-gesture.js';
import {
  BookOpen, Bell, ChevronLeft, DownloadCloud,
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
  const [isMounted, setIsMounted] = useState(open);
  const gestureRef = useRef(null);
  const panelRef = useRef(null);
  const returnFocusRef = useRef(null);
  const suppressClickRef = useRef(false);
  const widthRef = useRef(360);

  useEffect(() => {
    if (open) {
      setIsMounted(true);
      return undefined;
    }
    if (!isMounted) return undefined;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const exitTimer = window.setTimeout(() => setIsMounted(false), reducedMotion ? 0 : 430);
    return () => window.clearTimeout(exitTimer);
  }, [open, isMounted]);

  useEffect(() => {
    widthRef.current = Math.min(370, Math.round((window.innerWidth || 400) * 0.88));
  }, [open, active]);

  useEffect(() => {
    if (!active) return undefined;
    const onPointerDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!open) {
        if (target?.closest('input,textarea,select,[contenteditable="true"],[data-no-drawer-swipe],[data-drawer-panel],.sdt-v2-scope-rail,[data-horizontal-scroll]')) return;
        gestureRef.current = { mode: 'open', x: event.clientX, y: event.clientY, axis: null, pointerId: event.pointerId, startedAt: Date.now() };
        setEdgeDragging(false);
        setDragX(0);
        return;
      }
      if (target?.closest('[data-drawer-panel]')) {
        gestureRef.current = { mode: 'close', x: event.clientX, y: event.clientY, axis: null, pointerId: event.pointerId, startedAt: Date.now() };
      }
    };

    const onPointerMove = (event) => {
      const g = gestureRef.current;
      if (!g || (g.pointerId != null && event.pointerId !== g.pointerId)) return;
      const dx = event.clientX - g.x;
      const dy = event.clientY - g.y;
      if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 7) g.axis = Math.abs(dx) > Math.abs(dy) * 1.12 ? 'horizontal' : 'vertical';
      if (g.axis !== 'horizontal') return;
      event.preventDefault?.();
      if (g.mode === 'open' && dx < 0) {
        setEdgeDragging(true);
        setDragX(Math.max(-widthRef.current, Math.min(0, dx)));
      } else if (g.mode === 'close' && dx > 0) {
        setDragX(Math.max(0, Math.min(widthRef.current, dx)));
      }
    };

    const onPointerUp = (event) => {
      const g = gestureRef.current;
      if (!g || (g.pointerId != null && event.pointerId !== g.pointerId)) return;
      const dx = event.clientX - g.x;
      const dy = event.clientY - g.y;
      const horizontal = g.axis === 'horizontal' || Math.abs(dx) > Math.abs(dy) * 1.12;
      const threshold = Math.max(48, Math.min(64, widthRef.current * 0.16));
      const elapsed = Math.max(1, Date.now() - g.startedAt);
      const velocity = dx / elapsed;
      const shouldOpen = horizontal && g.mode === 'open' && shouldOpenRtlDrawer(dx, dy, threshold, velocity);
      const shouldClose = horizontal && g.mode === 'close' && shouldCloseRtlDrawer(dx, dy, Math.max(58, widthRef.current * 0.18));
      if (shouldOpen) {
        suppressClickRef.current = true;
        onOpenChange(true);
      } else if (shouldClose) {
        suppressClickRef.current = true;
        onOpenChange(false);
      }
      gestureRef.current = null;
      setEdgeDragging(false);
      setDragX(0);
      if (suppressClickRef.current) window.setTimeout(() => { suppressClickRef.current = false; }, 350);
    };

    const onClickCapture = (event) => {
      if (!suppressClickRef.current) return;
      suppressClickRef.current = false;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation?.();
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
    window.addEventListener('click', onClickCapture, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointermove', onPointerMove, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('pointercancel', onPointerCancel, true);
      window.removeEventListener('click', onClickCapture, true);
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

  const visible = isMounted || open || edgeDragging;
  if (!visible) return null;

  const width = widthRef.current;
  const panelTransform = open || edgeDragging ? `translate3d(${dragX}px,0,0) scale(1)` : `translate3d(calc(100% + ${dragX}px),0,0) scale(.985)`;
  const close = () => {
    if (suppressClickRef.current) return;
    onOpenChange(false);
  };
  const navigate = (section) => {
    onOpenChange(false);
    onNavigate?.(section);
  };

  const items = [
    { label: 'الرئيسية', description: 'العودة إلى الواجهة الرئيسية', icon: LayoutDashboard, action: () => navigate('home') },
    { label: 'المكتبة الصيدلانية', description: 'المواد والمراجع والأسئلة', icon: BookOpen, action: () => navigate('pharmacy') },
    { label: 'مركز الإشعارات', description: Number(unreadNotificationCount) > 0 ? `${unreadNotificationCount} إشعارات غير مقروءة` : 'التنبيهات والرسائل', icon: Bell, hasUnread: Number(unreadNotificationCount) > 0, action: () => { onOpenChange(false); onNotifications?.(); } },
    { label: 'التحديثات', description: hasUpdate ? 'يتوفر تحديث جديد' : 'التحقق من إصدار التطبيق', icon: DownloadCloud, hasUnread: !!hasUpdate, action: () => { onOpenChange(false); onUpdates?.(); } },
    { label: 'الإعدادات والتخصيص', description: 'المظهر والأصوات والتفضيلات', icon: Settings, action: () => { onOpenChange(false); onSettings?.(); } },
  ];

  return (
    <div className="sdt-drawer-layer" dir="rtl" data-no-pull-refresh>
      <button type="button" className="sdt-drawer-backdrop" aria-label="إغلاق القائمة الجانبية" onClick={close} />
      <aside
        ref={panelRef}
        tabIndex={-1}
        data-drawer-panel
        role="dialog"
        aria-modal="true"
        aria-label="القائمة الرئيسية"
        className={`sdt-home-drawer ${darkMode ? 'sdt-home-drawer-dark' : 'sdt-home-drawer-light'}`}
        style={{ width: `min(88vw, 370px)`, transform: panelTransform, opacity: open || edgeDragging ? 1 : 0, transition: gestureRef.current?.axis === 'horizontal' ? 'none' : `transform ${open ? 'var(--motion-drawer-enter-duration)' : 'var(--motion-drawer-exit-duration)'} var(--motion-drawer-ease), opacity ${open ? 'var(--motion-drawer-opacity-enter-duration)' : 'var(--motion-drawer-opacity-exit-duration)'} ${open ? 'var(--motion-drawer-ease)' : 'var(--motion-modal-exit-ease)'}` }}
      >
        <header className="sdt-drawer-header">
          <div className="sdt-drawer-brand">
            <span className="sdt-drawer-brand-mark" aria-hidden="true"><BookOpen className="h-6 w-6" /></span>
            <div className="min-w-0">
              <p className="sdt-drawer-eyebrow">PHARMA PLUS</p>
              <h2>القائمة الرئيسية</h2>
              <p className="sdt-drawer-subtitle">كل أدواتك في مساحة واحدة</p>
            </div>
          </div>
          <button type="button" onClick={close} className="sdt-drawer-close" aria-label="إغلاق القائمة">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="sdt-drawer-section-label">التنقل والخدمات</div>
        <motion.nav className="sdt-drawer-nav" aria-label="روابط القائمة الرئيسية" initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.045, delayChildren: 0.06 } } }}>
          {items.map(({ label, description, icon: Icon, action, hasUnread }, index) => (
            <motion.button key={label} type="button" aria-label={hasUnread ? (label === 'مركز الإشعارات' ? `${label}، ${unreadNotificationCount} إشعار غير مقروء` : `${label}، يتوفر تحديث`) : label} onClick={action} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24, delay: index * 0.045, ease: [0.16, 1, 0.3, 1] }} whileTap={{ scale: 0.96 }} style={{ '--drawer-index': index }} className="sdt-drawer-link">
              <span className="sdt-drawer-link-icon"><Icon className="h-5 w-5" /></span>
              <span className="sdt-drawer-link-copy"><strong>{label}</strong><small>{description}</small></span>
              {hasUnread && <span className="sdt-unread-dot" aria-hidden="true" />}
              <ChevronLeft className="sdt-drawer-chevron" aria-hidden="true" />
            </motion.button>
          ))}
        </motion.nav>
        <footer className="sdt-drawer-footer">
          <span className="sdt-drawer-footer-symbol" aria-hidden="true">⚕</span>
          <div>
            <strong>نبض الصيدلة</strong>
            <p>اسحب القائمة إلى اليمين لإغلاقها</p>
          </div>
        </footer>
      </aside>
    </div>
  );
}
