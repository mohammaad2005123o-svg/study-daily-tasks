import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2, Circle,
  Clock3, Filter, ListTodo, Plus, Search, SlidersHorizontal,
  Sparkles, Target, TimerReset, X
} from 'lucide-react';

const scopes = [
  { id: 'day', label: 'اليوم' },
  { id: 'inbox', label: 'الوارد' },
  { id: 'upcoming', label: 'القادمة' },
  { id: 'overdue', label: 'المتأخرة' },
  { id: 'all', label: 'الكل' },
];

const priorityText = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };

export default function TaskScreen({
  darkMode, tasks, filteredTasks, stats, selectedDate, setSelectedDate,
  formatArabicDate, formatDateKey, taskListMode, setTaskListMode,
  searchQuery, setSearchQuery, statusFilter, setStatusFilter,
  subjectFilter, setSubjectFilter, priorityFilter, setPriorityFilter,
  allSubjects, getSubjectById, onAdd, onEdit, onDelete, onToggleComplete,
  onFocus
}) {
  const [page, setPage] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [queryOpen, setQueryOpen] = useState(false);
  const pageSize = 4;
  const todayKey = formatDateKey(new Date());
  const visibleTasks = filteredTasks || [];
  const pageCount = Math.max(1, Math.ceil(visibleTasks.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageTasks = visibleTasks.slice(safePage * pageSize, safePage * pageSize + pageSize);
  const counts = useMemo(() => {
    const source = Array.isArray(tasks) ? tasks : [];
    return {
      day: source.filter(task => task.date === selectedDate).length,
      inbox: source.filter(task => !task.date).length,
      upcoming: source.filter(task => task.date && task.date > todayKey).length,
      overdue: source.filter(task => !task.completed && task.date && task.date < todayKey).length,
      all: source.length,
    };
  }, [tasks, selectedDate, todayKey]);

  useEffect(() => setPage(0), [taskListMode, selectedDate, searchQuery, statusFilter, subjectFilter, priorityFilter]);
  useEffect(() => { if (page !== safePage) setPage(safePage); }, [page, safePage]);

  const resetFilters = () => {
    setStatusFilter('all');
    setSubjectFilter('all');
    setPriorityFilter('all');
    setSearchQuery('');
  };

  return (
    <section className={`sdt-v2-screen sdt-v2-tasks ${darkMode ? 'is-dark' : 'is-light'}`} dir="rtl" aria-label="إدارة المهام">
      <header className="sdt-v2-topbar">
        <div className="sdt-v2-brandline">
          <span className="sdt-v2-mark"><ListTodo size={19}/></span>
          <div><span className="sdt-v2-overline">STADY PHARMA / WORKSPACE</span><h1>مساحة المهام</h1></div>
        </div>
        <div className="sdt-v2-top-actions">
          <button type="button" className={queryOpen ? 'is-active' : ''} onClick={() => setQueryOpen(value => !value)} aria-label="البحث"><Search size={18}/></button>
          <button type="button" className={filtersOpen ? 'is-active' : ''} onClick={() => setFiltersOpen(value => !value)} aria-label="الفلاتر"><SlidersHorizontal size={18}/></button>
          <button type="button" className="sdt-v2-add" onClick={onAdd}><Plus size={18}/><span>مهمة جديدة</span></button>
        </div>
      </header>

      <div className="sdt-v2-context">
        <div className="sdt-v2-date-context">
          <span className="sdt-v2-date-icon"><CalendarDays size={17}/></span>
          <div><small>مسارك اليوم</small><strong>{formatArabicDate(selectedDate)}</strong></div>
          <input aria-label="اختيار التاريخ" type="date" value={selectedDate} onChange={event => event.target.value && setSelectedDate(event.target.value)}/>
        </div>
        <div className="sdt-v2-progress">
          <div className="sdt-v2-progress-copy"><span>إنجاز اليوم</span><strong>{stats.progress}%</strong></div>
          <div className="sdt-v2-progress-track"><i style={{ width: `${stats.progress}%` }}/></div>
          <small>{stats.completed} من {stats.total} مهام مكتملة</small>
        </div>
        <div className="sdt-v2-mini-stat"><span className="mint"><CheckCircle2 size={16}/></span><div><small>مكتملة</small><strong>{stats.completed}</strong></div></div>
        <div className="sdt-v2-mini-stat"><span className="amber"><Target size={16}/></span><div><small>متبقية</small><strong>{stats.remaining}</strong></div></div>
        <div className="sdt-v2-mini-stat"><span className="violet"><Clock3 size={16}/></span><div><small>وقت مخطط</small><strong>{stats.estimatedToday} د</strong></div></div>
      </div>

      <nav className="sdt-v2-scope-rail" aria-label="نطاق المهام">
        {scopes.map(scope => (
          <button key={scope.id} type="button" aria-pressed={taskListMode === scope.id} className={taskListMode === scope.id ? 'active' : ''} onClick={() => { setTaskListMode(scope.id); if (scope.id === 'day') setSelectedDate(todayKey); }}>
            <span>{scope.label}</span><b>{counts[scope.id]}</b>
          </button>
        ))}
      </nav>

      {(queryOpen || filtersOpen) && (
        <div className="sdt-v2-filter-tray">
          {queryOpen && <label className="sdt-v2-search"><Search size={16}/><input value={searchQuery} onChange={event => setSearchQuery(event.target.value)} placeholder="ابحث عن مهمة أو مادة أو ملاحظة"/><button type="button" onClick={() => setSearchQuery('')} aria-label="مسح البحث"><X size={14}/></button></label>}
          {filtersOpen && <div className="sdt-v2-filter-controls">
            <select aria-label="تصفية حسب المادة" value={subjectFilter} onChange={event => setSubjectFilter(event.target.value)}><option value="all">كل المواد</option>{allSubjects.map(subject => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select>
            <select aria-label="تصفية حسب الأولوية" value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)}><option value="all">كل الأولويات</option><option value="high">عالية</option><option value="medium">متوسطة</option><option value="low">منخفضة</option></select>
            <select aria-label="تصفية حسب الحالة" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">كل الحالات</option><option value="pending">قيد التنفيذ</option><option value="completed">مكتملة</option></select>
            <button type="button" className="sdt-v2-reset" onClick={resetFilters}><Filter size={14}/> إعادة ضبط</button>
          </div>}
        </div>
      )}

      <div className="sdt-v2-list-heading">
        <div><span className="sdt-v2-section-icon"><Sparkles size={15}/></span><div><h2>{taskListMode === 'day' ? 'خطة اليوم' : scopes.find(item => item.id === taskListMode)?.label || 'المهام'}</h2><small>{visibleTasks.length} مهمة في هذا العرض</small></div></div>
        <span className="sdt-v2-page-count">{safePage + 1} / {pageCount}</span>
      </div>

      <div className="sdt-v2-task-viewport" aria-live="polite">
        {pageTasks.length === 0 ? (
          <div className="sdt-v2-empty"><span><CheckCircle2 size={26}/></span><strong>المساحة جاهزة لخطوتك التالية</strong><small>لا توجد مهام مطابقة لهذا العرض حالياً</small><button type="button" onClick={onAdd}><Plus size={16}/> أضف مهمة</button></div>
        ) : pageTasks.map((task, index) => {
          const subject = getSubjectById(task.subjectId) || { name: 'عام', color: '#8b5cf6' };
          return <motion.article key={task.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: index * 0.045, ease: [0.16, 1, 0.3, 1] }} className={`sdt-v2-task-row ${task.completed ? 'is-complete' : ''}`} style={{ '--item-order': index }}>
            <button type="button" className="sdt-v2-complete" onClick={() => onToggleComplete(task)} aria-label={task.completed ? 'إعادة فتح المهمة' : 'إكمال المهمة'}>{task.completed ? <Check size={17}/> : <Circle size={21}/>}</button>
            <div className="sdt-v2-task-copy"><strong>{task.title}</strong><div className="sdt-v2-task-meta"><span className="sdt-v2-subject" style={{ '--subject-color': subject.color }}>{subject.name}</span><span className={`sdt-v2-priority p-${task.priority || 'medium'}`}>{priorityText[task.priority] || 'متوسطة'}</span>{task.date && <span><CalendarDays size={12}/>{task.date}</span>}{task.estimatedMinutes > 0 && <span><Clock3 size={12}/>{Number(task.estimatedMinutes).toLocaleString('en-US')} د</span>}</div></div>
            <div className="sdt-v2-task-actions">{!task.completed && <button type="button" onClick={() => onFocus(task)} title="ابدأ التركيز" aria-label="ابدأ التركيز"><TimerReset size={16}/></button>}<button type="button" onClick={() => onEdit(task)} title="تعديل" aria-label="تعديل المهمة"><SlidersHorizontal size={15}/></button><button type="button" onClick={() => onDelete(task)} title="حذف" aria-label="حذف المهمة"><X size={16}/></button></div>
          </motion.article>;
        })}
      </div>

      <footer className="sdt-v2-bottomrail">
        <div className="sdt-v2-bottom-hint"><span className="sdt-v2-live-dot"/>{visibleTasks.length > pageSize ? 'تصفح مهامك بالصفحات' : 'كل مهام هذا العرض ظاهرة'}</div>
        <div className="sdt-v2-pagination"><button type="button" disabled={safePage <= 0} onClick={() => setPage(value => Math.max(0, value - 1))} aria-label="الصفحة السابقة"><ArrowRight size={17}/></button><span>{safePage + 1} من {pageCount}</span><button type="button" disabled={safePage >= pageCount - 1} onClick={() => setPage(value => Math.min(pageCount - 1, value + 1))} aria-label="الصفحة التالية"><ArrowLeft size={17}/></button></div>
      </footer>
    </section>
  );
}
