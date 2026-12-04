import React from 'react';
import { Capacitor } from '@capacitor/core';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// Render a readable recovery screen instead of leaving the WebView completely blank
// if a future runtime error occurs inside the application tree.
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Application render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main dir="rtl" style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          background: '#f8fafc',
          color: '#0f172a',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center'
        }}>
          <section style={{ maxWidth: '420px' }}>
            <div style={{ fontSize: '44px', marginBottom: '12px' }}>⚠️</div>
            <h1 style={{ fontSize: '22px', margin: '0 0 10px' }}>تعذّر عرض التطبيق</h1>
            <p style={{ lineHeight: 1.8, color: '#475569' }}>
              حدث خطأ غير متوقع أثناء تشغيل الواجهة. يمكنك إعادة تحميل التطبيق والمحاولة مجدداً.
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                minHeight: '48px',
                padding: '0 22px',
                border: 0,
                borderRadius: '12px',
                background: '#4f46e5',
                color: '#fff',
                fontSize: '16px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              إعادة المحاولة
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </React.StrictMode>
  );
} else {
  document.body.innerHTML = '<main dir="rtl" style="padding:24px;font-family:system-ui">تعذّر العثور على عنصر تشغيل التطبيق.</main>';
}

// Keep the PWA offline cache on the web, but do not install a Service Worker
// inside the packaged Capacitor WebView. Native builds ship versioned local
// assets and must not be intercepted by a stale web cache after an APK update.
if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Service worker registration failed:', error);
    });
  });
}
