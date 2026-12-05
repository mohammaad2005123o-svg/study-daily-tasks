import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';

const fieldClass = (darkMode) =>
  `w-full min-h-11 rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-indigo-500 ${darkMode
    ? 'border-slate-700 bg-slate-800 text-slate-100 placeholder:text-slate-500'
    : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'}`;

export default function TaskEditor({
  isOpen,
  darkMode,
  editingTask,
  taskForm,
  setTaskForm,
  onSave,
  onClose,
  tasks,
  subjectOptions,
  taskTitleQuery,
  setTaskTitleQuery,
  showTaskTitleSuggestions,
  setShowTaskTitleSuggestions,
  showSubjectSuggestions,
  setShowSubjectSuggestions,
}) {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsMounted(true);
      setIsClosing(false);
      return undefined;
    }
    if (!isMounted) return undefined;
    setIsClosing(true);
    const timer = window.setTimeout(() => setIsMounted(false), window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 0 : 200);
    return () => window.clearTimeout(timer);
  }, [isOpen, isMounted]);

  if (!isMounted) return null;

  const titleSuggestions = (() => {
    const query = taskTitleQuery.trim().toLocaleLowerCase('ar');
    if (!query || !showTaskTitleSuggestions) return [];
    return [...new Set((tasks || []).map((task) => task.title).filter(Boolean))]
      .filter((title) => title.toLocaleLowerCase('ar').includes(query))
      .slice(0, 5);
  })();

  const subjectSuggestions = (() => {
    const query = (taskForm.subjectName || '').trim().toLocaleLowerCase('ar');
    if (!showSubjectSuggestions) return [];
    return (subjectOptions || [])
      .filter((item, index, list) => list.findIndex((entry) => entry.name === item.name) === index)
      .filter((item) => !query || item.name.toLocaleLowerCase('ar').includes(query))
      .slice(0, 8);
  })();

  return (
    <motion.div className={`sdt-task-editor-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm ${isClosing ? "is-closing" : ""}`} role="presentation" aria-hidden={isClosing} inert={isClosing} initial={{ opacity: 0 }} animate={{ opacity: isClosing ? 0 : 1 }} transition={{ duration: isClosing ? 0.2 : 0.25, ease: isClosing ? 'easeIn' : 'easeOut' }}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sdt-task-editor-title"
        initial={{ opacity: 0, y: 10, scale: 0.95 }}
        animate={isClosing ? { opacity: 0, y: 6, scale: 0.97 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: isClosing ? 0.2 : 0.25, ease: isClosing ? 'easeIn' : [0.16, 1, 0.3, 1] }}
        className={`sdt-task-editor ${isClosing ? "is-closing" : ""} w-full max-w-lg rounded-2xl border p-6 shadow-2xl max-h-[90vh] overflow-y-auto ${darkMode
          ? 'bg-slate-900 border-slate-800 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900'}`}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="sdt-eyebrow">{editingTask ? 'تحديث التفاصيل' : 'التقاط مهمة جديدة'}</p>
            <h3 id="sdt-task-editor-title" className="text-lg font-extrabold">
              {editingTask ? 'تعديل المهمة الدراسية' : 'إضافة مهمة دراسية جديدة'}
            </h3>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق محرر المهمة" className={`p-2 rounded-xl border border-current/10 ${darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSave} className="sdt-task-form space-y-4">
          <div>
            <label htmlFor="sdt-task-title" className="block text-sm font-semibold mb-1.5">
              عنوان المهمة <span className="text-rose-500">*</span>
            </label>
            <input
              id="sdt-task-title"
              type="text"
              required
              value={taskForm.title}
              onFocus={() => { setTaskTitleQuery(taskForm.title); setShowTaskTitleSuggestions(true); }}
              onBlur={() => window.setTimeout(() => setShowTaskTitleSuggestions(false), 140)}
              onChange={(event) => {
                setTaskForm((prev) => ({ ...prev, title: event.target.value }));
                setTaskTitleQuery(event.target.value);
                setShowTaskTitleSuggestions(true);
              }}
              placeholder="ما الذي تريد إنجازه؟"
              className={fieldClass(darkMode)}
            />
            {titleSuggestions.length > 0 && (
              <div className={`mt-2 rounded-xl border p-2 space-y-1 ${darkMode ? 'border-slate-700 bg-slate-950' : 'border-slate-200 bg-white'}`} role="listbox" aria-label="اقتراحات من مهامك السابقة">
                {titleSuggestions.map((title) => (
                  <button key={title} type="button" role="option" onMouseDown={(event) => event.preventDefault()} onClick={() => {
                    setTaskForm((prev) => ({ ...prev, title }));
                    setTaskTitleQuery('');
                    setShowTaskTitleSuggestions(false);
                  }} className="block min-h-10 w-full rounded-lg px-3 text-right text-xs hover:bg-indigo-500/10">{title}</button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <label htmlFor="sdt-task-subject" className="block text-sm font-semibold mb-1.5">المادة أو نوع النشاط</label>
            <input
              id="sdt-task-subject"
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showSubjectSuggestions}
              aria-controls="sdt-task-subject-options"
              value={taskForm.subjectName || ''}
              onFocus={() => setShowSubjectSuggestions(true)}
              onBlur={() => window.setTimeout(() => setShowSubjectSuggestions(false), 140)}
              onChange={(event) => {
                const value = event.target.value;
                const match = (subjectOptions || []).find((item) => item.name.toLocaleLowerCase('ar') === value.trim().toLocaleLowerCase('ar'));
                setTaskForm((prev) => ({ ...prev, subjectName: value, subjectId: match?.id || prev.subjectId }));
                setShowSubjectSuggestions(true);
              }}
              placeholder="اختر مادة أو اكتب تصنيفاً جديداً"
              className={fieldClass(darkMode)}
            />
            {subjectSuggestions.length > 0 && (
              <div id="sdt-task-subject-options" role="listbox" className={`absolute z-20 top-full mt-2 w-full rounded-xl border p-2 grid grid-cols-2 gap-2 shadow-xl ${darkMode ? 'border-slate-700 bg-slate-950' : 'border-slate-200 bg-white'}`}>
                {subjectSuggestions.map((item) => (
                  <button key={item.id} type="button" role="option" aria-selected={taskForm.subjectId === item.id} onMouseDown={(event) => event.preventDefault()} onClick={() => {
                    setTaskForm((prev) => ({ ...prev, subjectId: item.id, subjectName: item.name }));
                    setShowSubjectSuggestions(false);
                  }} className="min-h-10 rounded-lg px-3 text-right text-xs font-semibold bg-slate-500/10 hover:bg-indigo-500/15">{item.name}</button>
                ))}
              </div>
            )}
            <p className="mt-2 text-[11px] opacity-60">يمكنك كتابة تصنيف جديد، وسيُحفظ مع المهمة.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="sdt-task-priority" className="block text-sm font-semibold mb-1.5">الأولوية</label>
              <select id="sdt-task-priority" value={taskForm.priority} onChange={(event) => setTaskForm((prev) => ({ ...prev, priority: event.target.value }))} className={fieldClass(darkMode)}>
                <option value="high">عالية</option>
                <option value="medium">متوسطة</option>
                <option value="low">منخفضة</option>
              </select>
            </div>
            <div>
              <label htmlFor="sdt-task-duration" className="block text-sm font-semibold mb-1.5">المدة بالدقائق</label>
              <input id="sdt-task-duration" type="number" min="5" max="480" step="5" value={taskForm.estimatedMinutes} onChange={(event) => setTaskForm((prev) => ({ ...prev, estimatedMinutes: event.target.value }))} className={fieldClass(darkMode)} />
            </div>
            <div>
              <label htmlFor="sdt-task-date" className="block text-sm font-semibold mb-1.5">التاريخ</label>
              <input id="sdt-task-date" type="date" value={taskForm.date} onChange={(event) => setTaskForm((prev) => ({ ...prev, date: event.target.value }))} className={fieldClass(darkMode)} />
            </div>
          </div>

          <div>
            <label htmlFor="sdt-task-notes" className="block text-sm font-semibold mb-1.5">ملاحظات أو تفاصيل إضافية</label>
            <textarea id="sdt-task-notes" rows={3} value={taskForm.notes} onChange={(event) => setTaskForm((prev) => ({ ...prev, notes: event.target.value }))} placeholder="صفحات، روابط، نقاط للمراجعة..." className={`${fieldClass(darkMode)} resize-y min-h-24`} />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={`px-4 py-2.5 rounded-xl text-sm font-semibold ${darkMode ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>إلغاء</button>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md shadow-indigo-600/20">{editingTask ? 'حفظ التعديلات' : 'إضافة المهمة'}</button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
