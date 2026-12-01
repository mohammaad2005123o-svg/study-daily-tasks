import React, { useState, useEffect, useMemo, useRef } from 'react';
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

export default function App() {

  // حفظ نسخة محلية تلقائياً حتى تبقى البيانات بعد إغلاق التطبيق
  useEffect(() => {
    try { localStorage.setItem('sdt_tasks', JSON.stringify(tasks)); } catch (err) { console.error(err); }
  }, [tasks]);
  useEffect(() => {
    try { localStorage.setItem('sdt_subjects', JSON.stringify(customSubjects)); } catch (err) { console.error(err); }
  }, [customSubjects]);
  useEffect(() => {
    try { localStorage.setItem('sdt_logs', JSON.stringify(studyLogs)); } catch (err) { console.error(err); }
  }, [studyLogs]);

  // حالة المصادقة والمستخدم
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncError, setSyncError] = useState(null);

  // حالة السمة (فاتح / داكن)
  const [darkMode, setDarkMode] = useState(false);

  // التاريخ المحدد حالياً
  const [selectedDate, setSelectedDate] = useState(() => formatDateKey(new Date()));

  // البيانات المخزنة من Firebase
  const [tasks, setTasks] = useState(() => readLocalData('sdt_tasks', []));
  const [customSubjects, setCustomSubjects] = useState(() => readLocalData('sdt_subjects', []));
  const [studyLogs, setStudyLogs] = useState(() => readLocalData('sdt_logs', []));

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

  // حالة نموذج إضافة/تعديل مهمة
  const [taskForm, setTaskForm] = useState({
    title: '',
    subjectId: 'math',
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
  const [showTimerSettings, setShowTimerSettings] = useState(false);
  const sessionElapsedSecondsRef = useRef(0);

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
    if (!user || !db) return;

    const tasksRef = collection(db, 'artifacts', appId, 'users', user.uid, 'tasks');
    const subjectsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'subjects');
    const logsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'studyLogs');

    const unsubTasks = onSnapshot(
      tasksRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setTasks(list);
      },
      (err) => {
        console.error('Tasks listener error:', err);
        setSyncError('حدث خطأ أثناء مزامنة المهام.');
      }
    );

    const unsubSubjects = onSnapshot(
      subjectsRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCustomSubjects(list);
      },
      (err) => {
        console.error('Subjects listener error:', err);
      }
    );

    const unsubLogs = onSnapshot(
      logsRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setStudyLogs(list);
      },
      (err) => {
        console.error('Study logs listener error:', err);
      }
    );

    return () => {
      unsubTasks();
      unsubSubjects();
      unsubLogs();
    };
  }, [user]);

  // ==========================================
  // 6. منطق مؤقت بومودورو
  // ==========================================
  useEffect(() => {
    if (!isTimerRunning) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (timerMode === 'focus') {
          sessionElapsedSecondsRef.current += 1;
        }
        if (prev <= 1) {
          clearInterval(interval);
          setIsTimerRunning(false);
          handleTimerComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isTimerRunning, timerMode, focusDuration, breakDuration, linkedTaskId]);

  const logStudyMinutes = async (minutes, taskId = '') => {
    if (minutes <= 0) return;
    const todayKey = selectedDate;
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
      } catch (err) {
        console.error('Error logging study time:', err);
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
    }
  };

  const handleTimerComplete = () => {
    if (timerMode === 'focus') {
      const completedMins = Math.max(
        1,
        Math.round(sessionElapsedSecondsRef.current / 60) || focusDuration
      );
      sessionElapsedSecondsRef.current = 0;
      logStudyMinutes(completedMins, linkedTaskId);
      showToast(`أحسنت! تم تسجيل ${completedMins} دقيقة من التركيز.`, 'success');
      setTimerMode('break');
      setSecondsLeft(breakDuration * 60);
    } else {
      showToast('انتهت الاستراحة! حان وقت جولة تركيز جديدة.', 'info');
      setTimerMode('focus');
      setSecondsLeft(focusDuration * 60);
    }
  };

  const handleManualLogTimer = () => {
    const elapsedMins = Math.floor(sessionElapsedSecondsRef.current / 60);
    if (elapsedMins < 1) {
      showToast('أكمل دقيقة واحدة على الأقل لتسجيل الوقت.', 'info');
      return;
    }
    sessionElapsedSecondsRef.current = 0;
    logStudyMinutes(elapsedMins, linkedTaskId);
    showToast(`تم تسجيل ${elapsedMins} دقيقة دراسة بنجاح!`, 'success');
  };

  const handleResetTimer = () => {
    setIsTimerRunning(false);
    sessionElapsedSecondsRef.current = 0;
    setSecondsLeft((timerMode === 'focus' ? focusDuration : breakDuration) * 60);
  };

  const handleSwitchTimerMode = (mode) => {
    setIsTimerRunning(false);
    sessionElapsedSecondsRef.current = 0;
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
      subjectId: allSubjects[0]?.id || 'math',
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
      subjectId: task.subjectId || 'math',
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

    const payload = {
      title: trimmedTitle,
      subjectId: taskForm.subjectId,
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
        }
      } else {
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
          await addDoc(
            collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'),
            newTask
          );
        } catch (err) {
          console.error('Add task error:', err);
        }
      } else {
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
      }
    } else {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: nextCompleted } : t))
      );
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
      }
    } else {
      setTasks((prev) => prev.filter((t) => t.id !== idToDelete));
    }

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