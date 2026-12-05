import React, { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
const AppSettings = lazy(() => import('./AppSettings.jsx'));
import { readAppPreferences, normalizeAppPreferences, writeAppPreferences, resolveThemeMode } from './app-preferences.js';
import { DownloadCloud, RefreshCw, Menu } from 'lucide-react';
import { checkRemoteUpdate, checkLatestApkUpdate, notifyUpdaterReady, scheduleRemoteUpdate, getApkInstallPermission, requestApkInstallPermission } from './app-updates.js';
const PharmacyHub = lazy(() => import('./PharmacyHub.jsx'));
import NavigationDrawer from './NavigationDrawer.jsx';
import { getTasksForView } from './task-view.js';
import { getElapsedSeconds } from './timer-utils.js';
const NotificationCenter = lazy(() => import('./NotificationCenter.jsx'));
import { playStudySound, stopStudySound, requestStudyNotificationPermission, initializeRemotePushNotifications, scheduleTimerNotification, cancelTimerNotification, scheduleDailyReminder, cancelDailyReminder, showStudyNotification, DEFAULT_SOUND_CHOICES } from './study-notifications.js';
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
  return new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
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

function TasksApp({ darkMode, setDarkMode, onBack, onOpenSettings, soundChoices, soundEnabled, setSoundEnabled }) {
  // حالة المصادقة والمستخدم
  const [tasksView, setTasksView] = useState('tasks');
  const [taskListMode, setTaskListMode] = useState('day');
  const taskSwipeStartRef = useRef(null);
  const handleTasksTouchStart = event => {
    if (event.touches.length !== 1) { taskSwipeStartRef.current = null; return; }
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('button,a,input,textarea,select,[role="button"],[role="dialog"]')) { taskSwipeStartRef.current = null; return; }
    taskSwipeStartRef.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  };
  const handleTasksTouchEnd = event => {
    const start = taskSwipeStartRef.current;
    taskSwipeStartRef.current = null;
    if (!start || !event.changedTouches?.length) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.25) setTasksView(dx > 0 ? 'tasks' : 'focus');
  };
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
  const [timerMode, setTimerMode] = useState('focus'); // focus | break
  const [secondsLeft, setSecondsLeft] = useState(() => readAppPreferences().focusDuration * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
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
  const sessionElapsedSecondsRef = useRef(0);
  const sessionRunBaseSecondsRef = useRef(0);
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

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth error:', err);
        setSyncError('تعذر الاتصال بخدمة الحفظ السحابي، يمكنك المتابعة محلياً.');
      } finally {
        setAuthLoading(false);
      }
    };

    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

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
      setSecondsLeft(remaining);
      if (remaining === 0 && !completed) {
        completed = true;
        sessionElapsedSecondsRef.current = elapsedBeforeRun + Math.max(0, Math.floor((timerDeadlineRef.current - runStartedAt) / 1000));
        setIsTimerRunning(false);
        handleTimerComplete();
      }
    };
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [isTimerRunning, timerMode, focusDuration, breakDuration, linkedTaskId]);

  const logStudyMinutes = async (minutes, taskId = '') => {
    if (minutes <= 0) return false;
    const todayKey = formatDateKey(new Date());
    const logEntry = {
      date: todayKey,
      minutes,
      taskId: taskId || null,
      createdAt: Date.now(),
    };

    if (user && db) {
      try {
        await addDoc(
          collection(db, 'artifacts', appId, 'users', user.uid, 'studyLogs'),
          logEntry
        );
        if (taskId) {
          const targetTask = tasks.find((t) => t.id === taskId);
          if (targetTask) {
            await updateDoc(
              doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', taskId),
              {
                loggedMinutes: (targetTask.loggedMinutes || 0) + minutes,
              }
            );
          }
        }
        return true;
      } catch (err) {
        console.error('Error logging study time:', err);
        setSyncError('تعذر تسجيل جلسة الدراسة في السحابة.');
        showToast('فشل تسجيل وقت الدراسة في Firebase؛ لم نؤكد حفظ الجلسة.', 'error');
        return false;
      }
    } else {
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
    }
  };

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
    const elapsedMins = Math.floor(sessionElapsedSecondsRef.current / 60);
    if (elapsedMins < 1) {
      showToast('أكمل دقيقة واحدة على الأقل لتسجيل الوقت.', 'info');
      return;
    }
    const saved = await logStudyMinutes(elapsedMins, linkedTaskId);
    if (!saved) return;
    sessionElapsedSecondsRef.current = 0;
    sessionRunBaseSecondsRef.current = 0;
    if (isTimerRunning) sessionRunStartedAtRef.current = Date.now();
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

  const handleToggleTimerRunning = () => {
    if (isTimerRunning) {
      sessionElapsedSecondsRef.current = getElapsedSeconds(
        sessionRunBaseSecondsRef.current,
        sessionRunStartedAtRef.current,
        Date.now()
      );
      setIsTimerRunning(false);
    } else {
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

            <button onClick={onOpenSettings} aria-label="إعدادات التطبيق" title="إعدادات التطبيق" className={`p-2.5 rounded-xl border ${darkMode ? 'bg-slate-800 border-slate-700 text-indigo-300' : 'bg-slate-100 border-slate-200 text-indigo-700'}`}><Settings className="w-5 h-5" /></button>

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
      <main onTouchStart={handleTasksTouchStart} onTouchEnd={handleTasksTouchEnd} className="sdt-workspace max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <section className={`sdt-workspace-switch ${darkMode ? 'sdt-workspace-switch-dark' : 'sdt-workspace-switch-light'}`} aria-label="التنقل بين المهام والتركيز">
          <button type="button" onClick={() => setTasksView('tasks')} aria-pressed={tasksView === 'tasks'} className={tasksView === 'tasks' ? 'sdt-workspace-tab sdt-workspace-tab-active' : 'sdt-workspace-tab'}><CheckCircle2 className="h-4 w-4"/> المهام</button>
          <button type="button" onClick={() => setTasksView('focus')} aria-pressed={tasksView === 'focus'} className={tasksView === 'focus' ? 'sdt-workspace-tab sdt-workspace-tab-active' : 'sdt-workspace-tab'}><Timer className="h-4 w-4"/> التركيز</button>
          <span className="sdt-workspace-hint"><span className="sdt-swipe-glyph" aria-hidden="true">‹ ›</span> اسحب يميناً أو يساراً للتنقل</span>
        </section>
        {tasksView === 'tasks' && taskListMode === 'day' && (
          <>
        {/* شريط التاريخ والتنقل بين الأيام */}
        <section
          className={`p-4 sm:p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
            darkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                darkMode
                  ? 'bg-indigo-500/15 text-indigo-400'
                  : 'bg-indigo-50 text-indigo-600'
              }`}
            >
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold">
                  {formatArabicDate(selectedDate)}
                </h2>
                {isToday && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                    اليوم
                  </span>
                )}
              </div>
              <p
                className={`text-xs mt-0.5 ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {stats.total === 0
                  ? 'لا توجد مهام مجدولة لهذا اليوم بعد'
                  : `أنجزت ${stats.completed} من أصل ${stats.total} مهام`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => shiftDate(-1)}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
              }`}
              title="اليوم السابق"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500 ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            />

            <button
              onClick={() => shiftDate(1)}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                darkMode
                  ? 'bg-slate-800 border-slate-700 hover:bg-slate-700'
                  : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
              }`}
              title="اليوم التالي"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {!isToday && (
              <button
                onClick={() => setSelectedDate(formatDateKey(new Date()))}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  darkMode
                    ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/25'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                }`}
              >
                العودة لليوم
              </button>
            )}
          </div>
        </section>

        {/* بطاقات الإحصائيات وشريط التقدم */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* نسبة الإنجاز */}
          <div
            className={`p-5 rounded-2xl border ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className={`text-sm font-medium ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                الإنجاز اليومي
              </span>
              <Target className="w-5 h-5 text-indigo-500" />
            </div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-2xl font-extrabold">{stats.progress}%</span>
              <span
                className={`text-xs ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {stats.completed}/{stats.total} مهمة
              </span>
            </div>
            <div
              className={`w-full h-2.5 rounded-full overflow-hidden ${
                darkMode ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              <div
                className="h-full rounded-full bg-gradient-to-l from-indigo-500 to-violet-500 transition-all duration-500"
                style={{ width: `${stats.progress}%` }}
              />
            </div>
          </div>

          {/* المهام المكتملة */}
          <div
            className={`p-5 rounded-2xl border ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className={`text-sm font-medium ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                المهام المكتملة
              </span>
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-500">
              {stats.completed}
            </div>
            <p
              className={`text-xs mt-1 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              استمر في هذا التقدم الرائع
            </p>
          </div>

          {/* المهام المتبقية */}
          <div
            className={`p-5 rounded-2xl border ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className={`text-sm font-medium ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                المهام المتبقية
              </span>
              <Flame className="w-5 h-5 text-amber-500" />
            </div>
            <div className="text-2xl font-extrabold text-amber-500">
              {stats.remaining}
            </div>
            <p
              className={`text-xs mt-1 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              الوقت المقدر: {formatMinutesArabic(stats.estimatedToday)}
            </p>
          </div>

          {/* وقت الدراسة المسجل */}
          <div
            className={`p-5 rounded-2xl border ${
              darkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className={`text-sm font-medium ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                وقت الدراسة المسجل
              </span>
              <Clock className="w-5 h-5 text-violet-500" />
            </div>
            <div className="text-2xl font-extrabold text-violet-500">
              {formatMinutesArabic(stats.loggedToday)}
            </div>
            <p
              className={`text-xs mt-1 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              عبر مؤقت التركيز اليوم
            </p>
          </div>
        </section>

          </>
        )}

        {/* الشبكة الرئيسية: قائمة المهام (يمين) + مؤقت بومودورو (يسار) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* عمود المهام والفلاتر */}
          <div className={`lg:col-span-12 space-y-4 sdt-workspace-pane ${tasksView === 'tasks' ? 'sdt-workspace-pane-active' : 'hidden'}`} aria-hidden={tasksView !== 'tasks'}>
            <section className="sdt-task-hub">
              <div>
                <p className="sdt-eyebrow">مساحة الإنجاز</p>
                <h2>رتّب أولوياتك، وأنجز الأهم</h2>
                <p>التقط أفكارك، رتّب يومك، وتابع ما أنجزته من مساحة واحدة.</p>
              </div>
              <div className="sdt-task-scopes" role="tablist" aria-label="نطاق عرض المهام">
                {[
                  { id: 'day', label: 'اليوم' },
                  { id: 'inbox', label: 'الوارد' },
                  { id: 'upcoming', label: 'القادمة' },
                  { id: 'overdue', label: 'المتأخرة' },
                  { id: 'all', label: 'الكل' },
                ].map((scope) => (
                  <button key={scope.id} type="button" role="tab" aria-selected={taskListMode === scope.id} className={taskListMode === scope.id ? 'active' : ''} onClick={() => { setTaskListMode(scope.id); if (scope.id === 'day') setSelectedDate(formatDateKey(new Date())); }}>
                    <span>{scope.label}</span>
                    <span className="sdt-scope-count">{getTasksForView(tasks, scope.id, selectedDate, formatDateKey(new Date())).length}</span>
                  </button>
                ))}
              </div>
            </section>
            {/* شريط البحث والفلاتر */}
            <div
              className={`p-4 rounded-2xl border space-y-3 ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex flex-col sm:flex-row gap-3">
                {/* البحث */}
                <div className="relative flex-1">
                  <Search
                    className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 ${
                      darkMode ? 'text-slate-400' : 'text-slate-400'
                    }`}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث عن مهمة أو مادة أو ملاحظة..."
                    className={`w-full pr-10 pl-4 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500'
                        : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400'
                    }`}
                  />
                </div>

                {/* فلتر المادة */}
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className={`px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-100'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <option value="all">كل المواد</option>
                  {allSubjects.map((subj) => (
                    <option key={subj.id} value={subj.id}>
                      {subj.name}
                    </option>
                  ))}
                </select>

                {/* فلتر الأولوية */}
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className={`px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-100'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <option value="all">كل الأولويات</option>
                  <option value="high">أولوية عالية</option>
                  <option value="medium">أولوية متوسطة</option>
                  <option value="low">أولوية منخفضة</option>
                </select>
              </div>

              {/* أزرار فلترة الحالة */}
              <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  {[
                    { key: 'all', label: 'الكل' },
                    { key: 'pending', label: 'قيد التنفيذ' },
                    { key: 'completed', label: 'مكتملة' },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        statusFilter === tab.key
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : darkMode
                          ? 'text-slate-400 hover:bg-slate-800'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {(statusFilter !== 'all' ||
                  subjectFilter !== 'all' ||
                  priorityFilter !== 'all' ||
                  searchQuery) && (
                  <button
                    onClick={() => {
                      setStatusFilter('all');
                      setSubjectFilter('all');
                      setPriorityFilter('all');
                      setSearchQuery('');
                    }}
                    className="text-xs text-indigo-500 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Filter className="w-3.5 h-3.5" />
                    إعادة ضبط الفلاتر
                  </button>
                )}
              </div>
            </div>

            {/* قائمة المهام */}
            <div className="space-y-3">
              {filteredTasks.length === 0 ? (
                <div
                  className={`p-10 rounded-2xl border border-dashed text-center ${
                    darkMode
                      ? 'bg-slate-900/50 border-slate-800'
                      : 'bg-white border-slate-300'
                  }`}
                >
                  <div
                    className={`w-14 h-14 mx-auto mb-3 rounded-2xl flex items-center justify-center ${
                      darkMode
                        ? 'bg-slate-800 text-indigo-400'
                        : 'bg-indigo-50 text-indigo-600'
                    }`}
                  >
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold mb-1">
                    {tasksForListMode.length === 0
                      ? (taskListMode === 'upcoming' ? 'لا توجد مهام قادمة' : 'لا توجد مهام في هذا العرض')
                      : 'لا توجد مهام مطابقة للبحث أو الفلتر'}
                  </h3>
                  <p
                    className={`text-sm mb-4 ${
                      darkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {tasksForListMode.length === 0
                      ? 'أضف مهمة جديدة لتنظيم دراستك وخطواتك القادمة.'
                      : 'جرّب تغيير خيارات الفلترة أو البحث بكلمات أخرى.'}
                  </p>
                  {tasksForListMode.length === 0 && (
                    <button
                      onClick={openAddTaskModal}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      إضافة مهمة جديدة
                    </button>
                  )}
                </div>
              ) : (
                filteredTasks.map((task) => {
                  const subj = getSubjectById(task.subjectId);
                  const prio = PRIORITIES[task.priority] || PRIORITIES.medium;
                  const isLinked = linkedTaskId === task.id;

                  return (
                    <div
                      key={task.id}
                      className={`animate-fade-up group p-4 rounded-2xl border transition-all ${
                        darkMode
                          ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
                          : 'bg-white border-slate-200 hover:border-indigo-200 shadow-sm'
                      } ${task.completed ? 'opacity-70' : ''} ${
                        isLinked ? 'ring-2 ring-indigo-500/60' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        {/* زر إكمال المهمة */}
                        <button
                          onClick={() => handleToggleTaskComplete(task)}
                          className="mt-0.5 shrink-0 transition-transform active:scale-90 cursor-pointer"
                          aria-label={task.completed ? 'إلغاء الإكمال' : 'تحديد كمكتملة'}
                        >
                          {task.completed ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                          ) : (
                            <Circle
                              className={`w-6 h-6 ${
                                darkMode
                                  ? 'text-slate-600 hover:text-indigo-400'
                                  : 'text-slate-300 hover:text-indigo-600'
                              }`}
                            />
                          )}
                        </button>

                        {/* تفاصيل المهمة */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <h3
                              className={`text-base font-bold break-words ${
                                task.completed ? 'line-through text-slate-400' : ''
                              }`}
                            >
                              {task.title}
                            </h3>
                            {isLinked && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500">
                                <Timer className="w-3 h-3" />
                                مرتبطة بالمؤقت
                              </span>
                            )}
                          </div>

                          {/* الشارات: المادة، الأولوية، المدة */}
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold"
                              style={{
                                backgroundColor: `${subj.color}20`,
                                color: subj.color,
                              }}
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: subj.color }}
                              />
                              {subj.name}
                            </span>

                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium ${
                                darkMode ? prio.badgeDark : prio.badgeLight
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${prio.dot}`} />
                              أولوية {prio.label}
                            </span>

                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${
                                darkMode
                                  ? 'bg-slate-800 text-slate-300'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5" />
                              {task.estimatedMinutes} دقيقة
                            </span>

                            {task.loggedMinutes > 0 && (
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${
                                  darkMode
                                    ? 'bg-violet-950/60 text-violet-300'
                                    : 'bg-violet-50 text-violet-700'
                                }`}
                              >
                                <Timer className="w-3.5 h-3.5" />
                                مسجل: {task.loggedMinutes} د
                              </span>
                            )}
                          </div>

                          {/* الملاحظات */}
                          {task.notes && (
                            <p
                              className={`mt-2.5 text-xs leading-relaxed flex items-start gap-1.5 ${
                                darkMode ? 'text-slate-400' : 'text-slate-500'
                              }`}
                            >
                              <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-70" />
                              <span>{task.notes}</span>
                            </p>
                          )}
                        </div>

                        {/* أزرار التحكم بالمهمة */}
                        <div className="flex items-center gap-1 shrink-0">
                          {!task.completed && (
                            <button
                              onClick={() => {
                                setLinkedTaskId(isLinked ? '' : task.id);
                                if (!isLinked) {
                                  showToast(`تم ربط المؤقت بمهمة "${task.title}"`, 'info');
                                }
                              }}
                              title={
                                isLinked ? 'إلغاء الربط بالمؤقت' : 'تركيز على هذه المهمة'
                              }
                              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                isLinked
                                  ? 'bg-indigo-600 text-white'
                                  : darkMode
                                  ? 'text-slate-400 hover:bg-slate-800 hover:text-indigo-400'
                                  : 'text-slate-400 hover:bg-indigo-50 hover:text-indigo-600'
                              }`}
                            >
                              <Timer className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => openEditTaskModal(task)}
                            title="تعديل المهمة"
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              darkMode
                                ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                            }`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => setDeleteConfirmTask(task)}
                            title="حذف المهمة"
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              darkMode
                                ? 'text-slate-400 hover:bg-rose-950/60 hover:text-rose-400'
                                : 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                            }`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* عمود مؤقت بومودورو (التركيز) */}
          <aside className={`lg:col-span-12 w-full max-w-4xl mx-auto space-y-5 sdt-focus-page sdt-workspace-pane ${tasksView === 'focus' ? 'sdt-workspace-pane-active' : 'hidden'}`} aria-hidden={tasksView !== 'focus'}>
            <section className="sdt-focus-intro">
              <span className="sdt-focus-orb"><Timer className="h-6 w-6"/></span>
              <div><p className="sdt-eyebrow">مساحة العمل العميق</p><h2>جلسة واحدة. مهمة واحدة. انتباه كامل.</h2><p>اختر ما تريد إنجازه، ثم ابدأ جلستك دون تشتيت.</p></div>
            </section>
            <div className={`sdt-focus-card p-5 rounded-2xl border ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200 shadow-sm'
              }`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center text-white">
                    <Timer className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base">مؤقت التركيز</h2>
                    <p
                      className={`text-xs ${
                        darkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      تقنية بومودورو للدراسة
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowTimerSettings((prev) => !prev)}
                  className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                  title="إعدادات المؤقت"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>

              {/* إعدادات مدة التركيز والاستراحة */}
              {showTimerSettings && (
                <div className={`mb-4 p-4 rounded-xl border space-y-3 ${darkMode ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                  <TimerSettingsPanel darkMode={darkMode} focusDuration={focusDuration} breakDuration={breakDuration} onApply={handleApplyTimerSettings} onCancel={() => setShowTimerSettings(false)} />
                  <div className="border-t border-slate-300/40 pt-3 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div><p className="text-sm font-bold">المؤثرات الصوتية</p><p className="text-xs opacity-65">نغمات مخصصة للتركيز والإنجاز والتذكير</p></div>
                      <input aria-label="تفعيل المؤثرات الصوتية" type="checkbox" checked={soundEnabled} onChange={(e) => setSoundEnabled(e.target.checked)} className="w-5 h-5 accent-indigo-600" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => playStudySound('focus')} className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold">تجربة نغمة المؤقت</button>
                      <button type="button" onClick={() => playStudySound('task')} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">تجربة نغمة الإنجاز</button>
                      <button type="button" onClick={() => playStudySound('reminder')} className="px-3 py-2 rounded-lg bg-amber-500 text-white text-xs font-bold">تجربة التذكير</button>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div><p className="text-sm font-bold">الإشعارات الحقيقية</p><p className="text-xs opacity-65">تصل من Android حتى عند تصغير التطبيق</p></div>
                      <button type="button" onClick={enableStudyNotifications} className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold">تفعيل الإذن</button>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <label htmlFor="study-reminder-time" className="text-sm font-semibold">موعد التذكير اليومي</label>
                      <input id="study-reminder-time" type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} className="rounded-lg border px-2 py-2 text-sm text-slate-900" />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-sm font-semibold flex items-center gap-2"><input type="checkbox" checked={reminderEnabled} onChange={(e) => setReminderEnabled(e.target.checked)} className="w-4 h-4 accent-indigo-600" /> تذكير دراسي يومي</label>
                      <button type="button" onClick={saveDailyReminder} className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold">حفظ التذكير</button>
                    </div>
                    <p className="text-[11px] opacity-60">تعمل تنبيهات المؤقت المجدولة من نظام Android. قد تحتاج بعض الأجهزة إلى استثناء التطبيق من تحسين البطارية لضمان أفضل موثوقية.</p>
                  </div>
                </div>
              )}

              {/* تبديل وضع التركيز / الاستراحة */}
              <div
                className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl mb-5 ${
                  darkMode ? 'bg-slate-800' : 'bg-slate-100'
                }`}
              >
                <button
                  onClick={() => handleSwitchTimerMode('focus')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    timerMode === 'focus'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : darkMode
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  تركيز ({focusDuration} د)
                </button>
                <button
                  onClick={() => handleSwitchTimerMode('break')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    timerMode === 'break'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : darkMode
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Coffee className="w-3.5 h-3.5" />
                  استراحة ({breakDuration} د)
                </button>
              </div>

              {/* عرض الوقت الدائري */}
              <div className="relative flex flex-col items-center justify-center py-4">
                <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke={darkMode ? '#1e293b' : '#f1f5f9'}
                      strokeWidth="8"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="52"
                      fill="none"
                      stroke={timerMode === 'focus' ? '#6366f1' : '#10b981'}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 52}
                      strokeDashoffset={
                        2 * Math.PI * 52 * (1 - timerProgressPercent / 100)
                      }
                      className="transition-all duration-500"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                      className="text-5xl sm:text-6xl font-black tracking-wider"
                      dir="ltr"
                    >
                      {formattedTimer}
                    </span>
                    <span
                      className={`text-xs mt-1 font-medium ${
                        darkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {timerMode === 'focus' ? 'وقت التركيز' : 'وقت الاستراحة'}
                    </span>
                  </div>
                </div>
              </div>

              {/* ربط المؤقت بمهمة */}
              <div className="mt-2 mb-4">
                <label
                  className={`block text-xs font-semibold mb-1.5 ${
                    darkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  المهمة المرتبطة بالمؤقت:
                </label>
                <select
                  value={linkedTaskId}
                  onChange={(e) => setLinkedTaskId(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500 ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-100'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <option value="">-- دراسة عامة (بدون مهمة محددة) --</option>
                  {tasks
                    .filter((t) => !t.completed)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              </div>

              {/* أزرار التحكم بالمؤقت */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleToggleTimerRunning}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm text-white shadow-md transition-all active:scale-95 cursor-pointer ${
                    isTimerRunning
                      ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20'
                      : timerMode === 'focus'
                      ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25'
                      : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/25'
                  }`}
                >
                  {isTimerRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      إيقاف مؤقت
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      {secondsLeft ===
                      (timerMode === 'focus' ? focusDuration : breakDuration) * 60
                        ? 'ابدأ الآن'
                        : 'استئناف'}
                    </>
                  )}
                </button>

                <button
                  onClick={handleResetTimer}
                  title="إعادة ضبط"
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* زر تسجيل الوقت المنقضي يدوياً */}
              {timerMode === 'focus' && (
                <button
                  onClick={handleManualLogTimer}
                  className={`w-full mt-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    darkMode
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  تسجيل الدقائق المنقضية الآن
                </button>
              )}

              {/* الصوت والإشعارات الحقيقية */}
              <section className={`mt-4 rounded-2xl border p-3 space-y-3 ${
                darkMode ? 'border-slate-700 bg-slate-800/60' : 'border-slate-200 bg-slate-50'
              }`}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold">الصوت والتفاعلات</p>
                    <p className={`text-[11px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>نقرة للأزرار ونغمات للإنجاز والمؤقت</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={soundEnabled}
                    onClick={() => setSoundEnabled((value) => !value)}
                    className={`min-w-12 h-7 rounded-full p-1 transition-colors ${soundEnabled ? 'bg-indigo-600' : 'bg-slate-400'}`}
                    aria-label="تشغيل أو إيقاف المؤثرات الصوتية"
                  >
                    <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${soundEnabled ? 'translate-x-0' : '-translate-x-5'}`} />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => playStudySound('focus')} className="rounded-xl border border-indigo-300/50 px-2 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300">معاينة رنين المؤقت</button>
                  <button type="button" onClick={() => playStudySound('task')} className="rounded-xl border border-emerald-300/50 px-2 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-300">معاينة إنجاز المهمة</button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold">إشعارات الجهاز</p>
                    <p className={`text-[11px] ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      {notificationPermission === 'granted' ? 'الإذن مفعّل' : 'يلزم السماح من نافذة Android'}
                    </p>
                  </div>
                  <button type="button" onClick={enableStudyNotifications} className="shrink-0 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white">تفعيل الإشعارات</button>
                </div>
                <div className="border-t border-slate-300/40 pt-3 space-y-2">
                  <label className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span>تذكير دراسي يومي</span>
                    <input type="checkbox" checked={reminderEnabled} onChange={(e) => setReminderEnabled(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
                  </label>
                  <div className="flex items-center gap-2">
                    <input aria-label="وقت التذكير اليومي" type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-800" />
                    <button type="button" onClick={saveDailyReminder} className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-white">حفظ</button>
                  </div>
                </div>
                <p className={`text-[10px] leading-5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>يمكنك رفض الإذن من Android؛ عندها لن تعمل إشعارات الخلفية. لا يستطيع التطبيق تجاوز اختيارك أو فرض السماح.</p>
              </section>
            </div>
          </aside>
        </div>
        <div className="sdt-swipe-rail" aria-hidden="true"><span className={tasksView === 'tasks' ? 'sdt-swipe-dot sdt-swipe-dot-active' : 'sdt-swipe-dot'}/><span className={tasksView === 'focus' ? 'sdt-swipe-dot sdt-swipe-dot-active' : 'sdt-swipe-dot'}/></div>
      </main>

      {/* ==========================================
          نافذة إضافة / تعديل مهمة (Modal)
         ========================================== */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div
            className={`animate-fade-up w-full max-w-lg rounded-2xl border p-6 shadow-2xl max-h-[90vh] overflow-y-auto ${
              darkMode
                ? 'bg-slate-900 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-extrabold">
                {editingTask ? 'تعديل المهمة الدراسية' : 'إضافة مهمة دراسية جديدة'}
              </h3>
              <button
                onClick={() => setIsTaskModalOpen(false)}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTask} className="space-y-4">
              {/* عنوان المهمة */}
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  عنوان المهمة <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={taskForm.title}
                  onFocus={() => { setTaskTitleQuery(taskForm.title); setShowTaskTitleSuggestions(true); }}
                  onBlur={() => window.setTimeout(() => setShowTaskTitleSuggestions(false), 140)}
                  onChange={(e) => {
                    setTaskForm((prev) => ({ ...prev, title: e.target.value }));
                    setTaskTitleQuery(e.target.value);
                    setShowTaskTitleSuggestions(true);
                  }}
                  placeholder="اكتب المهمة؛ ستظهر اقتراحات من مهامك السابقة"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-100'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
                {showTaskTitleSuggestions && taskTitleQuery.trim() && (() => {
                  const query = taskTitleQuery.trim().toLocaleLowerCase('ar');
                  const suggestions = tasks.map((task) => task.title)
                    .filter((title, index, list) => title && list.indexOf(title) === index)
                    .filter((title) => title.toLocaleLowerCase('ar').includes(query))
                    .slice(0, 5);
                  return suggestions.length ? (
                    <div className={darkMode ? "mt-1 rounded-xl border border-slate-700 bg-slate-900 p-2 space-y-1" : "mt-1 rounded-xl border border-slate-200 bg-white p-2 space-y-1"}>
                      {suggestions.map((title) => (
                        <button key={title} type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setTaskForm((prev) => ({ ...prev, title }));
                            setTaskTitleQuery('');
                            setShowTaskTitleSuggestions(false);
                          }}
                          className={darkMode ? "block min-h-10 w-full rounded-lg px-3 text-right text-xs hover:bg-slate-800" : "block min-h-10 w-full rounded-lg px-3 text-right text-xs hover:bg-indigo-50"}>{title}</button>
                      ))}
                    </div>
                  ) : null;
                })()}
              </div>

              {/* نوع النشاط أو المادة: اقتراحات عامة وكتابة حرة */}
              <div className="relative">
                <label className="block text-sm font-semibold mb-1.5">نوع النشاط / المادة</label>
                <input
                  type="text"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={showSubjectSuggestions}
                  value={taskForm.subjectName || ''}
                  onFocus={() => setShowSubjectSuggestions(true)}
                  onBlur={() => window.setTimeout(() => setShowSubjectSuggestions(false), 140)}
                  onChange={(e) => {
                    const value = e.target.value;
                    const match = [...ACTIVITY_PRESETS, ...DEFAULT_SUBJECTS, ...customSubjects]
                      .find((item) => item.name.toLocaleLowerCase('ar') === value.trim().toLocaleLowerCase('ar'));
                    setTaskForm((prev) => ({ ...prev, subjectName: value, subjectId: match?.id || prev.subjectId }));
                    setShowSubjectSuggestions(true);
                  }}
                  placeholder="مثلاً: دراسة، زيارة، حضور بودكاست، أو اكتب ما تريد..."
                  className={darkMode ? "w-full px-3.5 py-2.5 rounded-xl border text-sm bg-slate-800 border-slate-700 text-slate-100" : "w-full px-3.5 py-2.5 rounded-xl border text-sm bg-slate-50 border-slate-200 text-slate-900"}
                />
                {showSubjectSuggestions && (() => {
                  const query = (taskForm.subjectName || '').trim().toLocaleLowerCase('ar');
                  const options = [...ACTIVITY_PRESETS, ...DEFAULT_SUBJECTS, ...customSubjects]
                    .filter((item, index, list) => list.findIndex((x) => x.name === item.name) === index)
                    .filter((item) => !query || item.name.toLocaleLowerCase('ar').includes(query))
                    .slice(0, 8);
                  return options.length ? (
                    <div role="listbox" className={darkMode ? "absolute z-20 top-full mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 p-2 grid grid-cols-2 gap-2 shadow-xl" : "absolute z-20 top-full mt-1 w-full rounded-xl border border-slate-200 bg-white p-2 grid grid-cols-2 gap-2 shadow-xl"}>
                      {options.map((item) => (
                        <button key={item.id} type="button" role="option"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setTaskForm((prev) => ({ ...prev, subjectId: item.id, subjectName: item.name }));
                            setShowSubjectSuggestions(false);
                          }}
                          className={darkMode ? "min-h-10 rounded-lg px-3 text-right text-xs font-semibold bg-slate-800 hover:bg-indigo-900" : "min-h-10 rounded-lg px-3 text-right text-xs font-semibold bg-slate-50 hover:bg-indigo-50"}>{item.name}</button>
                      ))}
                    </div>
                  ) : null;
                })()}
                <p className="mt-1 text-[11px] opacity-60">اكتب أي تصنيف من اختيارك؛ سيُحفظ تلقائياً ويظهر ضمن اقتراحاتك لاحقاً.</p>
              </div>

              {/* الأولوية والمدة والتاريخ */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">الأولوية</label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) =>
                      setTaskForm((prev) => ({ ...prev, priority: e.target.value }))
                    }
                    className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 text-slate-100'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value="high">عالية</option>
                    <option value="medium">متوسطة</option>
                    <option value="low">منخفضة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    المدة (بالدقائق)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="480"
                    step="5"
                    value={taskForm.estimatedMinutes}
                    onChange={(e) =>
                      setTaskForm((prev) => ({
                        ...prev,
                        estimatedMinutes: e.target.value,
                      }))
                    }
                    className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 text-slate-100'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold mb-1.5">التاريخ</label>
                  <input
                    type="date"
                    value={taskForm.date}
                    onChange={(e) =>
                      setTaskForm((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${
                      darkMode
                        ? 'bg-slate-800 border-slate-700 text-slate-100'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              {/* ملاحظات اختيارية */}
              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  ملاحظات (اختياري)
                </label>
                <textarea
                  rows={3}
                  value={taskForm.notes}
                  onChange={(e) =>
                    setTaskForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="أضف أرقام الصفحات، روابط، أو نقاط مهمة للمراجعة..."
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-indigo-500 resize-none ${
                    darkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-100'
                      : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              {/* أزرار الحفظ والإلغاء */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    darkMode
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                >
                  {editingTask ? 'حفظ التعديلات' : 'إضافة المهمة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
  const [showHomeDrawer, setShowHomeDrawer] = useState(false);
  const [showNotificationCenter, setShowNotificationCenter] = useState(false);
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

  const runManualRefresh = async () => {
    if (isRefreshing) return;
    const startedAt = Date.now();
    setIsRefreshing(true);
    setPullDistance(0);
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
      setPullDistance(0);
    }
  };

  const handleHomeTouchStart = event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!isHomeAtTop() || event.touches.length !== 1 || isRefreshing ||
        target?.closest('button,a,input,textarea,select,[data-no-pull-refresh]')) {
      pullStartRef.current = null;
      return;
    }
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
    if (dy < 0) { pullStartRef.current = null; setPullDistance(0); return; }

    // Lock the gesture to its dominant axis early to avoid triggering on diagonal swipes.
    if (!start.axis && Math.max(dx, dy) >= 9) {
      if (dx > dy * 0.88) {
        start.axis = 'horizontal';
        setPullDistance(0);
        return;
      }
      if (dy > dx * 1.12) start.axis = 'vertical';
    }
    if (start.axis !== 'vertical') return;
    setPullDistance(Math.min(116, Math.pow(dy, 0.9) * 1.55));
  };

  const handleHomeTouchEnd = event => {
    const start = pullStartRef.current;
    pullStartRef.current = null;
    if (!start || !event.changedTouches?.length) { setPullDistance(0); return; }
    const touch = event.changedTouches[0];
    const dy = touch.clientY - start.y;
    const dx = Math.abs(touch.clientX - start.x);
    const verticalIntent = start.axis === 'vertical' || dy > dx * 1.12;
    if (verticalIntent && dy >= 78 && dx <= Math.max(34, dy * 0.62) && isHomeAtTop()) {
      runManualRefresh();
    } else {
      setPullDistance(0);
    }
  };

  const handleHomeTouchCancel = () => {
    pullStartRef.current = null;
    setPullDistance(0);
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
  const navigate = next => { window.history.pushState({ appSection: next }, ''); setSection(next); };
  const finishSetup = async ask => { if (ask) { const status = await requestStudyNotificationPermission(); setPermissionStatus(status); if (status !== 'granted') return; await initializeRemotePushNotifications(true); } localStorage.setItem('sdt_first_run_done', 'true'); setSetupDone(true); };
  return (
    <div dir="rtl" className={`min-h-screen ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {showSplash && <div className={`sdt-splash ${darkMode ? "sdt-splash-dark" : "sdt-splash-light"} ${splashExiting ? "sdt-splash-exit" : ""}`} onAnimationEnd={event => { if (event.target === event.currentTarget && splashExiting) setShowSplash(false); }} role="status" aria-label="جارٍ تشغيل التطبيق"><div className="sdt-orb-scene"><div className="sdt-orbit sdt-orbit-one" /><div className="sdt-orbit sdt-orbit-two" /><div className="sdt-orb"><span className="sdt-orb-glint" /></div><div className="sdt-orb-shadow" /></div><div className="sdt-splash-title">Pharma Plus</div><div className="sdt-splash-caption">مساحتك الذكية للدراسة والإنجاز</div></div>}
      {!setupDone && <main className={`min-h-screen grid place-items-center p-6 ${darkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}><section className={`w-full max-w-md rounded-3xl border p-7 shadow-xl ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}><div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-indigo-600 text-white"><Settings className="h-8 w-8"/></div><h1 className="text-2xl font-black text-center">تهيئة التطبيق لأول مرة</h1><p className="mt-3 text-sm leading-7 text-center opacity-70">عند تشغيل التطبيق سيطلب Android إذن الإشعارات لتعمل تنبيهات المؤقت والتذكيرات. عند اختيار ملف PDF أو صورة، سيعرض Android منتقي الملفات الآمن دون منح التطبيق صلاحية الوصول الشامل إلى ذاكرة الهاتف. وسيُطلب إذن تثبيت التطبيقات فقط عند تنفيذ تحديث APK.</p><button onClick={() => finishSetup(true)} className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white">{permissionStatus === "denied" ? "إعادة طلب الإذن" : "تفعيل الإشعارات والدخول"}</button>{permissionStatus === 'denied' && <p className="mt-3 text-xs text-amber-600">لم يُمنح الإذن بعد. أعد المحاولة، أو تحقق من خيار الإشعارات في نافذة Android إذا كان النظام قد منع الطلب مجدداً.</p>}{permissionStatus === "denied" && <button onClick={() => finishSetup(false)} className="mt-2 w-full rounded-xl border border-slate-300/50 px-4 py-3 text-xs font-bold opacity-75">الدخول بوضع محدود دون إشعارات</button>}</section></main>}
      {setupDone && section === 'home' && (
        <main onTouchStart={handleHomeTouchStart} onTouchMove={handleHomeTouchMove} onTouchEnd={handleHomeTouchEnd} onTouchCancel={handleHomeTouchCancel} className={`sdt-home-screen touch-pan-y ${(splashExiting || !showSplash) ? 'sdt-home-reveal' : ''} min-h-screen flex flex-col items-center justify-center px-5 py-10 bg-gradient-to-br ${darkMode?"from-slate-950 via-slate-900 to-indigo-950 text-slate-100":"from-slate-50 via-white to-indigo-50 text-slate-900"}`}>
          {(pullDistance > 2 || isRefreshing) && <div className={`sdt-pull-indicator ${darkMode ? 'sdt-pull-indicator-dark' : 'sdt-pull-indicator-light'}`} style={{ transform: `translate3d(-50%, ${isRefreshing ? 0 : Math.min(42, pullDistance * 0.34)}px, 0)`, opacity: isRefreshing ? 1 : Math.min(1, pullDistance / 36) }} role="status" aria-live="polite"><span className="sdt-pharmacy-symbol">⚕</span><span>{isRefreshing ? 'جارٍ فحص التحديثات...' : pullDistance > 68 ? 'أفلت الآن لبدء الفحص' : 'اسحب للأسفل للتحديث'}</span>{isRefreshing && <span className="sdt-pull-progress" aria-hidden="true"><i /></span>}</div>}
          <div dir="ltr" className="absolute top-4 left-4 right-4 z-10 flex items-start justify-between gap-2">
            <div role="group" aria-label="روابط التطبيق السريعة" className="flex shrink-0 flex-col items-center gap-2">
              <a href="https://wa.me/qr/SUJ3PIMKMCZBC1" target="_blank" rel="noreferrer" aria-label="خدمة العملاء عبر واتساب" title="خدمة العملاء عبر واتساب" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-200 bg-white text-emerald-600 shadow-sm"><MessageCircle className="h-[18px] w-[18px]"/></a>
              {(apkUpdateInfo?.available || updateInfo?.available) && <button onClick={() => { setAppSettingsMode('update'); setShowAppSettings(true); }} aria-label="يتوفر تحديث جديد للتطبيق" title="يتوفر تحديث جديد" className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border shadow-sm ${darkMode ? 'border-cyan-800 bg-slate-900 text-cyan-300' : 'border-cyan-300 bg-white text-cyan-700'}`}><DownloadCloud className="h-[19px] w-[19px]"/><span className={`sdt-update-dot absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 ${darkMode ? 'border-slate-900' : 'border-white'} bg-rose-500`} aria-hidden="true"/></button>}
              <button onClick={() => setShowNotificationCenter(true)} aria-label="مركز الإشعارات" title="مركز الإشعارات" className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border shadow-sm ${darkMode ? 'border-slate-700 bg-slate-900 text-indigo-300' : 'border-slate-200 bg-white text-indigo-700'}`}><Bell className="h-5 w-5"/></button>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowHomeDrawer(true)} aria-label="فتح القائمة الجانبية" title="القائمة الرئيسية" className={`rounded-xl border p-3 shadow-sm ${darkMode ? 'border-slate-700 bg-slate-900 text-indigo-300' : 'border-slate-200 bg-white text-indigo-700'}`}><Menu className="h-5 w-5"/></button>
              <button onClick={() => { setAppSettingsMode("all"); setShowAppSettings(true); }} aria-label="الإعدادات" className={`rounded-xl border p-3 shadow-sm ${darkMode?"border-slate-700 bg-slate-900 text-indigo-300":"border-slate-200 bg-white text-indigo-700"}`}><Settings className="h-5 w-5"/></button>
              <button onClick={() => setDarkMode(v => !v)} aria-label="تبديل المظهر" className={`rounded-xl border p-3 shadow-sm ${darkMode?"border-slate-700 bg-slate-900 text-amber-300":"border-slate-200 bg-white text-slate-700"}`}>{darkMode ? <Sun className="h-5 w-5"/> : <Moon className="h-5 w-5"/>}</button>
            </div>
          </div>
          <NavigationDrawer
            open={showHomeDrawer}
            onOpenChange={setShowHomeDrawer}
            active={setupDone && section === 'home'}
            darkMode={darkMode}
            onNavigate={navigate}
            onNotifications={() => setShowNotificationCenter(true)}
            onUpdates={() => { setAppSettingsMode('update'); setShowAppSettings(true); }}
            onSettings={() => { setAppSettingsMode('all'); setShowAppSettings(true); }}
          />
          <div className="sdt-home-content w-full max-w-md space-y-4">
            {isRefreshing && <div className="mx-auto mb-3 flex items-center justify-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-4 py-2 text-xs font-bold text-cyan-600" role="status"><RefreshCw className="h-4 w-4 animate-spin"/> جارٍ تحديث المحتوى وفحص الإصدارات...</div>}
            <div className="text-center mb-8">
              <div className="sdt-home-mark mx-auto mb-4 w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-300/20 grid place-items-center text-3xl">⚕</div>
              <h1 className="text-2xl font-black tracking-tight">Pharma Plus</h1>
              <p className={`text-sm mt-2 ${darkMode?"text-slate-300":"text-slate-600"}`}>مساحتك الذكية للدراسة والإنجاز</p>
              <p className={`mt-2 inline-flex items-center gap-1 text-[10px] ${darkMode?"text-slate-400":"text-slate-500"}`}><RefreshCw className="h-3 w-3"/> اسحب الشاشة للأسفل للتحديث اليدوي</p>
            </div>
            <button onClick={() => navigate('tasks')} style={{background:darkMode?'linear-gradient(110deg,#65518f,#8e7747)':'linear-gradient(110deg,#e4d6ff,#f7e8b8)',color:darkMode?'#fff':'#34254f'}} className="sdt-home-card sdt-home-card-one w-full p-5 rounded-2xl text-right border border-violet-300/50 shadow-lg hover:scale-[1.01] transition">
              <Target className="h-7 w-7"/>
              <span className="block text-lg font-extrabold mt-2">المهام والتركيز</span>
              <span className="block text-xs mt-1 opacity-80">المهام اليومية، العادات، ومؤقت التركيز</span>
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
      {setupDone && section === 'tasks' && <div key="tasks-page" className="sdt-page-enter"><TasksApp darkMode={darkMode} setDarkMode={setDarkMode} onBack={() => setSection('home')} onOpenSettings={() => { setAppSettingsMode("all"); setShowAppSettings(true); }} soundChoices={soundChoices} soundEnabled={appPreferences.soundEnabled} setSoundEnabled={enabled => updateAppPreferences({ soundEnabled: enabled })} /></div>}
      {setupDone && section === 'pharmacy' && (
        <div key="pharmacy-page" className="sdt-page-enter">
          <Suspense fallback={<main dir="rtl" className={`grid min-h-screen place-items-center ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}><p className="text-sm font-bold">جارٍ فتح المكتبة الصيدلانية...</p></main>}>
            <PharmacyHub darkMode={darkMode} onHome={() => setSection('home')} onToggleTheme={() => setDarkMode(v => !v)} onOpenSettings={() => setShowAppSettings(true)} />
          </Suspense>
        </div>
      )}
      {showNotificationCenter && <Suspense fallback={<div className="fixed inset-0 z-[220] grid place-items-center bg-slate-950/60 text-white">جارٍ فتح مركز الإشعارات...</div>}><NotificationCenter darkMode={darkMode} onClose={() => setShowNotificationCenter(false)} /></Suspense>}
      {showAppSettings && <Suspense fallback={<div className="fixed inset-0 z-[200] grid place-items-center bg-slate-950/35" role="status"><div className="rounded-2xl bg-white px-5 py-4 text-sm font-bold text-slate-800 shadow-xl">جارٍ فتح الإعدادات...</div></div>}><AppSettings darkMode={darkMode} mode={appSettingsMode} onClose={() => setShowAppSettings(false)} soundChoices={soundChoices} setSoundChoices={setSoundChoices} updateInfo={updateInfo} onUpdateInfo={setUpdateInfo} onApkUpdateInfo={setApkUpdateInfo} themeMode={appPreferences.themeMode} onThemeModeChange={themeMode => updateAppPreferences({ themeMode })} appPreferences={appPreferences} onUpdatePreferences={updateAppPreferences} /></Suspense>}
      {showInstallConsent && setupDone && <div className="fixed inset-0 z-[180] grid place-items-center bg-slate-950/75 p-5 backdrop-blur-sm"><section dir="rtl" role="dialog" aria-modal="true" aria-labelledby="apk-consent-title" className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl ${darkMode ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cyan-500/10 text-cyan-600"><DownloadCloud className="h-7 w-7"/></div><h2 id="apk-consent-title" className="mt-4 text-center text-lg font-black">السماح بتحديث التطبيق</h2><p className="mt-3 text-center text-xs leading-7 opacity-75">يمكن للتطبيق تنزيل تحديثات APK الرسمية. لتشغيل مُثبّت Android بعد التنزيل، يحتاج النظام إلى إذنك للسماح بتثبيت التطبيقات من هذا المصدر. لن يتم التثبيت دون تأكيدك داخل Android.</p><div className="mt-5 grid grid-cols-2 gap-2"><button type="button" disabled={installConsentBusy} onClick={acceptInstallConsent} className="min-h-12 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white disabled:opacity-50">{installConsentBusy ? 'جارٍ فتح الإعداد...' : 'قبول وفتح الإعداد'}</button><button type="button" onClick={declineInstallConsent} className={`min-h-12 rounded-xl border px-3 text-xs font-bold ${darkMode ? 'border-slate-600' : 'border-slate-300'}`}>رفض الآن</button></div><p className="mt-3 text-center text-[10px] leading-5 opacity-50">يمكنك تغيير القرار لاحقاً من شاشة تحديث التطبيق. رفض الإذن لا يوقف استخدام التطبيق أو تحديثات OTA.</p></section></div>}
    </div>
  );
}

export default App;
