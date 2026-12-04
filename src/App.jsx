import React, { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { PREFERENCE_KEYS, PREFERENCE_DEFAULTS, getPreference, setPreference, getJsonPreference, setJsonPreference, getBooleanPreference, setBooleanPreference } from './app-preferences.js';
import { mergeRemoteWithLocal, getLocalOnlyRecords, isAnonymousAccountLink, snapshotAuthIdentity } from './data-sync.js';
import { getWholeElapsedMinutes, getRemainingTimerSeconds, removeCommittedTimerSegment } from './timer-state.js';
import AppSettings from './AppSettings.jsx';
const PharmacyHub = lazy(() => import('./PharmacyHub.jsx'));
import { playStudySound, stopStudySound, requestStudyNotificationPermission, requestExactAlarmPermission, scheduleTimerNotification, cancelTimerNotification, scheduleDailyReminder, cancelDailyReminder, showStudyNotification } from './study-notifications.js';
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
  increment,
} from 'firebase/firestore';
import {
  BookOpen,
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
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    const firebaseConfig = JSON.parse(__firebase_config);
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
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
  return getJsonPreference(key, fallback);
}

function TasksApp({ darkMode, setDarkMode, onBack, onOpenSettings, soundChoices }) {
  // حالة المصادقة والمستخدم
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncError, setSyncError] = useState(null);
  // Keep the previous identity so account transitions can switch data ownership
  // before React renders the next account's workspace.
  const previousUserRef = useRef(null);
  // A linked anonymous UID may still have device-local records awaiting upload.
  const pendingLinkedAnonymousUidRef = useRef(null);

  // حالة السمة (فاتح / داكن)
  const [soundProfile, setSoundProfile] = useState(() => getPreference(PREFERENCE_KEYS.soundProfile, PREFERENCE_DEFAULTS.soundProfile));

  // التاريخ المحدد حالياً
  const [selectedDate, setSelectedDate] = useState(() => formatDateKey(new Date()));

  // البيانات المخزنة من Firebase
  const [tasks, setTasks] = useState(() => readLocalData(PREFERENCE_KEYS.tasks, PREFERENCE_DEFAULTS.tasks));
  const [customSubjects, setCustomSubjects] = useState(() => readLocalData(PREFERENCE_KEYS.subjects, PREFERENCE_DEFAULTS.subjects));
  const [studyLogs, setStudyLogs] = useState(() => readLocalData(PREFERENCE_KEYS.studyLogs, PREFERENCE_DEFAULTS.studyLogs));

  // Persist local data only after the corresponding state hooks are initialized.
  // Keeping these effects below useState prevents a temporal-dead-zone crash on first render.
  useEffect(() => {
    // Keep the shared legacy device cache untouched for named Firebase accounts.
    // Their records belong to their UID; only local/anonymous sessions use this cache.
    if (authLoading || (user && !user.isAnonymous)) return;
    try { setJsonPreference(PREFERENCE_KEYS.tasks, tasks); }
    catch (error) { console.error('Could not persist tasks:', error); }
  }, [tasks, user, authLoading]);

  useEffect(() => {
    // Keep the shared legacy device cache untouched for named Firebase accounts.
    // Their records belong to their UID; only local/anonymous sessions use this cache.
    if (authLoading || (user && !user.isAnonymous)) return;
    try { setJsonPreference(PREFERENCE_KEYS.subjects, customSubjects); }
    catch (error) { console.error('Could not persist subjects:', error); }
  }, [customSubjects, user, authLoading]);

  useEffect(() => {
    // Keep the shared legacy device cache untouched for named Firebase accounts.
    // Their records belong to their UID; only local/anonymous sessions use this cache.
    if (authLoading || (user && !user.isAnonymous)) return;
    try { setJsonPreference(PREFERENCE_KEYS.studyLogs, studyLogs); }
    catch (error) { console.error('Could not persist study logs:', error); }
  }, [studyLogs, user, authLoading]);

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
  const [focusDuration, setFocusDuration] = useState(25);
  const [breakDuration, setBreakDuration] = useState(5);
  const [timerMode, setTimerMode] = useState('focus'); // focus | break
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [linkedTaskId, setLinkedTaskId] = useState('');
  // Keep the latest task selection without restarting the active countdown.
  const linkedTaskIdRef = useRef(linkedTaskId);
  linkedTaskIdRef.current = linkedTaskId;
  const [showTimerSettings, setShowTimerSettings] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => getBooleanPreference(PREFERENCE_KEYS.soundEnabled, PREFERENCE_DEFAULTS.soundEnabled));
  const [reminderEnabled, setReminderEnabled] = useState(() => getBooleanPreference(PREFERENCE_KEYS.reminderEnabled, PREFERENCE_DEFAULTS.reminderEnabled));
  const [reminderTime, setReminderTime] = useState(() => getPreference(PREFERENCE_KEYS.reminderTime, PREFERENCE_DEFAULTS.reminderTime));
  const [notificationPermission, setNotificationPermission] = useState('default');
  const sessionElapsedSecondsRef = useRef(0);
  const timerDeadlineRef = useRef(null);
  const timerRunStartSecondsRef = useRef(0);
  const timerRunElapsedBaseRef = useRef(0);
  // Invalidates pending manual-log callbacks when the user resets or replaces
  // the active timer session while a Firestore write is still in flight.
  const timerSessionVersionRef = useRef(0);
  // Serialize manual study-log commits with the timer's automatic completion.
  const manualTimerLogInFlightRef = useRef(false);
  const timerCompletionInFlightRef = useRef(false);
  const timerCompletionPendingRef = useRef(false);

  useEffect(() => { setBooleanPreference(PREFERENCE_KEYS.soundEnabled, soundEnabled); }, [soundEnabled]);
  useEffect(() => { setPreference(PREFERENCE_KEYS.soundProfile, soundProfile); }, [soundProfile]);
  useEffect(() => { setBooleanPreference(PREFERENCE_KEYS.reminderEnabled, reminderEnabled); }, [reminderEnabled]);
  useEffect(() => { setPreference(PREFERENCE_KEYS.reminderTime, reminderTime); }, [reminderTime]);




  useEffect(() => {
    if (!isTimerRunning) {
      cancelTimerNotification().catch((error) => console.warn('Timer notification cancel:', error));
      return;
    }
    scheduleTimerNotification(secondsLeft, timerMode).catch((error) => console.warn('Timer notification schedule:', error));
  }, [isTimerRunning, timerMode, focusDuration, breakDuration, soundChoices.focus, soundChoices.reminder]);

  useEffect(() => {
    if (!reminderEnabled) {
      // Reconcile persisted disabled state on startup as well as explicit user
      // changes, so an older native schedule cannot survive an app restart.
      cancelDailyReminder().catch((error) => console.warn('Daily reminder cancel:', error));
      return;
    }
    scheduleDailyReminder(reminderTime).catch((error) => console.warn('Daily reminder schedule:', error));
  }, [reminderEnabled, reminderTime, soundChoices.reminder]);

  const enableStudyNotifications = async () => {
    const permission = await requestStudyNotificationPermission();
    setNotificationPermission(permission);
    if (permission !== 'granted') {
      showToast('لم يتم منح إذن الإشعارات. فعّله من إعدادات Android.', 'info');
      return;
    }
    const exactAlarm = await requestExactAlarmPermission();
    if (exactAlarm !== 'granted') {
      showToast('الإشعارات مفعّلة، لكن لم يُمنح إذن التنبيهات الدقيقة. قد تتأخر بعض التنبيهات.', 'info');
      return;
    }
    showToast('تم تفعيل الإشعارات والتنبيهات الدقيقة.', 'success');
  };

  const saveDailyReminder = async () => {
    try {
      if (!reminderEnabled) {
        await cancelDailyReminder();
        showToast('تم إيقاف التذكير اليومي.', 'info');
        return;
      }
      const permission = await requestStudyNotificationPermission();
      setNotificationPermission(permission);
      if (permission !== 'granted') return showToast('اسمح بالإشعارات أولاً لتفعيل التذكير.', 'info');
      const exactAlarm = await requestExactAlarmPermission();
      await scheduleDailyReminder(reminderTime);
      showToast(
        exactAlarm === 'granted'
          ? 'تم جدولة التذكير اليومي بدقة على جهازك.'
          : 'تمت جدولة التذكير، لكن قد يتأخر بسبب عدم منح إذن التنبيهات الدقيقة.',
        exactAlarm === 'granted' ? 'success' : 'info'
      );
    } catch (error) {
      console.warn('Could not save daily reminder:', error);
      showToast('تعذر حفظ التذكير اليومي. تحقق من الوقت وإذن الإشعارات ثم حاول مجدداً.', 'error');
    }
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

    let isActive = true;
    let unsubscribe = () => {};

    const handleAuthStateChange = (currentUser) => {
      const previousUser = previousUserRef.current;
      const previousUid = previousUser?.uid ?? null;
      const nextUid = currentUser?.uid ?? null;
      const linkedAnonymousAccount = isAnonymousAccountLink(previousUser, currentUser);

      if (linkedAnonymousAccount) {
        // Same UID: this is an account upgrade, not a different user's session.
        // Keep its local records eligible for one final merge/upload pass.
        pendingLinkedAnonymousUidRef.current = nextUid;
      } else if (pendingLinkedAnonymousUidRef.current !== nextUid) {
        pendingLinkedAnonymousUidRef.current = null;
      }

      if (previousUid !== nextUid) {
        if (currentUser && !currentUser.isAnonymous) {
          // Never expose the previous account's records while the new UID loads.
          setTasks([]);
          setCustomSubjects([]);
          setStudyLogs([]);
        } else if (previousUser && !previousUser.isAnonymous) {
          // Returning to local/anonymous mode restores the device cache, not
          // the last named account's in-memory data.
          setTasks(readLocalData(PREFERENCE_KEYS.tasks, PREFERENCE_DEFAULTS.tasks));
          setCustomSubjects(readLocalData(PREFERENCE_KEYS.subjects, PREFERENCE_DEFAULTS.subjects));
          setStudyLogs(readLocalData(PREFERENCE_KEYS.studyLogs, PREFERENCE_DEFAULTS.studyLogs));
        }
      }

      previousUserRef.current = snapshotAuthIdentity(currentUser);
      setUser(currentUser);
    };

    const initAuth = async () => {
      try {
        // Wait until Firebase restores its persisted session before deciding
        // whether an anonymous identity is actually needed.
        await auth.authStateReady();

        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth error:', err);
        if (isActive) {
          setSyncError('تعذر الاتصال بخدمة الحفظ السحابي، يمكنك المتابعة محلياً.');
        }
      }

      if (!isActive) return;

      // Seed React with the settled identity before enabling local persistence.
      // The observer's initial callback will then be an idempotent same-user update.
      const initialUser = auth.currentUser;
      previousUserRef.current = snapshotAuthIdentity(initialUser);
      setUser(initialUser);
      unsubscribe = onAuthStateChanged(auth, handleAuthStateChange);
      setAuthLoading(false);
    };

    initAuth();

    return () => {
      isActive = false;
      unsubscribe();
    };
  }, []);

  // ==========================================
  // 5. جلب البيانات من Firestore (القواعد 1، 2، 3)
  // ==========================================
  useEffect(() => {
    if (!user || !db) return;

    const tasksRef = collection(db, 'artifacts', appId, 'users', user.uid, 'tasks');
    const subjectsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'subjects');
    const logsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'studyLogs');

    // Preserve device-local records for anonymous sessions and for the one
    // transition that links that same anonymous UID to a named account.
    const mergeDeviceCacheForUid =
      user.isAnonymous || pendingLinkedAnonymousUidRef.current === user.uid;
    if (pendingLinkedAnonymousUidRef.current === user.uid) {
      pendingLinkedAnonymousUidRef.current = null;
    }

    // Each listener set belongs to exactly one authenticated UID.
    // Cleanup invalidates callbacks already queued by the previous subscription.
    let isActive = true;
    // Track uploads across repeated server snapshots for this UID. A record is
    // marked before awaiting setDoc, preventing concurrent snapshots from
    // starting duplicate writes. Failed writes are released so a later snapshot
    // can retry them; successful writes stay marked for this listener lifetime.
    const uploadedIdsByCollection = new Map();
    const getUploadedIds = (name) => {
      if (!uploadedIdsByCollection.has(name)) uploadedIdsByCollection.set(name, new Set());
      return uploadedIdsByCollection.get(name);
    };

    // Do not let Firestore's initial cache snapshot overwrite device data.
    // Wait for a server-confirmed snapshot; while offline, the local view remains intact.
    const syncCollection = (collectionRef, preferenceKey, setter, collectionName) =>
      onSnapshot(
        collectionRef,
        { includeMetadataChanges: true },
        async (snapshot) => {
          if (!isActive || snapshot.metadata?.fromCache) return;

          const remoteList = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
          // For anonymous sessions, and only the same UID immediately after linking,
          // preserve device-local records and upload valid missing IDs to that UID.
          // Never merge a different account's shared device cache into a named account.
          if (mergeDeviceCacheForUid) {
            const localList = getJsonPreference(preferenceKey, PREFERENCE_DEFAULTS[
              preferenceKey === PREFERENCE_KEYS.tasks ? 'tasks' :
              preferenceKey === PREFERENCE_KEYS.subjects ? 'subjects' : 'studyLogs'
            ]);
            const mergedList = mergeRemoteWithLocal(remoteList, localList);
            setter(mergedList);

            const localOnly = getLocalOnlyRecords(remoteList, localList);
            if (localOnly.length) {
              const uploadedIds = getUploadedIds(collectionName);
              try {
                // Serialize writes and re-check the listener lifecycle before
                // every write. Cleanup cannot cancel an in-flight Firestore
                // request, but it prevents starting the remaining queued writes.
                for (const item of localOnly) {
                  if (!isActive) break;
                  if (uploadedIds.has(item.id)) continue;

                  uploadedIds.add(item.id);
                  const { id, ...data } = item;
                  try {
                    await setDoc(
                      doc(db, 'artifacts', appId, 'users', user.uid, collectionName, id),
                      data
                    );
                  } catch (error) {
                    uploadedIds.delete(id);
                    throw error;
                  }
                }
              } catch (err) {
                console.error(`Could not sync local ${collectionName}:`, err);
                if (isActive) {
                  setSyncError('بعض البيانات المحلية لم تكتمل مزامنتها بعد؛ بقيت محفوظة على الجهاز.');
                }
              }
            }
            return;
          }

          // A named account receives only its own server-side records. This avoids
          // accidentally copying a previous device user's local data into the account.
          setter(remoteList);
        },
        (err) => {
          if (!isActive) return;
          console.error(`${collectionName} listener error:`, err);
          if (collectionName === 'tasks') setSyncError('حدث خطأ أثناء مزامنة المهام.');
        }
      );

    const unsubTasks = syncCollection(tasksRef, PREFERENCE_KEYS.tasks, setTasks, 'tasks');
    const unsubSubjects = syncCollection(subjectsRef, PREFERENCE_KEYS.subjects, setCustomSubjects, 'subjects');
    const unsubLogs = syncCollection(logsRef, PREFERENCE_KEYS.studyLogs, setStudyLogs, 'studyLogs');

    return () => {
      isActive = false;
      unsubTasks();
      unsubSubjects();
      unsubLogs();
    };
  }, [user]);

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
    timerRunStartSecondsRef.current = Math.max(0, secondsLeft);
    timerRunElapsedBaseRef.current = sessionElapsedSecondsRef.current;
    timerDeadlineRef.current = Date.now() + Math.max(1, timerRunStartSecondsRef.current) * 1000;
    let completed = false;
    let effectActive = true;
    let appStateListener = null;
    const tick = () => {
      if (!effectActive) return;
      const remaining = getRemainingTimerSeconds(timerDeadlineRef.current, Date.now());
      sessionElapsedSecondsRef.current = timerRunElapsedBaseRef.current + timerRunStartSecondsRef.current - remaining;
      setSecondsLeft(remaining);
      if (remaining === 0 && !completed) {
        completed = true;
        setIsTimerRunning(false);
        if (manualTimerLogInFlightRef.current) {
          timerCompletionPendingRef.current = true;
        } else {
          handleTimerComplete();
        }
      }
    };
    // Reconcile immediately on foreground/resume instead of waiting for the
    // next interval after Android has throttled or suspended the WebView.
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    CapacitorApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) tick();
    }).then(handle => {
      if (!effectActive) {
        handle.remove();
        return;
      }
      appStateListener = handle;
    }).catch(error => {
      console.warn('Timer app-state listener unavailable:', error);
    });
    const interval = setInterval(tick, 1000);
    return () => {
      effectActive = false;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      appStateListener?.remove();
    };
  }, [isTimerRunning, timerMode, focusDuration, breakDuration]);

  const logStudyMinutes = async (minutes, taskId = '') => {
    if (minutes <= 0) return false;

    // A linked study log must never be committed without its task total.
    // Fail closed if the selected task is no longer present in the active state.
    const targetTask = taskId ? tasks.find((task) => task.id === taskId) : null;
    if (taskId && !targetTask) {
      showToast('المهمة المرتبطة غير موجودة حالياً. لم يتم تسجيل الجلسة.', 'error');
      return false;
    }

    const todayKey = selectedDate;
    const logEntry = {
      date: todayKey,
      minutes,
      taskId: taskId || null,
      createdAt: Date.now(),
    };

    if (user && db) {
      try {
        // Commit the study log and its task total together. This prevents a
        // partially saved session if either Firestore write is rejected.
        const batch = writeBatch(db);
        const logRef = doc(collection(db, 'artifacts', appId, 'users', user.uid, 'studyLogs'));
        batch.set(logRef, logEntry);
        if (taskId) {
          // update() also verifies that the cloud task exists; if it does not,
          // the entire batch fails and no orphan study log is created.
          batch.update(
            doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', taskId),
            { loggedMinutes: increment(minutes) }
          );
        }
        await batch.commit();
      } catch (err) {
        console.error('Error logging study time:', err);
        showToast('تعذر حفظ جلسة الدراسة سحابياً. لم يتم تأكيد تسجيلها.', 'error');
        return false;
      }
      return true;
    } else {
      setStudyLogs((prev) => [...prev, { id: String(Date.now()), ...logEntry }]);
      if (taskId) {
        setTasks((prev) =>
          prev.map((task) =>
            task.id === taskId
              ? { ...task, loggedMinutes: (task.loggedMinutes || 0) + minutes }
              : task
          )
        );
      }
      return true;
    }
  };

  const handleTimerComplete = async () => {
    if (timerCompletionInFlightRef.current) return;
    timerCompletionInFlightRef.current = true;
    const capturedSessionVersion = timerSessionVersionRef.current;
    try {
      if (timerMode === 'focus') {
        const completedMins = getWholeElapsedMinutes(sessionElapsedSecondsRef.current);
        // A successful manual log may leave less than one unlogged minute when
        // the focus deadline is reached. Do not round that remainder up.
        const logged = completedMins === 0
          ? true
          : await logStudyMinutes(completedMins, linkedTaskIdRef.current);
        if (capturedSessionVersion !== timerSessionVersionRef.current) return;
        if (logged) {
          sessionElapsedSecondsRef.current = 0;
          if (completedMins > 0) {
            showToast(`أحسنت! تم تسجيل ${completedMins} دقيقة من التركيز.`, 'success');
            if (soundEnabled) playStudySound('focus');
            showStudyNotification('اكتملت جلسة التركيز', `أحسنت! أنجزت ${completedMins} دقيقة من التركيز.`, 'focus').catch(() => {});
          } else {
            showToast('اكتملت جلسة التركيز؛ وقد سُجّلت دقائقها مسبقاً.', 'success');
          }
          setTimerMode('break');
          setSecondsLeft(breakDuration * 60);
        } else {
          // Keep the completed focus segment available for manual retry.
          setSecondsLeft(0);
        }
      } else {
        if (capturedSessionVersion !== timerSessionVersionRef.current) return;
        showToast('انتهت الاستراحة! حان وقت جولة تركيز جديدة.', 'info');
        if (soundEnabled) playStudySound('reminder');
        showStudyNotification('انتهت الاستراحة', 'حان وقت جولة تركيز جديدة.', 'reminder').catch(() => {});
        setTimerMode('focus');
        setSecondsLeft(focusDuration * 60);
      }
    } finally {
      timerCompletionInFlightRef.current = false;
    }
  };

  const handleManualLogTimer = async () => {
    if (manualTimerLogInFlightRef.current || timerCompletionInFlightRef.current) return;
    manualTimerLogInFlightRef.current = true;
    try {
    const remaining = isTimerRunning && timerDeadlineRef.current
      ? Math.max(0, Math.ceil((timerDeadlineRef.current - Date.now()) / 1000))
      : secondsLeft;
    const elapsedSeconds = isTimerRunning && timerDeadlineRef.current
      ? timerRunElapsedBaseRef.current + timerRunStartSecondsRef.current - remaining
      : sessionElapsedSecondsRef.current;
    const elapsedMins = Math.floor(elapsedSeconds / 60);
    const capturedSessionVersion = timerSessionVersionRef.current;
    if (elapsedMins < 1) {
      showToast('أكمل دقيقة واحدة على الأقل لتسجيل الوقت.', 'info');
      return;
    }
    if (isTimerRunning) {
      // Rebase at the captured elapsed value while the save is pending. If the
      // write fails, the running timer continues without losing this segment.
      timerRunElapsedBaseRef.current = elapsedSeconds;
      timerRunStartSecondsRef.current = remaining;
      setSecondsLeft(remaining);
    }
    const logged = await logStudyMinutes(elapsedMins, linkedTaskId);
    if (!logged) return;

    if (capturedSessionVersion === timerSessionVersionRef.current) {
      // Remove only the elapsed segment that was actually committed. Any time
      // accrued while the write was pending remains in the active/paused timer.
      const committedElapsedSeconds = elapsedMins * 60;
      const remainingTimerState = removeCommittedTimerSegment(
        sessionElapsedSecondsRef.current,
        timerRunElapsedBaseRef.current,
        committedElapsedSeconds
      );
      sessionElapsedSecondsRef.current = remainingTimerState.elapsedSeconds;
      timerRunElapsedBaseRef.current = remainingTimerState.elapsedBaseSeconds;
    }
    showToast(`تم تسجيل ${elapsedMins} دقيقة دراسة بنجاح!`, 'success');
    // If a previous automatic completion failed, a successful manual retry
    // should finish that expired focus cycle after its minutes are committed.
    if (
      capturedSessionVersion === timerSessionVersionRef.current &&
      !isTimerRunning &&
      timerMode === 'focus' &&
      secondsLeft === 0
    ) {
      timerCompletionPendingRef.current = true;
    }
    } finally {
      manualTimerLogInFlightRef.current = false;
      if (timerCompletionPendingRef.current) {
        timerCompletionPendingRef.current = false;
        await handleTimerComplete();
      }
    }
  };

  const handleToggleTimer = () => {
    if (isTimerRunning) {
      // Capture the exact remaining time at pause, rather than waiting for the next interval tick.
      const remaining = timerDeadlineRef.current
        ? Math.max(0, Math.ceil((timerDeadlineRef.current - Date.now()) / 1000))
        : secondsLeft;
      sessionElapsedSecondsRef.current = timerRunElapsedBaseRef.current + timerRunStartSecondsRef.current - remaining;
      setSecondsLeft(remaining);
      setIsTimerRunning(false);
      return;
    }
    setIsTimerRunning(true);
  };

  const handleResetTimer = () => {
    timerSessionVersionRef.current += 1;
    timerCompletionPendingRef.current = false;
    setIsTimerRunning(false);
    sessionElapsedSecondsRef.current = 0;
    setSecondsLeft((timerMode === 'focus' ? focusDuration : breakDuration) * 60);
  };

  const handleSwitchTimerMode = (mode) => {
    timerSessionVersionRef.current += 1;
    timerCompletionPendingRef.current = false;
    setIsTimerRunning(false);
    sessionElapsedSecondsRef.current = 0;
    setTimerMode(mode);
    setSecondsLeft((mode === 'focus' ? focusDuration : breakDuration) * 60);
  };

  const handleApplyTimerSettings = (newFocus, newBreak) => {
    timerSessionVersionRef.current += 1;
    timerCompletionPendingRef.current = false;
    const f = Math.min(120, Math.max(1, Number(newFocus) || 25));
    const b = Math.min(60, Math.max(1, Number(newBreak) || 5));
    setFocusDuration(f);
    setBreakDuration(b);
    setIsTimerRunning(false);
    sessionElapsedSecondsRef.current = 0;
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
        showToast('تعذر حفظ المادة. لم يتم تأكيد إضافتها.', 'error');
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
    let subjectNeedsCreation = false;
    if (typedSubject && !resolvedSubject) {
      resolvedSubject = {
        id: 'custom_' + Date.now(),
        name: typedSubject,
        color: SUBJECT_COLOR_PALETTE[customSubjects.length % SUBJECT_COLOR_PALETTE.length],
      };
      subjectNeedsCreation = true;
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
          const batch = writeBatch(db);
          if (subjectNeedsCreation) {
            batch.set(
              doc(db, 'artifacts', appId, 'users', user.uid, 'subjects', resolvedSubject.id),
              resolvedSubject
            );
          }
          batch.update(
            doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', editingTask.id),
            payload
          );
          await batch.commit();
        } catch (err) {
          console.error('Update task error:', err);
          showToast('تعذر تحديث المهمة أو حفظ المادة الجديدة. لم يتم تأكيد أي تغيير.', 'error');
          return;
        }
      } else {
        if (subjectNeedsCreation) {
          setCustomSubjects((prev) => [...prev, resolvedSubject]);
        }
        setTasks((prev) =>
          prev.map((t) => (t.id === editingTask.id ? { ...t, ...payload } : t))
        );
      }
      showToast('تم تحديث المهمة بنجاح.', 'success');
    } else {
      const newTask = {
        ...payload,
        completed: false,
        loggedMinutes: 0,
        createdAt: Date.now(),
      };
      if (user && db) {
        try {
          const batch = writeBatch(db);
          if (subjectNeedsCreation) {
            batch.set(
              doc(db, 'artifacts', appId, 'users', user.uid, 'subjects', resolvedSubject.id),
              resolvedSubject
            );
          }
          const newTaskRef = doc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'));
          batch.set(newTaskRef, newTask);
          await batch.commit();
        } catch (err) {
          console.error('Add task error:', err);
          showToast('تعذرت إضافة المهمة أو حفظ المادة الجديدة. لم يتم تأكيد أي تغيير.', 'error');
          return;
        }
      } else {
        if (subjectNeedsCreation) {
          setCustomSubjects((prev) => [...prev, resolvedSubject]);
        }
        setTasks((prev) => [...prev, { id: String(Date.now()), ...newTask }]);
      }
      showToast('تمت إضافة المهمة إلى جدولك.', 'success');
    }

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
        showToast('تعذر تحديث حالة المهمة. حاول مجدداً.', 'error');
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
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteConfirmTask) return;
    const idToDelete = deleteConfirmTask.id;

    if (user && db) {
      try {
        await deleteDoc(
          doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', idToDelete)
        );
      } catch (err) {
        console.error('Delete task error:', err);
        showToast('تعذر حذف المهمة. لم يتم تأكيد الحذف.', 'error');
        return;
      }
    } else {
      setTasks((prev) => prev.filter((t) => t.id !== idToDelete));
    }

    if (linkedTaskId === idToDelete) setLinkedTaskId('');
    setDeleteConfirmTask(null);
    showToast('تم حذف المهمة.', 'info');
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

  const filteredTasks = useMemo(() => {
    return tasksForSelectedDate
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
    tasksForSelectedDate,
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
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      {/* تحميل خط Cairo من Google Fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap');
        body {
          font-family: 'Cairo', sans-serif;
        }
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
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight">
                مهام الدراسة اليومية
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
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

        {/* الشبكة الرئيسية: قائمة المهام (يمين) + مؤقت بومودورو (يسار) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* عمود المهام والفلاتر */}
          <div className="lg:col-span-8 space-y-4">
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
                    {tasksForSelectedDate.length === 0
                      ? 'لا توجد مهام دراسية لهذا اليوم'
                      : 'لا توجد مهام مطابقة للبحث أو الفلتر'}
                  </h3>
                  <p
                    className={`text-sm mb-4 ${
                      darkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {tasksForSelectedDate.length === 0
                      ? 'ابدأ بإضافة مهمتك الدراسية الأولى لتنظيم وقتك بفعالية.'
                      : 'جرّب تغيير خيارات الفلترة أو البحث بكلمات أخرى.'}
                  </p>
                  {tasksForSelectedDate.length === 0 && (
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
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <div
              className={`p-5 rounded-2xl border ${
                darkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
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
                <div className="relative w-48 h-48 flex items-center justify-center">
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
                      className="text-4xl font-extrabold tracking-wider"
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
                  {tasksForSelectedDate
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
                  onClick={handleToggleTimer}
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
        <div className="fixed bottom-5 left-5 z-50 animate-fade-up">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold text-white ${
              toast.type === 'error'
                ? 'bg-rose-600'
                : toast.type === 'info'
                ? 'bg-indigo-600'
                : 'bg-emerald-600'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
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
  const sectionRef = useRef(section);
  sectionRef.current = section;
  const [showSplash, setShowSplash] = useState(true);
  useEffect(() => { const timer = window.setTimeout(() => setShowSplash(false), 1750); return () => window.clearTimeout(timer); }, []);
  const [darkMode, setDarkMode] = useState(() => getPreference(PREFERENCE_KEYS.theme, PREFERENCE_DEFAULTS.theme) === 'dark');
  const [showAppSettings, setShowAppSettings] = useState(false);
  const [soundChoices, setSoundChoices] = useState(() => {
    const saved = getJsonPreference(PREFERENCE_KEYS.soundChoices, PREFERENCE_DEFAULTS.soundChoices);
    return { ...saved, tap: saved.tap || 'soft-click' };
  });
  useEffect(() => { setJsonPreference(PREFERENCE_KEYS.soundChoices, soundChoices); }, [soundChoices]);
  const [setupDone, setSetupDone] = useState(() => getBooleanPreference(PREFERENCE_KEYS.firstRunDone, PREFERENCE_DEFAULTS.firstRunDone));
  const [permissionStatus, setPermissionStatus] = useState('default');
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

  useEffect(() => { setPreference(PREFERENCE_KEYS.theme, darkMode ? 'dark' : 'light'); }, [darkMode]);
  // صوت تفاعلي موحّد لكل عناصر التحكم في التطبيق، بما فيها المكتبة والأسئلة والإعدادات.
  useEffect(() => {
    const stopPreviewOnTouch = () => stopStudySound();
    const onInteractiveClick = (event) => {
      stopStudySound();
      if (getPreference(PREFERENCE_KEYS.soundEnabled, 'true') === 'false') return;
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
  useEffect(() => {
    let isActive = true;
    let listener = null;
    const onPopState = (event) => {
      stopStudySound();
      if (event.state?.appSection) setSection(event.state.appSection);
      else if (!event.state?.pharmacyPage) setSection('home');
    };
    window.addEventListener('popstate', onPopState);
    CapacitorApp.addListener('backButton', () => {
      if (window.history.length > 1) window.history.back();
      else if (sectionRef.current !== 'home') setSection('home');
      else CapacitorApp.exitApp();
    }).then(handle => {
      // addListener is asynchronous. If React already cleaned up (including
      // StrictMode's setup/cleanup cycle), release the late handle immediately.
      if (!isActive) {
        handle.remove();
        return;
      }
      listener = handle;
    }).catch(() => {});
    return () => {
      isActive = false;
      window.removeEventListener('popstate', onPopState);
      listener?.remove();
    };
  }, []);
  const navigate = next => { window.history.pushState({ appSection: next }, ''); setSection(next); };
  const finishSetup = async ask => {
    if (ask) {
      const status = await requestStudyNotificationPermission();
      setPermissionStatus(status);
      if (status !== 'granted') return;
      const exactAlarm = await requestExactAlarmPermission();
      if (exactAlarm !== 'granted') {
        console.info('Exact alarms are not enabled; Android may deliver scheduled notifications inexactly.');
      }
    }
    setBooleanPreference(PREFERENCE_KEYS.firstRunDone, true);
    setSetupDone(true);
  };
  return (
    <div dir="rtl" className={`min-h-screen ${darkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {showSplash && <div className="sdt-splash" role="status" aria-label="جارٍ تشغيل التطبيق"><div className="sdt-orb-scene"><div className="sdt-orbit sdt-orbit-one" /><div className="sdt-orbit sdt-orbit-two" /><div className="sdt-orb"><span className="sdt-orb-glint" /></div><div className="sdt-orb-shadow" /></div><div className="sdt-splash-title">study_ByOrabi</div><div className="sdt-splash-caption">مساحتك الذكية للدراسة والإنجاز</div></div>}
      {!setupDone && <main className={`min-h-screen grid place-items-center p-6 ${darkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}><section className={`w-full max-w-md rounded-3xl border p-7 shadow-xl ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}><div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-indigo-600 text-white"><Settings className="h-8 w-8"/></div><h1 className="text-2xl font-black text-center">تهيئة التطبيق لأول مرة</h1><p className="mt-3 text-sm leading-7 text-center opacity-70">قبل الدخول، اطلب إذن الإشعارات لتعمل تنبيهات المؤقت والتذكيرات والإنجازات. سيظهر طلب Android فوق هذه الشاشة ولن تحتاج إلى مغادرة التطبيق.</p><button onClick={() => finishSetup(true)} className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white">{permissionStatus === "denied" ? "إعادة طلب الإذن" : "تفعيل الإشعارات والدخول"}</button>{permissionStatus === 'denied' && <p className="mt-3 text-xs text-amber-600">لم يُمنح الإذن بعد. أعد المحاولة، أو تحقق من خيار الإشعارات في نافذة Android إذا كان النظام قد منع الطلب مجدداً.</p>}{permissionStatus === "denied" && <button onClick={() => finishSetup(false)} className="mt-2 w-full rounded-xl border border-slate-300/50 px-4 py-3 text-xs font-bold opacity-75">الدخول بوضع محدود دون إشعارات</button>}</section></main>}
      {setupDone && section === 'home' && (
        <main className={`sdt-home-screen ${!showSplash ? 'sdt-home-reveal' : ''} min-h-screen flex flex-col items-center justify-center px-5 py-10 bg-gradient-to-br ${darkMode?"from-slate-950 via-slate-900 to-indigo-950 text-slate-100":"from-slate-50 via-white to-indigo-50 text-slate-900"}`}>
          <div className="absolute top-4 inset-x-4 z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
            <button onClick={() => setShowAppSettings(true)} aria-label="الإعدادات" className={`rounded-xl border p-3 shadow-sm ${darkMode?"border-slate-700 bg-slate-900 text-indigo-300":"border-slate-200 bg-white text-indigo-700"}`}><Settings className="h-5 w-5"/></button>
            <button onClick={() => setDarkMode(v => !v)} aria-label="تبديل المظهر" className={`rounded-xl border p-3 shadow-sm ${darkMode?"border-slate-700 bg-slate-900 text-amber-300":"border-slate-200 bg-white text-slate-700"}`}>{darkMode ? <Sun className="h-5 w-5"/> : <Moon className="h-5 w-5"/>}</button>
            </div>
            <a href="https://wa.me/qr/SUJ3PIMKMCZBC1" target="_blank" rel="noreferrer" aria-label="خدمة العملاء عبر واتساب +306997227764" title="خدمة العملاء عبر واتساب" className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border shadow-sm transition hover:-translate-y-0.5 ${darkMode?"border-emerald-400/30 bg-slate-900 text-emerald-300 hover:bg-slate-800":"border-emerald-200 bg-white text-emerald-600 hover:bg-emerald-50"}`}><MessageCircle className="h-[18px] w-[18px]"/></a>
          </div>
          <div className="sdt-home-content w-full max-w-md space-y-4">
            <div className="text-center mb-8">
              <div className="sdt-home-mark mx-auto mb-4 w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-300/20 grid place-items-center text-3xl">✦</div>
              <h1 className="text-2xl font-black tracking-tight">study_ByOrabi</h1>
              <p className={`text-sm mt-2 ${darkMode?"text-slate-300":"text-slate-600"}`}>مساحتك الذكية للدراسة والإنجاز</p>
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
      {setupDone && section === 'tasks' && <TasksApp darkMode={darkMode} setDarkMode={setDarkMode} onBack={() => setSection('home')} onOpenSettings={() => setShowAppSettings(true)} soundChoices={soundChoices} />}
      {setupDone && section === 'pharmacy' && (
        <Suspense fallback={<main dir="rtl" className="grid min-h-screen place-items-center bg-slate-950 text-slate-100"><p className="text-sm font-bold">جارٍ فتح المكتبة الصيدلانية...</p></main>}>
          <PharmacyHub darkMode={darkMode} onHome={() => setSection('home')} onToggleTheme={() => setDarkMode(v => !v)} onOpenSettings={() => setShowAppSettings(true)} />
        </Suspense>
      )}
      {showAppSettings && <AppSettings darkMode={darkMode} onClose={() => setShowAppSettings(false)} soundChoices={soundChoices} setSoundChoices={setSoundChoices} />}
    </div>
  );
}

export default App;
