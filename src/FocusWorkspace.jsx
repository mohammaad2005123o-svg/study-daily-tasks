import React from 'react';
import { Timer, Settings, Flame, Coffee, Play, Pause, RotateCcw } from 'lucide-react';

export default function FocusWorkspace({
  darkMode,
  tasksView,
  studyLogs,
  tasks,
  formatDateKey,
  timerMode,
  focusDuration,
  breakDuration,
  showTimerSettings,
  setShowTimerSettings,
  TimerSettingsPanel,
  handleApplyTimerSettings,
  timerProgressPercent,
  formattedTimer,
  linkedTaskId,
  setLinkedTaskId,
  isTimerRunning,
  handleToggleTimerRunning,
  handleResetTimer,
  handleManualLogTimer,
  soundEnabled,
  setSoundEnabled,
  playStudySound,
  notificationPermission,
  enableStudyNotifications,
  reminderEnabled,
  setReminderEnabled,
  reminderTime,
  setReminderTime,
  saveDailyReminder
}) {
  return (
    <aside className={`lg:col-span-12 w-full max-w-4xl mx-auto space-y-5 sdt-focus-page sdt-workspace-pane ${tasksView === 'focus' ? 'sdt-workspace-pane-active' : 'hidden'}`} aria-hidden={tasksView !== 'focus'}>
      <section className="sdt-focus-intro">
        <span className="sdt-focus-orb"><Timer className="h-6 w-6"/></span>
        <div><p className="sdt-eyebrow">مساحة العمل العميق</p><h2>جلسة واحدة. مهمة واحدة. انتباه كامل.</h2><p>اختر ما تريد إنجازه، ثم ابدأ جلستك دون تشتيت.</p></div>
      </section>
      <section className="sdt-focus-metrics" aria-label="ملخص الدراسة اليوم">
        <div><span>وقت الدراسة اليوم</span><strong>{studyLogs.filter((log) => log.date === formatDateKey(new Date())).reduce((sum, log) => sum + (Number(log.minutes) || 0), 0)} <small>دقيقة</small></strong></div>
        <div><span>مهام تنتظر إنجازك</span><strong>{tasks.filter((task) => !task.completed).length} <small>مهمة</small></strong></div>
        <div><span>الجلسة الحالية</span><strong>{timerMode === 'focus' ? 'تركيز' : 'استراحة'}</strong></div>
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
  );
}
