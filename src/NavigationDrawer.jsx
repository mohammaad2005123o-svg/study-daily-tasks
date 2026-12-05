import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import './navigation-drawer.css';
import { shouldCloseRtlDrawer, shouldOpenRtlDrawer } from './drawer-gesture.js';
import {
  BookOpen, Bell, ChevronLeft, DownloadCloud,
  LayoutDashboard, Settings, X
} from 'lucide-react';

/**
 * RTL drawer with right-half-open and drag-to-close gestures.
 * In RTL the drawer is anchored to the right: swipe left from the right half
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
  reducedMotion = false,
}) {
  const [edgeDragging, setEdgeDragging] = useState(false);
  const [gestureActive, setGestureActive] = useState(false);
  const [isMounted, setIsMounted] = useState(open);
  const gestureRef = useRef(null);
  const panelRef = useRef(null);
  const returnFocusRef = useRef(null);
  const suppressClickRef = useRef(false);
  const widthRef = useRef(360);
  const panelX = useMotionValue(open ? 0 : 360);
  const panelOpacity = useMotionValue(open ? 1 : 0);

  useEffect(() => {
    if (open) {
      setIsMounted(true);
      return undefined;
    }
    if (!isMounted) return undefined;
    const reduceMotion = reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const exitTimer = window.setTimeout(() => setIsMounted(false), (reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) ? 0 : 270);
    return () => window.clearTimeout(exitTimer);
  }, [open, isMounted, reducedMotion]);

  useEffect(() => {
    const updateWidth = () => {
      widthRef.current = Math.min(370, Math.round((window.innerWidth || 400) * 0.88));
      if (!open && !gestureRef.current) panelX.set(widthRef.current);
    };
    updateWidth();
    window.addEventListener('resize', updateWidth, { passive: true });
    return () => window.removeEventListener('resize', updateWidth);
  }, [open, active, panelX]);

  useEffect(() => {
    const shouldReduceMotion = reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const duration = shouldReduceMotion ? 0.01 : 0.24;
    const xControls = animate(panelX, open ? 0 : widthRef.current, { duration, ease: open ? [0.16, 1, 0.3, 1] : [0.4, 0, 1, 1] });
    const opacityControls = animate(panelOpacity, open ? 1 : 0, { duration: shouldReduceMotion ? 0.01 : 0.18, ease: 'linear' });
    return () => { xControls.stop(); opacityControls.stop(); };
  }, [open, panelX, panelOpacity, reducedMotion]);

  useEffect(() => {
    if (!active) return undefined;
    const settlePanel = (targetX, targetOpacity, releaseEdge = false) => {
      const shouldReduceMotion = reducedMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const xControls = animate(panelX, targetX, { duration: shouldReduceMotion ? 0.01 : 0.18, ease: [0.16, 1, 0.3, 1] });
      animate(panelOpacity, targetOpacity, { duration: shouldReduceMotion ? 0.01 : 0.14, ease: 'linear' });
      if (releaseEdge) xControls.then(() => { if (!gestureRef.current && !open) setEdgeDragging(false); });
    };

    const onPointerDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!open) {
        // In RTL, only a deliberate gesture beginning in the right screen half
        // may open the drawer. Ignore interactive controls so taps and drags
        // on buttons, links and form controls retain their native behavior.
        const rightHalfStart = (window.innerWidth || 360) * 0.5;
        if (event.clientX < rightHalfStart) return;
        if (target?.closest('button,a,input,textarea,select,label,[role="button"],[role="link"],[role="switch"],[role="checkbox"],[role="radio"],[contenteditable="true"],[data-no-drawer-swipe],[data-drawer-panel],.sdt-v2-scope-rail,[data-horizontal-scroll]')) return;
        gestureRef.current = { mode: 'open', x: event.clientX, y: event.clientY, axis: null, pointerId: event.pointerId, startedAt: Date.now(), activated: false };
        panelX.stop(); panelOpacity.stop();
        panelX.set(widthRef.current); panelOpacity.set(0);
        return;
      }
      if (target?.closest('[data-drawer-panel]')) {
        gestureRef.current = { mode: 'close', x: event.clientX, y: event.clientY, axis: null, pointerId: event.pointerId, startedAt: Date.now(), activated: false };
        panelX.stop(); panelOpacity.stop();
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
      if (!g.activated) {
        g.activated = true;
        setGestureActive(true);
        if (g.mode === 'open') setEdgeDragging(true);
      }
      if (g.mode === 'open') {
        const nextX = Math.max(0, Math.min(widthRef.current, widthRef.current + Math.min(0, dx)));
        panelX.set(nextX);
        panelOpacity.set(Math.min(1, Math.abs(dx) / 28));
      } else {
        const nextX = Math.max(0, Math.min(widthRef.current, Math.max(0, dx)));
        panelX.set(nextX);
        panelOpacity.set(Math.max(0, 1 - nextX / Math.max(1, widthRef.current)));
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
      gestureRef.current = null;
      setGestureActive(false);
      if (shouldOpen) {
        suppressClickRef.current = true;
        setEdgeDragging(false);
        onOpenChange(true);
      } else if (shouldClose) {
        suppressClickRef.current = true;
        onOpenChange(false);
      } else if (g.activated) {
        settlePanel(g.mode === 'open' ? widthRef.current : 0, g.mode === 'open' ? 0 : 1, g.mode === 'open');
      }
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
      const g = gestureRef.current;
      gestureRef.current = null;
      setGestureActive(false);
      if (g?.activated) settlePanel(g.mode === 'open' ? widthRef.current : 0, g.mode === 'open' ? 0 : 1, g.mode === 'open');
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
  }, [active, open, onOpenChange, panelX, panelOpacity, reducedMotion]);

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
      <motion.aside
        ref={panelRef}
        tabIndex={-1}
        data-drawer-panel
        role="dialog"
        aria-modal="true"
        aria-label="القائمة الرئيسية"
        className={`sdt-home-drawer ${darkMode ? 'sdt-home-drawer-dark' : 'sdt-home-drawer-light'} ${gestureActive ? 'is-dragging' : ''}`}
        initial={false}
        style={{ x: panelX, opacity: panelOpacity, width }}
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
        <nav className="sdt-drawer-nav" aria-label="روابط القائمة الرئيسية">
          {items.map(({ label, description, icon: Icon, action, hasUnread }, index) => (
            <button key={label} type="button" aria-label={hasUnread ? (label === 'مركز الإشعارات' ? `${label}، ${unreadNotificationCount} إشعار غير مقروء` : `${label}، يتوفر تحديث`) : label} onClick={action} className="sdt-drawer-link">
              <span className="sdt-drawer-link-icon"><Icon className="h-5 w-5" /></span>
              <span className="sdt-drawer-link-copy"><strong>{label}</strong><small>{description}</small></span>
              {hasUnread && <span className="sdt-unread-dot" aria-hidden="true" />}
              <ChevronLeft className="sdt-drawer-chevron" aria-hidden="true" />
            </button>
          ))}
        </nav>
        <footer className="sdt-drawer-footer">
          <span className="sdt-drawer-footer-symbol" aria-hidden="true">⚕</span>
          <div>
            <strong>نبض الصيدلة</strong>
            <p>اسحب القائمة إلى اليمين لإغلاقها</p>
          </div>
        </footer>
      </motion.aside>
    </div>
  );
}
