import React from 'react';
import { BadgeCheck, Circle, Hourglass, PencilLine, Trash2, CalendarDays, Clock3, ArrowUpLeft, ListTodo } from 'lucide-react';
import { groupTasksByCompletion } from './task-view.js';

const priorityLabels = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };

export default function TaskBoard({ tasks, darkMode, getSubjectById, onToggleComplete, onEdit, onDelete, onFocus }) {
  const grouped = groupTasksByCompletion(tasks);
  const columns = [
    { id: 'pending', title: 'قيد الإنجاز', subtitle: 'خطواتك القادمة', items: grouped.pending, completed: false },
    { id: 'completed', title: 'مكتملة', subtitle: 'ما أنجزته', items: grouped.completed, completed: true },
  ];
  const total = tasks.length;
  const done = grouped.completed.length;
  const progress = total ? Math.round((done / total) * 100) : 0;

  return (
    <section className={`sdt-board-shell ${darkMode ? 'is-dark' : 'is-light'}`} dir="rtl">
      <header className="sdt-board-overview">
        <div className="sdt-board-overview-copy">
          <span className="sdt-board-kicker"><ListTodo size={14}/> لوحة الإنجاز</span>
          <h2>كل خطوة لها مكانها.</h2>
          <p>رتّب يومك بهدوء، وراقب تقدّمك خطوة بخطوة.</p>
        </div>
        <div className="sdt-board-progress" aria-label={`نسبة الإنجاز ${progress}%`}>
          <div className="sdt-board-progress-ring" style={{'--progress': `${progress}%`}}>
            <strong>{progress}<small>%</small></strong>
          </div>
          <span>{done} من {total} مكتملة</span>
        </div>
      </header>
      <div className="sdt-board-columns">
        {columns.map((column) => (
          <section key={column.id} className={`sdt-board-column ${column.completed ? 'is-complete' : ''}`}>
            <header className="sdt-board-column-head">
              <div className="sdt-board-column-title">
                <span className="sdt-board-column-mark">{column.completed ? <BadgeCheck size={17}/> : <Hourglass size={17}/>}</span>
                <div><h3>{column.title}</h3><p>{column.subtitle}</p></div>
              </div>
              <span className="sdt-board-column-count">{column.items.length.toLocaleString('en-US')}</span>
            </header>
            <div className="sdt-board-list">
              {column.items.length === 0 ? (
                <div className="sdt-board-empty"><span>{column.completed ? '✓' : '＋'}</span><p>{column.completed ? 'ستظهر إنجازاتك هنا' : 'مساحة جاهزة لمهمتك التالية'}</p></div>
              ) : column.items.map((task) => {
                const subject = getSubjectById(task.subjectId);
                const priority = priorityLabels[task.priority] || priorityLabels.medium;
                return (
                  <article key={task.id} className="sdt-board-task">
                    <button type="button" className="sdt-board-check" onClick={() => onToggleComplete(task)} aria-label={task.completed ? 'إعادة فتح المهمة' : 'إكمال المهمة'}>
                      {task.completed ? <BadgeCheck size={21}/> : <Circle size={21}/>}
                    </button>
                    <div className="sdt-board-task-main">
                      <h4 className={task.completed ? 'is-done' : ''}>{task.title}</h4>
                      <div className="sdt-board-task-meta">
                        <span className="sdt-board-subject" style={{'--subject-color': subject.color}}><i/>{subject.name}</span>
                        <span className={`sdt-board-priority priority-${task.priority || 'medium'}`}>{priority}</span>
                        {task.date && <span className="sdt-board-date"><CalendarDays size={12}/><time dateTime={task.date}>{task.date}</time></span>}
                        {task.estimatedMinutes > 0 && <span className="sdt-board-duration"><Clock3 size={12}/>{Number(task.estimatedMinutes).toLocaleString('en-US')} د</span>}
                      </div>
                      {task.notes && <p className="sdt-board-task-notes">{task.notes}</p>}
                    </div>
                    <div className="sdt-board-task-actions">
                      {!task.completed && <button type="button" onClick={() => onFocus(task)} aria-label="ابدأ التركيز على المهمة" title="ابدأ التركيز"><ArrowUpLeft size={16}/></button>}
                      <button type="button" onClick={() => onEdit(task)} aria-label="تعديل المهمة" title="تعديل"><PencilLine size={16}/></button>
                      <button type="button" onClick={() => onDelete(task)} aria-label="حذف المهمة" title="حذف"><Trash2 size={16}/></button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
