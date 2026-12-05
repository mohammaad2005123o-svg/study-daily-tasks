import React from 'react';
import { CheckCircle2, Circle, Timer, Edit3, Trash2 } from 'lucide-react';
import { groupTasksByCompletion } from './task-view.js';

const priorityLabels = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };

export default function TaskBoard({ tasks, darkMode, getSubjectById, onToggleComplete, onEdit, onDelete, onFocus }) {
  const grouped = groupTasksByCompletion(tasks);
  const columns = [
    { id: 'pending', title: 'قيد الإنجاز', items: grouped.pending, completed: false },
    { id: 'completed', title: 'مكتملة', items: grouped.completed, completed: true },
  ];

  return (
    <div className="sdt-kanban-board" dir="rtl">
      {columns.map((column) => {
        const items = column.items;
        return (
          <section key={column.id} className={`sdt-kanban-column ${darkMode ? 'sdt-kanban-dark' : 'sdt-kanban-light'}`}>
            <header>
              <div><span className={column.completed ? 'sdt-kanban-dot done' : 'sdt-kanban-dot'} /><h3>{column.title}</h3></div>
              <span className="sdt-kanban-count">{items.length}</span>
            </header>
            <div className="sdt-kanban-cards">
              {items.length === 0 ? (
                <p className="sdt-kanban-empty">{column.completed ? 'لا توجد مهام مكتملة هنا بعد' : 'لا توجد مهام بانتظارك في هذا العرض'}</p>
              ) : items.map((task) => {
                const subject = getSubjectById(task.subjectId);
                return (
                  <article key={task.id} className="sdt-kanban-card">
                    <div className="flex items-start gap-2.5">
                      <button type="button" onClick={() => onToggleComplete(task)} aria-label={task.completed ? 'إعادة فتح المهمة' : 'إكمال المهمة'} className="mt-0.5 shrink-0">
                        {task.completed ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <Circle className="h-5 w-5 opacity-45" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <h4 className={task.completed ? 'line-through opacity-55' : ''}>{task.title}</h4>
                        <div className="sdt-kanban-meta">
                          <span style={{ color: subject.color }}>{subject.name}</span>
                          <span>{priorityLabels[task.priority] || 'متوسطة'}</span>
                          {task.date && <time dateTime={task.date}>{task.date}</time>}
                        </div>
                        {task.notes && <p className="sdt-kanban-notes">{task.notes}</p>}
                      </div>
                    </div>
                    <footer>
                      {!task.completed && <button type="button" onClick={() => onFocus(task)} aria-label="التركيز على هذه المهمة"><Timer className="h-4 w-4" /></button>}
                      <button type="button" onClick={() => onEdit(task)} aria-label="تعديل المهمة"><Edit3 className="h-4 w-4" /></button>
                      <button type="button" onClick={() => onDelete(task)} aria-label="حذف المهمة"><Trash2 className="h-4 w-4" /></button>
                    </footer>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
