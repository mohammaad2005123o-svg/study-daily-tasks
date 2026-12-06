import React, { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react';
import { animate, motion, MotionConfig, useMotionValue } from 'motion/react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
const AppSettings = lazy(() => import('./AppSettings.jsx'));
import { readAppPreferences, normalizeAppPreferences, writeAppPreferences, resolveThemeMode } from './app-preferences.js';
import { DownloadCloud, RefreshCw, Menu } from 'lucide-react';
import { checkRemoteUpdate, checkLatestApkUpdate, notifyUpdaterReady, scheduleRemoteUpdate, getApkInstallPermission, requestApkInstallPermission, SERVER_BASE_URL } from './app-updates.js';
import { fetchUnreadNotificationCount } from './notification-state.js';
const PharmacyHub = lazy(() => import('./PharmacyHub.jsx'));
import NavigationDrawer from './NavigationDrawer.jsx';
import TaskEditor from './TaskEditor.jsx';
import FocusWorkspace from './FocusWorkspace.jsx';
import TaskScreen from './TaskScreen.jsx';
import './workspace-v2.css';
import { getTasksForView } from './task-view.js';
import { getElapsedSeconds } from './timer-utils.js';
import { createSingleFlight } from './single-flight.js';
import { readLockScreenTimerState, startLockScreenTimer, stopLockScreenTimer } from './timer-lockscreen.js';
const NotificationCenter = lazy(() => import('./NotificationCenter.jsx'));
import { playStudySound, playClockTick, unlockStudyAudio, stopStudySound, requestStudyNotificationPermission, initializeRemotePushNotifications, scheduleTimerNotification, cancelTimerNotification, scheduleDailyReminder, cancelDailyReminder, showStudyNotification, DEFAULT_SOUND_CHOICES } from './study-notifications.js';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BookOpen,
  Bell,
  MessageCircle,
  Plus,
  Search,
  Sun,
  Moon,
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Trash2,
  Edit3,
  Play,
  Pause,
  RotateCcw,
  Timer,
  Flame,
  Filter,
  X,
  Check,
  Sparkles,
  FileText,
  Settings,
  Coffee,
  Target,
  AlertCircle,
} from 'lucide-react';

// ==========================================
// 1. تهيئة Firebase (خارج المكون الرئيسي)
// ==========================================
let app = null;
let auth = null;
let db = null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'study-daily-tasks-app';

try {
  // Keep compatibility with the hosted runtime injection, while supporting
  // standard Vite environment variables for Vercel and Android builds.
  const injectedFirebaseConfig =
    typeof __firebase_config !== 'undefined' && __firebase_config
      ? JSON.parse(__firebase_config)
      : null;
  const envFirebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  };
  const hasRequiredFirebaseConfig = [
    'apiKey',
    'authDomain',
    'projectId',
    'messagingSenderId',
    'appId',
  ].every((key) => typeof envFirebaseConfig[key] === 'string' && envFirebaseConfig[key].trim());

  const firebaseConfig = injectedFirebaseConfig || (hasRequiredFirebaseConfig ? envFirebaseConfig : null);
  if (firebaseConfig) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } else {
    console.info('Firebase Web config is not set; continuing in local-only mode.');
  }
} catch (err) {
  console.error('Firebase initialization error:', err);
}

// Authentication is shared by the home screen, pharmacy library and tasks.
// A single in-flight initializer prevents duplicate sign-ins during startup.
let firebaseAuthInitializationPromise = null;
function ensureFirebaseAuthenticated() {
  if (!auth) return Promise.resolve(null);
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  if (!firebaseAuthInitializationPromise) {
    firebaseAuthInitializationPromise = (async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
      return auth.currentUser;
    })().finally(() => {
      firebaseAuthInitializationPromise = null;
    });
  }
  return firebaseAuthInitializationPromise;
}

// ==========================================
// 2. الثوابت والبيانات الافتراضية
// ==========================================
const DEFAULT_SUBJECTS = [
  { id: 'math', name: 'رياضيات', color: '#3b82f6' },
  { id: 'physics', name: 'فيزياء', color: '#8b5cf6' },
  { id: 'arabic', name: 'لغة عربية', color: '#10b981' },
  { id: 'programming', name: 'برمجة', color: '#f59e0b' },
  { id: 'english', name: 'لغة إنجليزية', color: '#ec4899' },
  { id: 'chemistry', name: 'كيمياء', color: '#06b6d4' },
];

const ACTIVITY_PRESETS = [
  { id: 'activity_study', name: 'دراسة', color: '#6366f1' },
  { id: 'activity_visit', name: 'زيارة', color: '#0ea5e9' },
  { id: 'activity_podcast', name: 'حضور بودكاست', color: '#8b5cf6' },
  { id: 'activity_review', name: 'مراجعة', color: '#10b981' },
  { id: 'activity_reading', name: 'قراءة', color: '#f59e0b' },
  { id: 'activity_lecture', name: 'مشاهدة محاضرة', color: '#ec4899' },
  { id: 'activity_exercise', name: 'تدريب', color: '#14b8a6' },
  { id: 'activity_project', name: 'مشروع', color: '#f97316' },
  { id: 'activity_appointment', name: 'موعد', color: '#64748b' },
  { id: 'activity_other', name: 'نشاط آخر', color: '#78716c' },
];

const SUBJECT_COLOR_PALETTE = [
  '#3b82f6',
  '#8b5cf6',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#ef4444',
  '#6366f1',
  '#14b8a6',
  '#f97316',
];

const PRIORITIES = {
  high: {
    label: 'عالية',
    badgeLight: 'bg-rose-100 text-rose-700 border-rose-200',
    badgeDark: 'bg-rose-950/60 text-rose-300 border-rose-800/60',
    dot: 'bg-rose-500',
    weight: 3,
  },
  medium: {
    label: 'متوسطة',
    badgeLight: 'bg-amber-100 text-amber-700 border-amber-200',
    badgeDark: 'bg-amber-950/60 text-amber-300 border-amber-800/60',
    dot: 'bg-amber-500',
    weight: 2,
  },
  low: {
    label: 'منخفضة',
    badgeLight: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    badgeDark: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60',
    dot: 'bg-emerald-500',
    weight: 1,
  },
};

// تنسيق التاريخ بصيغة YYYY-MM-DD
function formatDateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// عرض التاريخ بشكل جميل باللغة العربية
function formatArabicDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    numberingSystem: 'latn',
  }).format(dateObj);
}

// تنسيق الدقائق إلى ساعات ودقائق بالعربية
function formatMinutesArabic(totalMinutes) {
  const mins = Math.max(0, Math.round(totalMinutes || 0));
  if (mins === 0) return '0 دقيقة';
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours === 0) return `${rem} دقيقة`;
  if (rem === 0) return `${hours} ${hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتان' : 'ساعات'}`;
  return `${hours} س و ${rem} د`;
}

// ==========================================
// 3. المكون الرئيسي للتطبيق
// ==========================================
function readLocalData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function TasksApp({ darkMode, setDarkMode, onBack, soundChoices, soundEnabled, setSoundEnabled, clockSoundEnabled, clockSoundVolume, clockSoundMode }) {
  // حالة المصادقة والمستخدم
  const [tasksView, setTasksView] = useState('tasks');
  const workspaceX = useMotionValue(0);
  const workspaceSwipeRef = useRef(null);
  const workspaceTransitionRef = useRef(false);
  const studyLogSingleFlightRef = useRef(null);
  if (!studyLogSingleFlightRef.current) studyLogSingleFlightRef.current = createSingleFlight();
  const tasksViewRef = useRef(tasksView);
  tasksViewRef.current = tasksView;

  // One compositor transform handles finger tracking, exit and entry.
  const switchTasksView = (nextView, direction = (nextView === 'focus' ? -1 : 1)) => {
    if (nextView === tasksViewRef.current || workspaceTransitionRef.current) return;
    workspaceTransitionRef.current = true;
    const sign = direction < 0 ? -1 : 1;
    const reduceMotion = document.documentElement?.classList.contains('sdt-reduce-motion') || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduceMotion) {
      tasksViewRef.current = nextView;
      setTasksView(nextView);
      workspaceX.set(0);
      workspaceTransitionRef.current = false;
      if (nextView === 'focus' && timerDeadlineRef.current) setSecondsLeft(Math.max(0, Math.ceil((timerDeadlineRef.current - Date.now()) / 1000)));
      return;
    }
    const width = Math.max(320, document.documentElement?.clientWidth || window.innerWidth || 360);
    if (nextView === 'focus' && timerDeadlineRef.current) {
      setSecondsLeft(Math.max(0, Math.ceil((timerDeadlineRef.current - Date.now()) / 1000)));
    }
    const exit = animate(workspaceX, sign * width, { type: 'spring', stiffness: 430, damping: 43, mass: 0.82 });
    exit.then(() => {
      tasksViewRef.current = nextView;
      setTasksView(nextView);
      workspaceX.set(-sign * width * 0.18);
      const enter = animate(workspaceX, 0, { type: 'spring', stiffness: 370, damping: 39, mass: 0.82 });
      enter.then(() => { workspaceTransitionRef.current = false; });
    });
  };

  const handleTasksPointerDown = event => {
    if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0) || workspaceTransitionRef.current) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('button,a,input,textarea,select,[role="button"],[role="dialog"],[contenteditable="true"],[data-no-workspace-swipe],[data-horizontal-scroll]')) return;
    // The right half is reserved for the RTL drawer; workspace paging owns only the left half.
    if (event.clientX >= (window.innerWidth || 360) * 0.5) return;
    workspaceSwipeRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastTime: event.timeStamp, velocityX: 0, axis: null, active: false };
  };

  const handleTasksPointerMove = event => {
    const gesture = workspaceSwipeRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const dx = event.clientX - gesture.startX;
    const dy = event.clientY - gesture.startY;
    if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 8) {
      gesture.axis = Math.abs(dx) > Math.abs(dy) * 1.12 ? 'horizontal' : 'vertical';
    }
    if (gesture.axis !== 'horizontal') return;
    if (!gesture.active) {
      gesture.active = true;
      event.currentTarget.classList.add('is-workspace-dragging');
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
    }
    event.preventDefault();
    const elapsed = Math.max(1, event.timeStamp - gesture.lastTime);
    gesture.velocityX = (event.clientX - gesture.lastX) / elapsed * 1000;
    gesture.lastX = event.clientX;
    gesture.lastTime = event.timeStamp;
    const width = Math.max(320, document.documentElement?.clientWidth || window.innerWidth || 360);
    const allowedDirection = tasksViewRef.current === 'tasks' ? -1 : 1;
    const resistedDx = Math.sign(dx) === allowedDirection ? dx : dx * 0.22;
    workspaceX.set(Math.max(-width, Math.min(width, resistedDx)));
  };

  const finishTasksPointerGesture = (event, cancelled = false) => {
    const gesture = workspaceSwipeRef.current;
    if (!gesture || (event?.pointerId != null && gesture.pointerId !== event.pointerId)) return;
    workspaceSwipeRef.current = null;
    event?.currentTarget?.classList.remove('is-workspace-dragging');
    if (!gesture.active) return;
    if (cancelled) { animate(workspaceX, 0, { type: 'spring', stiffness: 500, damping: 43 }); return; }
    const dx = (event?.clientX ?? gesture.lastX) - gesture.startX;
    const width = Math.max(320, document.documentElement?.clientWidth || window.innerWidth || 360);
    const projected = dx + gesture.velocityX * 0.16;
    const direction = (Math.abs(projected) > Math.abs(dx) ? projected : dx) < 0 ? -1 : 1;
    const nextView = direction < 0 ? 'focus' : 'tasks';
    const shouldCommit = Math.abs(dx) > Math.max(68, width * 0.18) || Math.abs(projected) > width * 0.28;
    if (shouldCommit && nextView !== tasksViewRef.current) switchTasksView(nextView, direction);
    else animate(workspaceX, 0, { type: 'spring', stiffness: 500, damping: 43, velocity: gesture.velocityX });
  };
  const handleTasksPointerUp = event => finishTasksPointerGesture(event, false);
  const handleTasksPointerCancel = event => finishTasksPointerGesture(event, true);

  const [taskListMode, setTaskListMode] = useState('day');
  const [taskPresentation, setTaskPresentation] = useState('list');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncError, setSyncError] = useState(null);

  // حالة السمة (فاتح / داكن)
  const [soundProfile, setSoundProfile] = useState(() => localStorage.getItem('sdt_sound_profile') || 'crystal');

  // التاريخ المحدد حالياً
  const [selectedDate, setSelectedDate] = useState(() => formatDateKey(new Date()));

  // البيانات المخزنة من Firebase
  const [tasks, setTasks] = useState(() => readLocalData('sdt_tasks', []));
  const [customSubjects, setCustomSubjects] = useState(() => readLocalData('sdt_subjects', []));
  const [studyLogs, setStudyLogs] = useState(() => readLocalData('sdt_logs', []));
  const [backupTasksReady, setBackupTasksReady] = useState(false);
  const [backupSubjectsReady, setBackupSubjectsReady] = useState(false);
  const [backupLogsReady, setBackupLogsReady] = useState(false);
  const backupAttemptRef = useRef('');

  // Persist local data only after the corresponding state hooks are initialized.
  // Keeping these effects below useState prevents a temporal-dead-zone crash on first render.
  useEffect(() => {
    try { localStorage.setItem('sdt_tasks', JSON.stringify(tasks)); }
    catch (error) { console.error('Could not persist tasks:', error); }
  }, [tasks]);

  useEffect(() => {
    try { localStorage.setItem('sdt_subjects', JSON.stringify(customSubjects)); }
    catch (error) { console.error('Could not persist subjects:', error); }
  }, [customSubjects]);

  useEffect(() => {
    try { localStorage.setItem('sdt_logs', JSON.stringify(studyLogs)); }
    catch (error) { console.error('Could not persist study logs:', error); }
  }, [studyLogs]);

  // الفلاتر والبحث
  const [statusFilter, setStatusFilter] = useState('all'); // all | pending | completed
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // النوافذ المنبثقة (Modals)
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteConfirmTask, setDeleteConfirmTask] = useState(null);
  const [toast, setToast] = useState(null);
  const [taskTitleQuery, setTaskTitleQuery] = useState('');
  const [showTaskTitleSuggestions, setShowTaskTitleSuggestions] = useState(false);
  const [showSubjectSuggestions, setShowSubjectSuggestions] = useState(false);

  // حالة نموذج إضافة/تعديل مهمة
  const [taskForm, setTaskForm] = useState({
    title: '',
    subjectId: 'activity_study',
    subjectName: 'دراسة',
    priority: 'medium',
    estimatedMinutes: 30,
    notes: '',
    date: formatDateKey(new Date()),
  });

  // إضافة مادة مخصصة داخل نموذج المهمة
  const [showNewSubjectInput, setShowNewSubjectInput] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState(SUBJECT_COLOR_PALETTE[0]);

  // حالة مؤقت بومودورو
  const [focusDuration, setFocusDuration] = useState(() => readAppPreferences().focusDuration);
  const [breakDuration, setBreakDuration] = useState(() => readAppPreferences().breakDuration);
  const [timerMode, setTimerMode] = useState(() => readLockScreenTimerState()?.mode || 'focus'); // focus | break
  const [secondsLeft, setSecondsLeft] = useState(() => readLockScreenTimerState()?.remainingSeconds ?? readAppPreferences().focusDuration * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(() => Boolean(readLockScreenTimerState()?.running));
  const [linkedTaskId, setLinkedTaskId] = useState('');
  const [showTimerSettings, setShowTimerSettings] = useState(false);
  useEffect(() => {
    const handleTaskBack = event => {
      if (deleteConfirmTask) { setDeleteConfirmTask(null); event.preventDefault(); return; }
      if (isTaskModalOpen) { setIsTaskModalOpen(false); setEditingTask(null); event.preventDefault(); return; }
      if (showTimerSettings) { setShowTimerSettings(false); event.preventDefault(); }
    };
    window.addEventListener('sdt:back', handleTaskBack);
    return () => window.removeEventListener('sdt:back', handleTaskBack);
  }, [deleteConfirmTask, isTaskModalOpen, showTimerSettings]);
  const [reminderEnabled, setReminderEnabled] = useState(() => localStorage.getItem('sdt_reminder_enabled') === 'true');
  const [reminderTime, setReminderTime] = useState(() => localStorage.getItem('sdt_reminder_time') || '19:00');
  const [notificationPermission, setNotificationPermission] = useState('default');
  const restoredElapsedSeconds = Math.max(
    0,
    (timerMode === 'focus' ? focusDuration : breakDuration) * 60 - secondsLeft
  );
  const sessionElapsedSecondsRef = useRef(restoredElapsedSeconds);
  const sessionRunBaseSecondsRef = useRef(restoredElapsedSeconds);
  const sessionRunStartedAtRef = useRef(0);
  const timerDeadlineRef = useRef(null);

  useEffect(() => { localStorage.setItem('sdt_sound_profile', soundProfile); }, [soundProfile]);
  useEffect(() => { localStorage.setItem('sdt_reminder_enabled', String(reminderEnabled)); }, [reminderEnabled]);
  useEffect(() => { localStorage.setItem('sdt_reminder_time', reminderTime); }, [reminderTime]);
  useEffect(() => { writeAppPreferences({ focusDuration, breakDuration }); }, [focusDuration, breakDuration]);




  useEffect(() => {
    if (!isTimerRunning) {
      cancelTimerNotification().catch((error) => console.warn('Timer notification cancel:', error));
      return;
    }
    scheduleTimerNotification(secondsLeft, timerMode).catch((error) => console.warn('Timer notification schedule:', error));
  }, [isTimerRunning, timerMode, focusDuration, breakDuration, soundChoices.focus, soundChoices.reminder]);

  useEffect(() => {
    if (isTimerRunning) {
      startLockScreenTimer(secondsLeft, timerMode, soundEnabled).catch((error) => console.warn('Native lock-screen timer start:', error));
    } else {
      stopLockScreenTimer().catch((error) => console.warn('Native timer stop:', error));
    }
  }, [isTimerRunning, timerMode]);

  // Foreground mechanical clock follows the actual running timer.
  // Android background/lock-screen audio is not simulated by this foreground loop.
  useEffect(() => {
    if (!isTimerRunning || !soundEnabled || !clockSoundEnabled) return undefined;
    let beat = 0;
    const tickSound = window.setInterval(() => {
      const isTick = beat % 2 === 0;
      beat += 1;
      playClockTick(clockSoundMode, clockSoundVolume, isTick);
    }, 1000);
    return () => window.clearInterval(tickSound);
  }, [isTimerRunning, soundEnabled, clockSoundEnabled, clockSoundVolume, clockSoundMode]);

  useEffect(() => {
    if (!reminderEnabled) return;
    scheduleDailyReminder(reminderTime).catch((error) => console.warn('Daily reminder schedule:', error));
  }, [reminderEnabled, reminderTime, soundChoices.reminder]);

  const enableStudyNotifications = async () => {
    const permission = await requestStudyNotificationPermission();
    setNotificationPermission(permission);
    if (permission !== 'granted') showToast('لم يتم منح إذن الإشعارات. فعّله من إعدادات Android.', 'info');
    else showToast('تم تفعيل الإشعارات الصوتية.', 'success');
  };

  const saveDailyReminder = async () => {
    if (!reminderEnabled) {
      await cancelDailyReminder();
      showToast('تم إيقاف التذكير اليومي.', 'info');
      return;
    }
    const permission = await requestStudyNotificationPermission();
    setNotificationPermission(permission);
    if (permission !== 'granted') return showToast('اسمح بالإشعارات أولاً لتفعيل التذكير.', 'info');
    await scheduleDailyReminder(reminderTime);
    showToast('تم جدولة التذكير اليومي على جهازك.', 'success');
  };

  // إشعار مؤقت (Toast)
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  // دمج المواد الافتراضية والمخصصة
  const allSubjects = useMemo(() => {
    const map = new Map();
    ACTIVITY_PRESETS.forEach((s) => map.set(s.id, s));
    DEFAULT_SUBJECTS.forEach((s) => map.set(s.id, s));
    customSubjects.forEach((s) => map.set(s.id, s));
    return Array.from(map.values());
  }, [customSubjects]);

  const getSubjectById = (id) => {
    return (
      allSubjects.find((s) => s.id === id) || {
        id: 'other',
        name: 'عام',
        color: '#64748b',
      }
    );
  };

  // ==========================================
  // 4. مصادقة Firebase (القاعدة 3)
  // ==========================================
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    ensureFirebaseAuthenticated().catch((err) => {
      console.error('Auth error:', err);
      setSyncError('تعذر الاتصال بخدمة الحفظ السحابي، يمكنك المتابعة محلياً.');
    }).finally(() => setAuthLoading(false));

    return () => unsubscribe();
  }, []);

  // ==========================================
  // 5. جلب البيانات من Firestore (القواعد 1، 2، 3)
  // ==========================================
  useEffect(() => {
    setBackupTasksReady(false);
    setBackupSubjectsReady(false);
    setBackupLogsReady(false);
    if (!user || !db) return;

    const tasksRef = collection(db, 'artifacts', appId, 'users', user.uid, 'tasks');
    const subjectsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'subjects');
    const logsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'studyLogs');

    const unsubTasks = onSnapshot(
      tasksRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTasks(list);
        if (!snapshot.metadata.fromCache) setBackupTasksReady(true);
      },
      (err) => {
        console.error('Tasks listener error:', err);
        setSyncError('حدث خطأ أثناء مزامنة المهام.');
      }
    );

    const unsubSubjects = onSnapshot(
      subjectsRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCustomSubjects(list);
        if (!snapshot.metadata.fromCache) setBackupSubjectsReady(true);
      },
      (err) => {
        console.error('Subjects listener error:', err);
        setSyncError('تعذر مزامنة المواد الدراسية مع السحابة.');
        showToast('فشل تحميل المواد من Firebase.', 'error');
      }
    );

    const unsubLogs = onSnapshot(
      logsRef,
      { includeMetadataChanges: true },
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setStudyLogs(list);
        if (!snapshot.metadata.fromCache) setBackupLogsReady(true);
      },
      (err) => {
        console.error('Study logs listener error:', err);
        setSyncError('تعذر مزامنة سجلات الدراسة مع السحابة.');
        showToast('فشل تحميل سجلات الدراسة من Firebase.', 'error');
      }
    );

    return () => {
      unsubTasks();
      unsubSubjects();
      unsubLogs();
    };
  }, [user]);

  // ==========================================
  // 5.5 النسخ الاحتياطي اليومي الإضافي إلى Supabase بعد اكتمال تحميل بيانات Firebase
  // لا يغيّر هذا المسار بيانات Firebase ولا يقرأ إلا بيانات المستخدم المسجّل نفسه.
  useEffect(() => {
    if (!user || !db || !backupTasksReady || !backupSubjectsReady || !backupLogsReady) return;
    // Do not send an all-empty snapshot: it cannot restore user data and may
    // overwrite a useful same-day backup for this UID.
    if (tasks.length === 0 && customSubjects.length === 0 && studyLogs.length === 0) return;

    const todayKey = new Date().toISOString().slice(0, 10);
    const storageKey = `sdt_supabase_backup_${user.uid}_${todayKey}`;
    if (localStorage.getItem(storageKey) === 'done' || backupAttemptRef.current === storageKey) return;

    backupAttemptRef.current = storageKey;
    const sendBackup = async () => {
      try {
        const idToken = await user.getIdToken();
        const response = await fetch('https://zcsaxlehefhralunealq.supabase.co/functions/v1/firebase-backup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`,
            'apikey': 'sb_publishable_rcLmWOq_jq6MtQVC0dSInA_JXLEMSSE',
          },
          body: JSON.stringify({
            firebaseUid: user.uid,
            appId,
            tasks,
            subjects: customSubjects,
            studyLogs,
          }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.ok !== true) {
          throw new Error(result.error || `Backup request failed (${response.status})`);
        }
        const hasBackupData = tasks.length > 0 || customSubjects.length > 0 || studyLogs.length > 0;
        if (hasBackupData) {
          localStorage.setItem(storageKey, 'done');
        } else {
          // An empty first snapshot must not block a retry after the user adds data today.
          backupAttemptRef.current = '';
        }
        console.info('Daily Supabase backup completed:', result.itemCounts);
      } catch (error) {
        backupAttemptRef.current = '';
        console.error('Daily Supabase backup failed; Firebase data remains unchanged:', error);
      }
    };
    sendBackup();
  }, [user, db, backupTasksReady, backupSubjectsReady, backupLogsReady, tasks, customSubjects, studyLogs]);

  // ==========================================
  // 6. منطق مؤقت بومودورو
  // ==========================================
  useEffect(() => {
    if (!isTimerRunning) {
      timerDeadlineRef.current = null;
      return;
    }
    // Use a wall-clock deadline so Android can throttle the WebView in background
    // without making the visible countdown lose elapsed time.
    const runStartedAt = Date.now();
    const elapsedBeforeRun = sessionElapsedSecondsRef.current;
    sessionRunBaseSecondsRef.current = elapsedBeforeRun;
    sessionRunStartedAtRef.current = runStartedAt;
    timerDeadlineRef.current = runStartedAt + Math.max(1, secondsLeft) * 1000;
    let completed = false;
    const tick = () => {
      const now = Date.now();
      const elapsedThisRun = Math.max(0, Math.floor((now - runStartedAt) / 1000));
      sessionElapsedSecondsRef.current = elapsedBeforeRun + elapsedThisRun;
      const remaining = Math.max(0, Math.ceil((timerDeadlineRef.current - now) / 1000));
      if (tasksViewRef.current === 'focus') setSecondsLeft(remaining);
      if (remaining === 0 && !completed) {
        completed = true;
        sessionElapsedSecondsRef.current = elapsedBeforeRun + Math.max(0, Math.floor((timerDeadlineRef.current - runStartedAt) / 1000));
        setIsTimerRunning(false);
        handleTimerComplete();
      }
    };
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning, timerMode, focusDuration, breakDuration, linkedTaskId]);

  const logStudyMinutes = async (minutes, taskId = '') => studyLogSingleFlightRef.current(async () => {
    if (!Number.isFinite(minutes) || minutes <= 0) return false;
    const todayKey = formatDateKey(new Date());
    const logEntry = {
      date: todayKey,
      minutes,
      taskId: taskId || null,
      createdAt: Date.now(),
    };

    if (user && db) {
      try {
        // Keep the log and its linked task total in one atomic Firestore write.
        // A partial success can otherwise leave an orphaned log or a stale task.
        const logsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'studyLogs');
        const logRef = doc(logsRef);
        const batch = writeBatch(db);
        batch.set(logRef, logEntry);
        if (taskId) {
          const targetTask = tasks.find((t) => t.id === taskId);
          if (targetTask) {
            batch.update(
              doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', taskId),
              { loggedMinutes: (targetTask.loggedMinutes || 0) + minutes }
            );
          }
        }
        await batch.commit();
        return true;
      } catch (err) {
        console.error('Error logging study time:', err);
        setSyncError('تعذر تسجيل جلسة الدراسة في السحابة.');
        showToast('فشل تسجيل وقت الدراسة في Firebase؛ لم نؤكد حفظ الجلسة.', 'error');
        return false;
      }
    }

    setStudyLogs((prev) => [...prev, { id: String(Date.now()), ...logEntry }]);
    if (taskId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, loggedMinutes: (t.loggedMinutes || 0) + minutes }
            : t
        )
      );
    }
    return true;
  });

  const handleTimerComplete = async () => {
    if (timerMode === 'focus') {
      const completedMins = Math.max(
        1,
        Math.round(sessionElapsedSecondsRef.current / 60) || focusDuration
      );
      sessionElapsedSecondsRef.current = 0;
      const saved = await logStudyMinutes(completedMins, linkedTaskId);
      if (saved) {
        showToast(user && db
          ? `أحسنت! تم حفظ ${completedMins} دقيقة في Firebase.`
          : `أحسنت! تم تسجيل ${completedMins} دقيقة محلياً.`, 'success');
      }
      if (soundEnabled) playStudySound('focus');
      showStudyNotification('اكتملت جلسة التركيز', `أحسنت! أنجزت ${completedMins} دقيقة من التركيز.`, 'focus').catch(() => {});
      setTimerMode('break');
      setSecondsLeft(breakDuration * 60);
    } else {
      showToast('انتهت الاستراحة! حان وقت جولة تركيز جديدة.', 'info');
      if (soundEnabled) playStudySound('reminder');
      showStudyNotification('انتهت الاستراحة', 'حان وقت جولة تركيز جديدة.', 'reminder').catch(() => {});
      setTimerMode('focus');
      setSecondsLeft(focusDuration * 60);
    }
  };

  const handleManualLogTimer = async () => {
    if (isTimerRunning) {
      const now = Date.now();
      sessionElapsedSecondsRef.current = getElapsedSeconds(
        sessionRunBaseSecondsRef.current,
        sessionRunStartedAtRef.current,
        now
      );
      if (timerDeadlineRef.current) {
        setSecondsLeft(Math.max(0, Math.ceil((timerDeadlineRef.current - now) / 1000)));
      }
      setIsTimerRunning(false);
    }
    const elapsedMins = Math.floor(sessionElapsedSecondsRef.current / 60);
    if (elapsedMins < 1) {
      showToast('أكمل دقيقة واحدة على الأقل لتسجيل الوقت.', 'info');
      return;
    }
    const saved = await logStudyMinutes(elapsedMins, linkedTaskId);
    if (!saved) return;
    sessionElapsedSecondsRef.current = 0;
    sessionRunBaseSecondsRef.current = 0;
    sessionRunStartedAtRef.current = 0;
    showToast(user && db
      ? `تم حفظ ${elapsedMins} دقيقة دراسة في Firebase.`
      : `تم تسجيل ${elapsedMins} دقيقة دراسة محلياً فقط.`, 'success');
  };

  const handleResetTimer = () => {
    setIsTimerRunning(false);
    sessionElapsedSecondsRef.current = 0;
    sessionRunBaseSecondsRef.current = 0;
    sessionRunStartedAtRef.current = 0;
    setSecondsLeft((timerMode === 'focus' ? focusDuration : breakDuration) * 60);
  };

  const handleToggleTimerRunning = async () => {
    if (isTimerRunning) {
      sessionElapsedSecondsRef.current = getElapsedSeconds(
        sessionRunBaseSecondsRef.current,
        sessionRunStartedAtRef.current,
        Date.now()
      );
      setIsTimerRunning(false);
    } else {
      // Unlock WebAudio synchronously inside the user's tap before any permission await.
      if (soundEnabled && clockSoundEnabled) unlockStudyAudio();
      if (Capacitor.isNativePlatform()) {
        const permission = await requestStudyNotificationPermission();
        setNotificationPermission(permission);
        if (permission !== 'granted') {
          showToast('اسمح بإشعارات التطبيق ليظهر عدّاد المؤقت على شاشة القفل.', 'info');
        }
      }
      setIsTimerRunning(true);
    }
  };

  const handleSwitchTimerMode = (mode) => {
    setIsTimerRunning(false);
    sessionElapsedSecondsRef.current = 0;
    sessionRunBaseSecondsRef.current = 0;
    sessionRunStartedAtRef.current = 0;
    setTimerMode(mode);
    setSecondsLeft((mode === 'focus' ? focusDuration : breakDuration) * 60);
  };

  const handleApplyTimerSettings = (newFocus, newBreak) => {
    const f = Math.min(120, Math.max(1, Number(newFocus) || 25));
    const b = Math.min(60, Math.max(1, Number(newBreak) || 5));
    setFocusDuration(f);
    setBreakDuration(b);
    setIsTimerRunning(false);
    sessionElapsedSecondsRef.current = 0;
    sessionRunBaseSecondsRef.current = 0;
    sessionRunStartedAtRef.current = 0;
    setSecondsLeft((timerMode === 'focus' ? f : b) * 60);
    setShowTimerSettings(false);
    showToast('تم تحديث إعدادات المؤقت.', 'success');
  };

  // ==========================================
  // 7. عمليات CRUD للمهام والمواد
  // ==========================================
  const openAddTaskModal = () => {
    setEditingTask(null);
    setTaskForm({
      title: '',
      subjectId: 'activity_study',
      subjectName: 'دراسة',
      priority: 'medium',
      estimatedMinutes: 30,
      notes: '',
      date: selectedDate,
    });
    setShowNewSubjectInput(false);
    setIsTaskModalOpen(true);
  };

  const openEditTaskModal = (task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title || '',
      subjectId: task.subjectId || 'activity_study',
      subjectName: getSubjectById(task.subjectId).name || 'عام',
      priority: task.priority || 'medium',
      estimatedMinutes: task.estimatedMinutes || 30,
      notes: task.notes || '',
      date: task.date || selectedDate,
    });
    setShowNewSubjectInput(false);
    setIsTaskModalOpen(true);
  };

  const handleAddCustomSubject = async () => {
    const trimmed = newSubjectName.trim();
    if (!trimmed) return;
    const newId = `custom_${Date.now()}`;
    const subjectObj = {
      id: newId,
      name: trimmed,
      color: newSubjectColor,
    };

    if (user && db) {
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'users', user.uid, 'subjects', newId),
          subjectObj
        );
      } catch (err) {
        console.error('Error adding subject:', err);
        setSyncError('تعذر حفظ المادة في السحابة. تحقق من الاتصال ثم حاول مجدداً.');
        showToast('فشل حفظ المادة في Firebase؛ لم نؤكد إضافتها.', 'error');
        return;
      }
    } else {
      setCustomSubjects((prev) => [...prev, subjectObj]);
    }

    setTaskForm((prev) => ({ ...prev, subjectId: newId }));
    setNewSubjectName('');
    setShowNewSubjectInput(false);
    showToast(`تمت إضافة مادة "${trimmed}"`, 'success');
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    const trimmedTitle = taskForm.title.trim();
    if (!trimmedTitle) {
      showToast('يرجى إدخال عنوان المهمة.', 'error');
      return;
    }

    const typedSubject = (taskForm.subjectName || '').trim();
    let resolvedSubject = [...ACTIVITY_PRESETS, ...DEFAULT_SUBJECTS, ...customSubjects]
      .find((subject) => subject.name.toLocaleLowerCase('ar') === typedSubject.toLocaleLowerCase('ar'));
    if (typedSubject && !resolvedSubject) {
      resolvedSubject = {
        id: 'custom_' + Date.now(),
        name: typedSubject,
        color: SUBJECT_COLOR_PALETTE[customSubjects.length % SUBJECT_COLOR_PALETTE.length],
      };
      if (user && db) {
        try {
          await setDoc(
            doc(db, 'artifacts', appId, 'users', user.uid, 'subjects', resolvedSubject.id),
            resolvedSubject
          );
        } catch (error) {
          console.error('Could not save custom category:', error);
          setSyncError('تعذر حفظ المادة الجديدة في السحابة.');
          showToast('فشل حفظ المادة الجديدة في Firebase؛ لم نؤكد إضافتها.', 'error');
          return;
        }
      } else {
        setCustomSubjects((prev) => [...prev, resolvedSubject]);
      }
    }
    const payload = {
      title: trimmedTitle,
      subjectId: resolvedSubject?.id || taskForm.subjectId,
      priority: taskForm.priority,
      estimatedMinutes: Math.max(5, Number(taskForm.estimatedMinutes) || 30),
      notes: taskForm.notes.trim(),
      date: taskForm.date || selectedDate,
    };

    if (editingTask) {
      if (user && db) {
        try {
          await updateDoc(
            doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', editingTask.id),
            payload
          );
        } catch (err) {
          console.error('Update task error:', err);
          setSyncError('تعذر حفظ تعديل المهمة في السحابة. تحقق من الاتصال ثم حاول مجدداً.');
          showToast('فشل حفظ التعديل في Firebase؛ لم نؤكد حفظه.', 'error');
          return;
        }
      } else {
        setTasks((prev) =>
          prev.map((t) => (t.id === editingTask.id ? { ...t, ...payload } : t))
        );
      }
      showToast(user && db ? 'تم حفظ تعديل المهمة في Firebase.' : 'تم تحديث المهمة محلياً.', 'success');
    } else {
      const newTask = {
        ...payload,
        completed: false,
        loggedMinutes: 0,
        createdAt: Date.now(),
      };
      if (user && db) {
        try {
          await addDoc(
            collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'),
            newTask
          );
        } catch (err) {
          console.error('Add task error:', err);
          setSyncError('تعذر حفظ المهمة في السحابة. تحقق من الاتصال ثم حاول مجدداً.');
          showToast('فشل حفظ المهمة في Firebase؛ لم نؤكد وصولها.', 'error');
          return;
        }
      } else {
        setTasks((prev) => [...prev, { id: String(Date.now()), ...newTask }]);
      }
      showToast(user && db ? 'تم حفظ المهمة في Firebase.' : 'تمت إضافة المهمة محلياً فقط.', 'success');
    }

    setSyncError(null);
    setIsTaskModalOpen(false);
    setEditingTask(null);
  };

  const handleToggleTaskComplete = async (task) => {
    const nextCompleted = !task.completed;
    if (user && db) {
      try {
        await updateDoc(
          doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', task.id),
          { completed: nextCompleted }
        );
      } catch (err) {
        console.error('Toggle complete error:', err);
        setSyncError('تعذر تحديث حالة المهمة في السحابة.');
        showToast('فشل تحديث المهمة في Firebase؛ لم نؤكد التغيير.', 'error');
        return;
      }
    } else {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: nextCompleted } : t))
      );
    }
    if (nextCompleted) {
      if (soundEnabled) playStudySound('task');
      showStudyNotification('إنجاز جديد!', `اكتملت المهمة: ${task.title}`, 'task').catch(() => {});
      showToast('رائع! تم تسجيل إنجاز المهمة.', 'success');
    } else {
      showToast(user && db ? 'تم تحديث حالة المهمة في Firebase.' : 'تم تحديث حالة المهمة محلياً.', 'info');
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteConfirmTask) return;
    const idToDelete = deleteConfirmTask.id;

    if (linkedTaskId === idToDelete) {
      setLinkedTaskId('');
    }

    if (user && db) {
      try {
        await deleteDoc(
          doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', idToDelete)
        );
      } catch (err) {
        console.error('Delete task error:', err);
        setSyncError('تعذر حذف المهمة من السحابة.');
        showToast('فشل حذف المهمة من Firebase؛ لم نؤكد الحذف.', 'error');
        return;
      }
    } else {
      setTasks((prev) => prev.filter((t) => t.id !== idToDelete));
    }

    setDeleteConfirmTask(null);
    showToast(user && db ? 'تم حذف المهمة من Firebase.' : 'تم حذف المهمة محلياً.', 'info');
  };

  // التنقل بين التواريخ
  const shiftDate = (days) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const next = new Date(y, m - 1, d + days);
    setSelectedDate(formatDateKey(next));
  };

  // ==========================================
  // 8. الحسابات والإحصائيات والفلترة
  // ==========================================
  const tasksForSelectedDate = useMemo(() => {
    return tasks.filter((t) => t.date === selectedDate);
  }, [tasks, selectedDate]);

  const stats = useMemo(() => {
    const total = tasksForSelectedDate.length;
    const completed = tasksForSelectedDate.filter((t) => t.completed).length;
    const remaining = total - completed;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

    const loggedToday = studyLogs
      .filter((log) => log.date === selectedDate)
      .reduce((acc, log) => acc + (Number(log.minutes) || 0), 0);

    const estimatedToday = tasksForSelectedDate.reduce(
      (acc, t) => acc + (Number(t.estimatedMinutes) || 0),
      0
    );

    return { total, completed, remaining, progress, loggedToday, estimatedToday };
  }, [tasksForSelectedDate, studyLogs, selectedDate]);

  const tasksForListMode = useMemo(
    () => getTasksForView(tasks, taskListMode, selectedDate, formatDateKey(new Date())),
    [tasks, taskListMode, selectedDate]
  );

  const filteredTasks = useMemo(() => {
    return tasksForListMode
      .filter((task) => {
        if (statusFilter === 'completed' && !task.completed) return false;
        if (statusFilter === 'pending' && task.completed) return false;
        if (subjectFilter !== 'all' && task.subjectId !== subjectFilter) return false;
        if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const subjName = getSubjectById(task.subjectId).name.toLowerCase();
          const matchTitle = (task.title || '').toLowerCase().includes(q);
          const matchNotes = (task.notes || '').toLowerCase().includes(q);
          const matchSubj = subjName.includes(q);
          if (!matchTitle && !matchNotes && !matchSubj) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const pDiff =
          (PRIORITIES[b.priority]?.weight || 0) - (PRIORITIES[a.priority]?.weight || 0);
        if (pDiff !== 0) return pDiff;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }, [
    tasksForListMode,
    statusFilter,
    subjectFilter,
    priorityFilter,
    searchQuery,
    allSubjects,
  ]);

  // تنسيق عرض المؤقت MM:SS
  const formattedTimer = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [secondsLeft]);

  const timerProgressPercent = useMemo(() => {
    const totalSecs = (timerMode === 'focus' ? focusDuration : breakDuration) * 60;
    if (totalSecs <= 0) return 0;
    return Math.min(100, Math.max(0, ((totalSecs - secondsLeft) / totalSecs) * 100));
  }, [secondsLeft, timerMode, focusDuration, breakDuration]);

  const isToday = selectedDate === formatDateKey(new Date());

  // ==========================================
  // 9. واجهة المستخدم (JSX)
  // ==========================================
  return (
    <div
      dir="rtl"
      className={`min-h-screen transition-colors duration-300 ${
        darkMode
          ? 'bg-slate-950 text-slate-100'
          : 'bg-slate-50 text-slate-900'
      }`}
    >
      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-up {
          animation: fadeSlideUp 0.25s ease-out forwards;
        }
      `}</style>

      {/* الشريط العلوي (Header) */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          darkMode
            ? 'bg-slate-900/85 border-slate-800'
            : 'bg-white/85 border-slate-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} aria-label="العودة إلى الرئيسية" title="العودة إلى الرئيسية" className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition-colors ${darkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              <ChevronRight className="h-5 w-5"/>
            </button>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight">
                Pharma Plus
              </h1>
              <p
                className={`text-xs hidden sm:block ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                نظّم يومك الدراسي، ركّز، وحقق أهدافك
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* حالة الحفظ السحابي */}
            <div
              className={`hidden md:flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border ${
                user
                  ? darkMode
                    ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-400'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  user ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              {authLoading ? 'جاري الاتصال...' : user ? 'محفوظ سحابياً' : 'وضع محلي'}
            </div>

            <button type="button" onClick={onBack} aria-label="العودة إلى الشاشة الرئيسية" title="رجوع" className={`sdt-glass-control sdt-back-control ${darkMode ? "sdt-glass-control-dark" : "sdt-glass-control-light"}`}><ChevronRight className="h-5 w-5" /></button>

            {/* زر تبديل الوضع الفاتح / الداكن */}
            <button
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label="تبديل الوضع الليلي"
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* زر إضافة مهمة سريعة */}
            <button
              onClick={openAddTaskModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-semibold text-sm shadow-md shadow-indigo-600/25 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">مهمة جديدة</span>
            </button>
          </div>
        </div>
      </header>

      {/* تنبيه في حال وجود خطأ مزامنة */}
      {syncError && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{syncError}</span>
            </div>
            <button
              onClick={() => setSyncError(null)}
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* المحتوى الرئيسي */}
      <main onPointerDown={handleTasksPointerDown} onPointerMove={handleTasksPointerMove} onPointerUp={handleTasksPointerUp} onPointerCancel={handleTasksPointerCancel} onLostPointerCapture={handleTasksPointerCancel} className={`sdt-v2-app-shell ${darkMode ? 'is-dark' : 'is-light'}`}>
        <nav className="sdt-v2-workspace-switch" aria-label="التبديل بين المهام والتركيز">
          <button type="button" onClick={() => switchTasksView('tasks', 1)} aria-pressed={tasksView === 'tasks'} className={tasksView === 'tasks' ? 'active' : ''}><CheckCircle2 size={16}/> المهام</button>
          <button type="button" onClick={() => switchTasksView('focus', -1)} aria-pressed={tasksView === 'focus'} className={tasksView === 'focus' ? 'active' : ''}><Timer size={16}/> التركيز</button>
        </nav>
        <motion.div className={`sdt-v2-page-transition ${tasksView === 'tasks' ? 'show-tasks' : 'show-focus'}`} style={{ x: workspaceX, willChange: 'transform' }}>
          {tasksView === 'tasks' ? (
            <TaskScreen
              darkMode={darkMode}
              tasks={tasks}
              filteredTasks={filteredTasks}
              stats={stats}
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              formatArabicDate={formatArabicDate}
              formatDateKey={formatDateKey}
              taskListMode={taskListMode}
              setTaskListMode={setTaskListMode}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              subjectFilter={subjectFilter}
              setSubjectFilter={setSubjectFilter}
              priorityFilter={priorityFilter}
              setPriorityFilter={setPriorityFilter}
              allSubjects={allSubjects}
              getSubjectById={getSubjectById}
              onAdd={openAddTaskModal}
              onEdit={openEditTaskModal}
              onDelete={setDeleteConfirmTask}
              onToggleComplete={handleToggleTaskComplete}
              onFocus={(task) => { setLinkedTaskId(task.id); switchTasksView('focus', -1); }}
            />
          ) : (
            <FocusWorkspace
              darkMode={darkMode}
              studyLogs={studyLogs}
              tasks={tasks}
              formatDateKey={formatDateKey}
              timerMode={timerMode}
              secondsLeft={secondsLeft}
              handleSwitchTimerMode={handleSwitchTimerMode}
              focusDuration={focusDuration}
              breakDuration={breakDuration}
              showTimerSettings={showTimerSettings}
              setShowTimerSettings={setShowTimerSettings}
              TimerSettingsPanel={TimerSettingsPanel}
              handleApplyTimerSettings={handleApplyTimerSettings}
              timerProgressPercent={timerProgressPercent}
              formattedTimer={formattedTimer}
              linkedTaskId={linkedTaskId}
              setLinkedTaskId={setLinkedTaskId}
              isTimerRunning={isTimerRunning}
              handleToggleTimerRunning={handleToggleTimerRunning}
              handleResetTimer={handleResetTimer}
              handleManualLogTimer={handleManualLogTimer}
              soundEnabled={soundEnabled}
              setSoundEnabled={setSoundEnabled}
              clockSoundEnabled={clockSoundEnabled}
              clockSoundVolume={clockSoundVolume}
              clockSoundMode={clockSoundMode}
              playStudySound={playStudySound}
              notificationPermission={notificationPermission}
              enableStudyNotifications={enableStudyNotifications}
              reminderEnabled={reminderEnabled}
              setReminderEnabled={setReminderEnabled}
              reminderTime={reminderTime}
              setReminderTime={setReminderTime}
              saveDailyReminder={saveDailyReminder}
            />
          )}
        </motion.div>
      </main>

      {/* ==========================================
          نافذة إضافة / تعديل مهمة (Modal)
         ========================================== */}
      <TaskEditor
        isOpen={isTaskModalOpen}
        darkMode={darkMode}
        editingTask={editingTask}
        taskForm={taskForm}
        setTaskForm={setTaskForm}
        onSave={handleSaveTask}
        onClose={() => { setIsTaskModalOpen(false); setEditingTask(null); }}
        tasks={tasks}
        subjectOptions={allSubjects}
        taskTitleQuery={taskTitleQuery}
        setTaskTitleQuery={setTaskTitleQuery}
        showTaskTitleSuggestions={showTaskTitleSuggestions}
        setShowTaskTitleSuggestions={setShowTaskTitleSuggestions}
        showSubjectSuggestions={showSubjectSuggestions}
        setShowSubjectSuggestions={setShowSubjectSuggestions}
      />

      {/* ==========================================
          نافذة تأكيد الحذف (بدلاً من confirm)
         ========================================== */}
      {deleteConfirmTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div
            className={`animate-fade-up w-full max-w-sm rounded-2xl border p-6 shadow-2xl ${
              darkMode
                ? 'bg-slate-900 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold mb-1">حذف المهمة؟</h3>
            <p
              className={`text-sm mb-5 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              هل أنت متأكد من حذف مهمة &quot;{deleteConfirmTask.title}&quot;؟ لا يمكن
              التراجع عن هذا الإجراء.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteConfirmTask(null)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                  darkMode
                    ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                إلغاء
              </button>
              <button
                onClick={handleDeleteTask}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
              >
                نعم، احذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* إشعار Toast */}
      {toast && (
        <div className="fixed inset-x-4 top-4 z-[100] flex justify-center pointer-events-none" role="status" aria-live="polite">
          <div
            className={`flex w-full max-w-lg items-center justify-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold text-white ${
              toast.type === 'error'
                ? 'bg-rose-600'
                : toast.type === 'info'
                ? 'bg-indigo-600'
                : 'bg-emerald-600'
            }`}
          >
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// مكون فرعي: إعدادات مؤقت بومودورو
// ==========================================
function TimerSettingsPanel({
  darkMode,
  focusDuration,
  breakDuration,
  onApply,
  onCancel,
}) {
  const [f, setF] = useState(focusDuration);
  const [b, setB] = useState(breakDuration);

  return (
    <div
      className={`mb-4 p-3.5 rounded-xl border space-y-3 ${
        darkMode
          ? 'bg-slate-800/70 border-slate-700'
          : 'bg-slate-50 border-slate-200'
      }`}
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold mb-1">
            مدة التركيز (دقيقة)
          </label>
          <input
            type="number"
            min="1"
            max="120"
            value={f}
            onChange={(e) => setF(e.target.value)}
            className={`w-full px-2.5 py-1.5 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
              darkMode
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">
            مدة الاستراحة (دقيقة)
          </label>
          <input
            type="number"
            min="1"
            max="60"
            value={b}
            onChange={(e) => setB(e.target.value)}
            className={`w-full px-2.5 py-1.5 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
              darkMode
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            darkMode
              ? 'bg-slate-700 text-slate-300'
              : 'bg-slate-200 text-slate-700'
          }`}
        >
          إلغاء
        </button>
        <button
          type="button"
          onClick={() => onApply(f, b)}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
        >
          تطبيق
        </button>
      </div>
    </div>
  );
}


function App() {
  const [section, setSection] = useState('home');
  const [firebaseUser, setFirebaseUser] = useState(() => auth?.currentUser || null);
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(() => !auth || Boolean(auth.currentUser));
  const [showHomeDrawer, setShowHomeDrawer] = useState(false);
  const [showNotificationCenter, setShowNotificationCenter] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [splashExiting, setSplashExiting] = useState(false);
  const [apkUpdateInfo, setApkUpdateInfo] = useState(null);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [showInstallConsent, setShowInstallConsent] = useState(false);
  const [installConsentBusy, setInstallConsentBusy] = useState(false);
  const manualRefreshRef = useRef(null);
  const pullStartRef = useRef(null);
  const pullDistanceRef = useRef(0);
  const pullReadyRef = useRef(false);
  const pullIndicatorRef = useRef(null);

  // Authenticate only when the pharmacy area is entered, not on every cold start.
  useEffect(() => {
    if (section !== 'pharmacy') return undefined;
    if (!auth) {
      setFirebaseAuthReady(true);
      return undefined;
    }
    setFirebaseAuthReady(Boolean(auth.currentUser));
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setFirebaseUser(currentUser);
      if (currentUser) setFirebaseAuthReady(true);
    });
    ensureFirebaseAuthenticated().catch((error) => {
      console.error('Pharmacy Firebase authentication failed:', error);
    }).finally(() => setFirebaseAuthReady(true));
    return () => unsubscribe();
  }, [section]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    fetchUnreadNotificationCount({
      url: SERVER_BASE_URL + '/api/announcements',
      signal: controller.signal,
    }).then(count => {
      if (active) setUnreadNotificationCount(count);
    }).catch(error => {
      if (active && error?.name !== 'AbortError') {
        console.warn('Unread notification summary unavailable:', error);
      }
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [showNotificationCenter]);
  useEffect(() => {
    let active = true;
    if (!Capacitor.isNativePlatform() || localStorage.getItem('sdt_apk_install_consent')) return undefined;
    getApkInstallPermission().then(permission => {
      if (active && !permission.allowed) setShowInstallConsent(true);
      else if (active && permission.allowed) localStorage.setItem('sdt_apk_install_consent', 'accepted');
    }).catch(error => console.warn('APK install permission status:', error));
    return () => { active = false; };
  }, []);
  const acceptInstallConsent = async () => {
    setInstallConsentBusy(true);
    try {
      const result = await requestApkInstallPermission();
      if (result.allowed) {
        localStorage.setItem('sdt_apk_install_consent', 'accepted');
        setShowInstallConsent(false);
      } else {
        localStorage.setItem('sdt_apk_install_consent', 'deferred');
        setShowInstallConsent(false);
      }
    } catch (error) {
      console.warn('APK install permission request:', error);
      localStorage.setItem('sdt_apk_install_consent', 'deferred');
      setShowInstallConsent(false);
    } finally { setInstallConsentBusy(false); }
  };
  const declineInstallConsent = () => {
    localStorage.setItem('sdt_apk_install_consent', 'declined');
    setShowInstallConsent(false);
  };
  useEffect(() => {
    const exitTimer = window.setTimeout(() => setSplashExiting(true), 1550);
    // Fail-safe: never let a missing animationend event trap the app behind the splash.
    const recoveryTimer = window.setTimeout(() => setShowSplash(false), 2600);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(recoveryTimer);
    };
  }, []);
  useEffect(() => {
    let active = true;
    let refreshPromise = null;
    let readySignalled = false;
    const refreshServerData = () => {
      // Share an in-flight check instead of silently treating it as a completed refresh.
      if (refreshPromise) return refreshPromise;
      refreshPromise = (async () => {
        const results = await Promise.allSettled([checkRemoteUpdate(), checkLatestApkUpdate()]);
        if (!active) return;
        if (results[1].status === 'fulfilled') {
          setApkUpdateInfo(results[1].value);
        } else {
          console.warn('APK release check failed; preserving the last known update state:', results[1].reason);
        }
        if (results[0].status === 'fulfilled') {
          const update = results[0].value;
          setUpdateInfo(update?.available ? update : null);
          // OTA bundles are downloaded and queued for the next natural app restart.
          // Native APK updates remain user-confirmed because Android cannot silently
          // replace its own installed package.
          if (update?.available && !update.fullUpdateRequired) {
            try {
              await scheduleRemoteUpdate(update);
              console.info('OTA update downloaded and scheduled for next app launch:', update.version);
            } catch (error) {
              console.warn('Automatic OTA scheduling failed; keeping the current working bundle:', error);
            }
          }
        } else {
          console.warn('OTA manifest check failed; preserving the last known update state:', results[0].reason);
        }
      })().finally(() => { refreshPromise = null; });
      return refreshPromise;
    };
    manualRefreshRef.current = refreshServerData;
    const bootstrap = async () => {
      try {
        await notifyUpdaterReady();
        readySignalled = true;
      } catch (error) {
        console.warn('OTA ready signal:', error);
      }
      if (active) await refreshServerData();
    };
    bootstrap().catch(error => console.warn('Server data refresh failed:', error));
    const appStateListener = CapacitorApp.addListener('appStateChange', state => {
      if (state.isActive && readySignalled) refreshServerData().catch(error => console.warn('Foreground update check failed:', error));
    });
    // Check on launch and foreground transitions; keep only a low-frequency safety check.
    const updatePoll = window.setInterval(() => {
      if (readySignalled && document.visibilityState === 'visible') refreshServerData().catch(error => console.warn('Scheduled update check failed:', error));
    }, 6 * 60 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(updatePoll);
      appStateListener.then(listener => listener.remove()).catch(() => {});
    };
  }, []);
  const isHomeAtTop = () => Math.max(
    window.scrollY || 0,
    document.documentElement?.scrollTop || 0,
    document.body?.scrollTop || 0
  ) <= 2;

  const resetPullVisual = () => {
    pullDistanceRef.current = 0;
    pullReadyRef.current = false;
    const indicator = pullIndicatorRef.current;
    if (indicator) {
      indicator.style.setProperty('--sdt-pull-offset', '0px');
      indicator.style.setProperty('--sdt-pull-opacity', '0');
    }
    setPullDistance(0);
  };

  const runManualRefresh = async () => {
    if (isRefreshing) return;
    const startedAt = Date.now();
    setIsRefreshing(true);
    resetPullVisual();
    try {
      if (typeof manualRefreshRef.current !== 'function') throw new Error('خدمة فحص التحديثات لم تجهز بعد.');
      // The real network/version check starts immediately on release.
      await manualRefreshRef.current();
    } catch (error) {
      console.warn('Manual refresh failed:', error);
    } finally {
      // Keep the refresh interaction visible for a real minimum of four seconds.
      const remaining = Math.max(0, 4000 - (Date.now() - startedAt));
      if (remaining) await new Promise(resolve => window.setTimeout(resolve, remaining));
      setIsRefreshing(false);
      resetPullVisual();
    }
  };

  const handleHomeTouchStart = event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!isHomeAtTop() || event.touches.length !== 1 || isRefreshing ||
        event.touches[0].clientX >= window.innerWidth - 36 ||
        target?.closest('button,a,input,textarea,select,[data-no-pull-refresh]')) {
      pullStartRef.current = null;
      return;
    }
    pullDistanceRef.current = 0;
    pullReadyRef.current = false;
    pullStartRef.current = {
      y: event.touches[0].clientY,
      x: event.touches[0].clientX,
      axis: null,
    };
  };

  const handleHomeTouchMove = event => {
    const start = pullStartRef.current;
    if (!start || event.touches.length !== 1 || !isHomeAtTop()) return;
    const touch = event.touches[0];
    const dy = touch.clientY - start.y;
    const dx = Math.abs(touch.clientX - start.x);
    if (dy < 0) { pullStartRef.current = null; resetPullVisual(); return; }

    // Lock the gesture to its dominant axis early to avoid triggering on diagonal swipes.
    if (!start.axis && Math.max(dx, dy) >= 9) {
      if (dx > dy * 0.88) {
        start.axis = 'horizontal';
        resetPullVisual();
        return;
      }
      if (dy > dx * 1.12) start.axis = 'vertical';
    }
    if (start.axis !== 'vertical') return;
    const distance = Math.min(116, Math.pow(dy, 0.9) * 1.55);
    pullDistanceRef.current = distance;
    const indicator = pullIndicatorRef.current;
    if (indicator) {
      indicator.style.setProperty('--sdt-pull-offset', `${Math.min(42, distance * 0.34)}px`);
      indicator.style.setProperty('--sdt-pull-opacity', String(Math.min(1, distance / 36)));
    }
    if (pullDistance === 0) setPullDistance(3);
    const ready = distance > 68;
    if (ready !== pullReadyRef.current) {
      pullReadyRef.current = ready;
      setPullDistance(ready ? 69 : 3);
    }
  };

  const handleHomeTouchEnd = event => {
    const start = pullStartRef.current;
    pullStartRef.current = null;
    if (!start || !event.changedTouches?.length) { resetPullVisual(); return; }
    const touch = event.changedTouches[0];
    const dy = touch.clientY - start.y;
    const dx = Math.abs(touch.clientX - start.x);
    const verticalIntent = start.axis === 'vertical' || dy > dx * 1.12;
    if (verticalIntent && dy >= 78 && dx <= Math.max(34, dy * 0.62) && isHomeAtTop()) {
      runManualRefresh();
    } else {
      resetPullVisual();
    }
  };

  const handleHomeTouchCancel = () => {
    pullStartRef.current = null;
    resetPullVisual();
  };
  const [appPreferences, setAppPreferences] = useState(() => readAppPreferences());
  const [darkMode, setDarkModeState] = useState(() => resolveThemeMode(readAppPreferences().themeMode, typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches));
  const setDarkMode = (nextValue) => {
    const resolved = typeof nextValue === 'function' ? nextValue(darkMode) : nextValue;
    setDarkModeState(!!resolved);
    setAppPreferences(previous => { const next = normalizeAppPreferences({ ...previous, themeMode: resolved ? 'dark' : 'light' }); writeAppPreferences(next); return next; });
  };
  const updateAppPreferences = (patch) => {
    setAppPreferences(previous => { const next = normalizeAppPreferences({ ...previous, ...patch }); writeAppPreferences(next); return next; });
  };
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => setDarkModeState(resolveThemeMode(appPreferences.themeMode, !!media?.matches));
    apply();
    if (appPreferences.themeMode !== 'system' || !media) return undefined;
    media.addEventListener?.('change', apply);
    return () => media.removeEventListener?.('change', apply);
  }, [appPreferences.themeMode]);
  useEffect(() => {
    document.documentElement.style.setProperty('--sdt-font-scale', String(appPreferences.fontScale));
    document.documentElement.classList.toggle('sdt-reduce-motion', appPreferences.reducedMotion);
  }, [appPreferences.fontScale, appPreferences.reducedMotion]);
  const [showAppSettings, setShowAppSettings] = useState(false);
  const [appSettingsMode, setAppSettingsMode] = useState('all');
  const [soundChoices, setSoundChoices] = useState(() => { try { const saved = JSON.parse(localStorage.getItem('sdt_sound_choices') || '{}'); return { ...DEFAULT_SOUND_CHOICES, ...saved, ...Object.fromEntries(Object.entries(DEFAULT_SOUND_CHOICES).map(([key, value]) => [key, saved[key] && saved[key] !== 'classic' ? saved[key] : value])) }; } catch { return { ...DEFAULT_SOUND_CHOICES }; } });
  useEffect(() => { localStorage.setItem('sdt_sound_choices', JSON.stringify(soundChoices)); }, [soundChoices]);
  const [setupDone, setSetupDone] = useState(() => localStorage.getItem('sdt_first_run_done') === 'true');
  useEffect(() => { if (setupDone) initializeRemotePushNotifications(false).catch(error => console.warn('Push setup:', error)); }, [setupDone]);
  const [permissionStatus, setPermissionStatus] = useState('default');
  const launchPermissionRequested = useRef(false);
  // On native Android, request the notification permission during the first launch.
  // File access is granted per-file through Android's system picker; broad storage
  // access is intentionally not requested because the app does not need it.
  useEffect(() => {
    if (setupDone || !Capacitor.isNativePlatform() || launchPermissionRequested.current) return;
    launchPermissionRequested.current = true;
    (async () => {
      try {
        const status = await requestStudyNotificationPermission();
        setPermissionStatus(status);
        if (status === 'granted') {
          await initializeRemotePushNotifications(true);
          localStorage.setItem('sdt_first_run_done', 'true');
          setSetupDone(true);
        }
      } catch (error) {
        console.warn('First-launch permission request failed:', error);
        setPermissionStatus('denied');
      }
    })();
  }, [setupDone]);
  useEffect(() => {
    const isEditableTarget = target =>
      target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"], [role="textbox"]');
    const blockStaticSelection = event => {
      if (!isEditableTarget(event.target)) event.preventDefault();
    };
    document.addEventListener('selectstart', blockStaticSelection, true);
    document.addEventListener('contextmenu', blockStaticSelection, true);
    return () => {
      document.removeEventListener('selectstart', blockStaticSelection, true);
      document.removeEventListener('contextmenu', blockStaticSelection, true);
    };
  }, []);

  useEffect(() => { try { localStorage.setItem('sdt_theme', darkMode ? 'dark' : 'light'); } catch {} }, [darkMode]);
  // صوت تفاعلي موحّد لكل عناصر التحكم في التطبيق، بما فيها المكتبة والأسئلة والإعدادات.
  useEffect(() => {
    const stopPreviewOnTouch = () => stopStudySound();
    const onInteractiveClick = (event) => {
      stopStudySound();
      if (localStorage.getItem('sdt_sound_enabled') === 'false') return;
      const target = event.target instanceof Element ? event.target : event.target?.parentElement;
      if (!target || target.closest('[data-no-sound="true"]')) return;
      const control = target.closest('button, a, [role="button"], input[type="checkbox"], input[type="radio"], select');
      if (!control || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
      playStudySound('tap');
    };
    document.addEventListener('pointerdown', stopPreviewOnTouch, true);
    document.addEventListener('keydown', stopPreviewOnTouch, true);
    document.addEventListener('click', onInteractiveClick, true);
    window.addEventListener('pagehide', stopPreviewOnTouch);
    return () => { document.removeEventListener('pointerdown', stopPreviewOnTouch, true); document.removeEventListener('keydown', stopPreviewOnTouch, true); document.removeEventListener('click', onInteractiveClick, true); window.removeEventListener('pagehide', stopPreviewOnTouch); stopStudySound(); };
  }, []);
  const sectionRef = useRef(section);
  const settingsOpenRef = useRef(showAppSettings);
  const drawerOpenRef = useRef(showHomeDrawer);
  sectionRef.current = section;
  settingsOpenRef.current = showAppSettings;
  drawerOpenRef.current = showHomeDrawer;
  useEffect(() => {
    const onPopState = event => {
      stopStudySound();
      if (event.state?.appSection) setSection(event.state.appSection);
      else if (!event.state?.pharmacyPage) setSection('home');
    };
    const onNativeBack = () => {
      if (settingsOpenRef.current) { setShowAppSettings(false); return; }
      if (drawerOpenRef.current) { setShowHomeDrawer(false); return; }
      const internalBack = new Event('sdt:back', { cancelable: true });
      window.dispatchEvent(internalBack);
      if (internalBack.defaultPrevented) return;
      if (window.history.length > 1 && (window.history.state?.pharmacyPage || window.history.state?.appSection)) {
        window.history.back();
        return;
      }
      if (sectionRef.current !== 'home') setSection('home');
      else CapacitorApp.exitApp();
    };
    window.addEventListener('popstate', onPopState);
    let listener;
    CapacitorApp.addListener('backButton', onNativeBack).then(handle => { listener = handle; }).catch(() => {});
    return () => { window.removeEventListener('popstate', onPopState); listener?.remove(); };
  }, []);
  useEffect(() => { if (section !== 'home') setShowHomeDrawer(false); }, [section]);
  const navigate = next => { window.history.pushState({ appSection: next }, ''); setSection(next); };
  const finishSetup = async ask => { if (ask) { const status = await requestStudyNotificationPermission(); setPermissionStatus(status); if (status !== 'granted') return; await initializeRemotePushNotifications(true); } localStorage.setItem('sdt_first_run_done', 'true'); setSetupDone(true); };
  return (
    <MotionConfig reducedMotion={appPreferences.reducedMotion ? 'always' : 'user'} transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}>
    <div dir="rtl" data-drawer-swipe-root className={`min-h-screen sdt-drawer-gesture-root ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {showSplash && <div className={`sdt-splash ${darkMode ? "sdt-splash-dark" : "sdt-splash-light"} ${splashExiting ? "sdt-splash-exit" : ""}`} onAnimationEnd={event => { if (event.target === event.currentTarget && splashExiting) setShowSplash(false); }} role="status" aria-label="جارٍ تشغيل التطبيق"><div className="sdt-orb-scene"><div className="sdt-orbit sdt-orbit-one" /><div className="sdt-orbit sdt-orbit-two" /><div className="sdt-orb"><span className="sdt-orb-glint" /></div><div className="sdt-orb-shadow" /></div><div className="sdt-splash-title">Pharma Plus</div><div className="sdt-splash-caption">مساحتك الذكية للدراسة والإنجاز</div></div>}
      {!setupDone && <main className={`min-h-screen grid place-items-center p-6 ${darkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}><section className={`w-full max-w-md rounded-3xl border p-7 shadow-xl ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}><div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-indigo-600 text-white"><Settings className="h-8 w-8"/></div><h1 className="text-2xl font-black text-center">تهيئة التطبيق لأول مرة</h1><p className="mt-3 text-sm leading-7 text-center opacity-70">عند تشغيل التطبيق سيطلب Android إذن الإشعارات لتعمل تنبيهات المؤقت والتذكيرات. عند اختيار ملف PDF أو صورة، سيعرض Android منتقي الملفات الآمن دون منح التطبيق صلاحية الوصول الشامل إلى ذاكرة الهاتف. وسيُطلب إذن تثبيت التطبيقات فقط عند تنفيذ تحديث APK.</p><button onClick={() => finishSetup(true)} className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white">{permissionStatus === "denied" ? "إعادة طلب الإذن" : "تفعيل الإشعارات والدخول"}</button>{permissionStatus === 'denied' && <p className="mt-3 text-xs text-amber-600">لم يُمنح الإذن بعد. أعد المحاولة، أو تحقق من خيار الإشعارات في نافذة Android إذا كان النظام قد منع الطلب مجدداً.</p>}{permissionStatus === "denied" && <button onClick={() => finishSetup(false)} className="mt-2 w-full rounded-xl border border-slate-300/50 px-4 py-3 text-xs font-bold opacity-75">الدخول بوضع محدود دون إشعارات</button>}</section></main>}
      {setupDone && section === 'home' && (
        <main onTouchStart={handleHomeTouchStart} onTouchMove={handleHomeTouchMove} onTouchEnd={handleHomeTouchEnd} onTouchCancel={handleHomeTouchCancel} className={`sdt-home-screen touch-pan-y ${(splashExiting || !showSplash) ? 'sdt-home-reveal' : ''} min-h-screen flex flex-col items-center justify-center px-5 py-10 bg-gradient-to-br ${darkMode?"from-slate-950 via-slate-900 to-indigo-950 text-slate-100":"from-slate-50 via-white to-indigo-50 text-slate-900"}`}>
          {(pullDistance > 2 || isRefreshing) && <div ref={pullIndicatorRef} className={`sdt-pull-indicator ${darkMode ? 'sdt-pull-indicator-dark' : 'sdt-pull-indicator-light'}`} style={{ '--sdt-pull-offset': `${Math.min(42, pullDistance * 0.34)}px`, '--sdt-pull-opacity': Math.min(1, pullDistance / 36), transform: isRefreshing ? 'translate3d(-50%, 0, 0)' : 'translate3d(-50%, var(--sdt-pull-offset), 0)', opacity: isRefreshing ? 1 : 'var(--sdt-pull-opacity)' }} role="status" aria-live="polite"><span className="sdt-refresh-emblem" aria-hidden="true"><RefreshCw className="sdt-refresh-arrows"/><span className="sdt-pharmacy-symbol">⚕</span></span><span>{isRefreshing ? 'جارٍ فحص التحديثات...' : pullDistance > 68 ? 'أفلت الآن لبدء الفحص' : 'اسحب للأسفل للتحديث'}</span>{isRefreshing && <span className="sdt-pull-progress" aria-hidden="true"><i /></span>}</div>}
          <div dir="ltr" className="sdt-home-toolbar absolute top-4 left-4 right-4 z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button onClick={() => setDarkMode(v => !v)} aria-label="تبديل المظهر" title="تبديل المظهر" className={`sdt-glass-control ${darkMode ? 'sdt-glass-control-dark sdt-glass-control-gold' : 'sdt-glass-control-light'}`}>{darkMode ? <Sun className="h-5 w-5"/> : <Moon className="h-5 w-5"/>}</button>
              <a href="https://wa.me/qr/SUJ3PIMKMCZBC1" target="_blank" rel="noreferrer" aria-label="التواصل مع التطبيق عبر واتساب" title="التواصل مع التطبيق" className="sdt-glass-control sdt-glass-control-contact"><MessageCircle className="h-[18px] w-[18px]"/></a>
            </div>
            <button type="button" onClick={() => setShowHomeDrawer(true)} aria-label="فتح القائمة الجانبية" aria-haspopup="dialog" title="القائمة الرئيسية" className="sdt-menu-hit-area"><span className={`sdt-glass-control sdt-menu-trigger ${darkMode ? "sdt-glass-control-dark" : "sdt-glass-control-light"}`}><Menu className="h-5 w-5"/></span></button>
          </div>
<div className="sdt-home-content w-full max-w-md space-y-4">
            {isRefreshing && <div className="mx-auto mb-3 flex items-center justify-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-4 py-2 text-xs font-bold text-cyan-600" role="status"><RefreshCw className="h-4 w-4 animate-spin"/> جارٍ تحديث المحتوى وفحص الإصدارات...</div>}
            <div className="text-center mb-8">
              <div className="sdt-home-mark mx-auto mb-4 w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-300/20 grid place-items-center text-3xl">⚕</div>
              <h1 className="text-2xl font-black tracking-tight">Pharma Plus</h1>
              <p className={`text-sm mt-2 ${darkMode?"text-slate-300":"text-slate-600"}`}>مركزك اليومي للتعلّم</p>
              <p className={`mt-2 text-xs leading-6 ${darkMode?"text-slate-300":"text-slate-600"}`}>كل ما تحتاجه لدراستك، في مكان واحد.</p>
              <p className={`mt-2 text-xs leading-6 ${darkMode?"text-slate-400":"text-slate-500"}`}>انتقل بين تنظيم المهام وجلسات التركيز ومراجع الصيدلة من مساحة واحدة واضحة وسهلة الاستخدام.</p>
              <p className={`mt-2 inline-flex items-center gap-1 text-[10px] ${darkMode?"text-slate-400":"text-slate-500"}`}><RefreshCw className="h-3 w-3"/> اسحب الشاشة للأسفل للتحديث اليدوي</p>
            </div>
            <button type="button" onClick={() => navigate('tasks')} data-no-pull-refresh style={{background:darkMode?'linear-gradient(115deg,#243fbd,#4f46e5 58%,#6d5be8)':'linear-gradient(115deg,#2563eb,#4f46e5 58%,#6758df)',color:'#fff'}} className="sdt-home-card sdt-home-card-one sdt-welcome-entry w-full p-5 rounded-2xl text-right border border-blue-300/40 shadow-lg hover:scale-[1.01] transition">
              <span className="flex items-center justify-between gap-3"><Target className="h-7 w-7"/><span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold">ابدأ الآن</span></span>
              <span className="block text-lg font-extrabold mt-2">ابدأ بتنظيم يومك</span>
              <span className="block text-xs mt-1 opacity-90">خطّط لمهامك وابدأ جلسة تركيز من مساحة واحدة</span>
            </button>
            <button onClick={() => navigate('pharmacy')} style={{background:darkMode?'linear-gradient(110deg,#416c55,#8c7748)':'linear-gradient(110deg,#ccefd8,#f6e7b5)',color:darkMode?'#fff':'#244735'}} className="sdt-home-card sdt-home-card-two w-full p-5 rounded-2xl text-right border border-emerald-300/50 shadow-lg hover:scale-[1.01] transition">
              <BookOpen className="h-7 w-7"/>
              <span className="block text-lg font-extrabold mt-2">المواد الخاصة بطلاب الصيدلة</span>
              <span className="block text-xs mt-1 opacity-80">المواد، الأسئلة المؤتمتة، وملفات المقررات</span>
            </button>
          </div>
          <p className={`mt-auto pt-12 text-xs tracking-wide ${darkMode?"text-slate-400":"text-slate-500"}`}>التطبيق مطوَّر بواسطة محمد اعرابي</p>
        </main>
      )}
      {setupDone && section === 'tasks' && <div key="tasks-page" className="sdt-page-enter"><TasksApp darkMode={darkMode} setDarkMode={setDarkMode} onBack={() => setSection('home')} soundChoices={soundChoices} soundEnabled={appPreferences.soundEnabled} setSoundEnabled={enabled => updateAppPreferences({ soundEnabled: enabled })} clockSoundEnabled={appPreferences.clockSoundEnabled} clockSoundVolume={appPreferences.clockSoundVolume} clockSoundMode={appPreferences.clockSoundMode} /></div>}
      {setupDone && section === 'pharmacy' && (
        <div key="pharmacy-page" className="sdt-page-enter">
          <Suspense fallback={<main dir="rtl" className={`grid min-h-screen place-items-center ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}><p className="text-sm font-bold">جارٍ فتح المكتبة الصيدلانية...</p></main>}>
            <PharmacyHub darkMode={darkMode} user={firebaseUser} authReady={firebaseAuthReady} onHome={() => setSection('home')} onToggleTheme={() => setDarkMode(v => !v)} onOpenSettings={() => setShowAppSettings(true)} />
          </Suspense>
        </div>
      )}
      {setupDone && <NavigationDrawer open={showHomeDrawer && section === 'home'} onOpenChange={setShowHomeDrawer} active={setupDone && section === 'home'} darkMode={darkMode} unreadNotificationCount={unreadNotificationCount} hasUpdate={!!(updateInfo?.available || apkUpdateInfo?.available)} onNavigate={navigate} onNotifications={() => setShowNotificationCenter(true)} onUpdates={() => { setAppSettingsMode('update'); setShowAppSettings(true); }} onSettings={() => { setAppSettingsMode('all'); setShowAppSettings(true); }} reducedMotion={appPreferences.reducedMotion} />}
      {showNotificationCenter && <Suspense fallback={<div className="fixed inset-0 z-[220] grid place-items-center bg-slate-950/60 text-white">جارٍ فتح مركز الإشعارات...</div>}><NotificationCenter darkMode={darkMode} onClose={() => setShowNotificationCenter(false)} onUnreadCountChange={setUnreadNotificationCount} /></Suspense>}
      {showAppSettings && <Suspense fallback={<div className="fixed inset-0 z-[200] grid place-items-center bg-slate-950/35" role="status"><div className="rounded-2xl bg-white px-5 py-4 text-sm font-bold text-slate-800 shadow-xl">جارٍ فتح الإعدادات...</div></div>}><AppSettings darkMode={darkMode} mode={appSettingsMode} onClose={() => setShowAppSettings(false)} soundChoices={soundChoices} setSoundChoices={setSoundChoices} updateInfo={updateInfo} onUpdateInfo={setUpdateInfo} onApkUpdateInfo={setApkUpdateInfo} themeMode={appPreferences.themeMode} onThemeModeChange={themeMode => updateAppPreferences({ themeMode })} appPreferences={appPreferences} onUpdatePreferences={updateAppPreferences} /></Suspense>}
      {showInstallConsent && setupDone && <div className="fixed inset-0 z-[180] grid place-items-center bg-slate-950/75 p-5 backdrop-blur-sm"><section dir="rtl" role="dialog" aria-modal="true" aria-labelledby="apk-consent-title" className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl ${darkMode ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cyan-500/10 text-cyan-600"><DownloadCloud className="h-7 w-7"/></div><h2 id="apk-consent-title" className="mt-4 text-center text-lg font-black">السماح بتحديث التطبيق</h2><p className="mt-3 text-center text-xs leading-7 opacity-75">يمكن للتطبيق تنزيل تحديثات APK الرسمية. لتشغيل مُثبّت Android بعد التنزيل، يحتاج النظام إلى إذنك للسماح بتثبيت التطبيقات من هذا المصدر. لن يتم التثبيت دون تأكيدك داخل Android.</p><div className="mt-5 grid grid-cols-2 gap-2"><button type="button" disabled={installConsentBusy} onClick={acceptInstallConsent} className="min-h-12 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white disabled:opacity-50">{installConsentBusy ? 'جارٍ فتح الإعداد...' : 'قبول وفتح الإعداد'}</button><button type="button" onClick={declineInstallConsent} className={`min-h-12 rounded-xl border px-3 text-xs font-bold ${darkMode ? 'border-slate-600' : 'border-slate-300'}`}>رفض الآن</button></div><p className="mt-3 text-center text-[10px] leading-5 opacity-50">يمكنك تغيير القرار لاحقاً من شاشة تحديث التطبيق. رفض الإذن لا يوقف استخدام التطبيق أو تحديثات OTA.</p></section></div>}
    </div>
    </MotionConfig>
  );
}

export default App;
