import React from 'react';
import { AlarmClock, SlidersHorizontal, Flame, Coffee, Play, Pause, RotateCcw, Volume2, VolumeX, BellRing, CalendarClock, Crosshair, Clock, BadgeCheck, AudioLines, Sparkles } from 'lucide-react';

export default function FocusWorkspace({
  darkMode, studyLogs, tasks, formatDateKey, timerMode, secondsLeft, handleSwitchTimerMode,
  focusDuration, breakDuration, showTimerSettings, setShowTimerSettings, TimerSettingsPanel,
  handleApplyTimerSettings, timerProgressPercent, formattedTimer, linkedTaskId, setLinkedTaskId,
  isTimerRunning, handleToggleTimerRunning, handleResetTimer, handleManualLogTimer,
  soundEnabled, setSoundEnabled, playStudySound, notificationPermission,
  enableStudyNotifications, reminderEnabled, setReminderEnabled, reminderTime,
  setReminderTime, saveDailyReminder
}) {
  const today = formatDateKey(new Date());
  const todayMinutes = studyLogs.filter((log) => log.date === today).reduce((sum, log) => sum + (Number(log.minutes) || 0), 0);
  const completedToday = tasks.filter((task) => task.completed && task.date === today).length;
  const pendingTasks = tasks.filter((task) => !task.completed);
  const focusPercent = Math.max(0, Math.min(100, Number(timerProgressPercent) || 0));
  const isFocus = timerMode === 'focus';

  return (
    <section className={`sdt-focus-studio ${darkMode ? 'is-dark' : 'is-light'}`} dir="rtl" aria-label="مساحة التركيز">
      <header className="sdt-focus-studio-head">
        <div>
          <span className="sdt-focus-kicker"><Sparkles size={14}/> مساحة التركيز</span>
          <h2>ادخل في إيقاعك.</h2>
          <p>جلسة واضحة، مهمة واحدة، ووقت تستثمره بوعي.</p>
        </div>
        <button type="button" className="sdt-focus-settings-trigger" onClick={() => setShowTimerSettings((value) => !value)} aria-label="إعدادات المؤقت" aria-expanded={showTimerSettings}><SlidersHorizontal size={19}/></button>
      </header>

      <div className="sdt-focus-stats">
        <div><span className="sdt-focus-stat-icon mint"><Clock size={16}/></span><small>دراسة اليوم</small><strong>{todayMinutes.toLocaleString('en-US')} <em>دقيقة</em></strong></div>
        <div><span className="sdt-focus-stat-icon amber"><BadgeCheck size={16}/></span><small>إنجازات اليوم</small><strong>{completedToday.toLocaleString('en-US')} <em>مهمة</em></strong></div>
        <div><span className="sdt-focus-stat-icon violet"><Crosshair size={16}/></span><small>مهام متبقية</small><strong>{pendingTasks.length.toLocaleString('en-US')} <em>مهمة</em></strong></div>
      </div>

      {showTimerSettings && (
        <div className="sdt-focus-settings-panel">
          <AlarmClockSettingsPanel darkMode={darkMode} focusDuration={focusDuration} breakDuration={breakDuration} onApply={handleApplyTimerSettings} onCancel={() => setShowTimerSettings(false)} />
        </div>
      )}

      <section className={`sdt-focus-console ${isFocus ? 'mode-focus' : 'mode-break'}`}>
        <div className="sdt-focus-console-top">
          <div className="sdt-focus-mode-label"><span className="sdt-focus-live-dot"/>{isTimerRunning ? 'الجلسة تعمل الآن' : 'جاهز لجلسة جديدة'}</div>
          <span className="sdt-focus-cycle">{isFocus ? '01 / جلسة تركيز' : '02 / استراحة'}</span>
        </div>

        <div className="sdt-focus-mode-switch" role="group" aria-label="نوع الجلسة">
          <button type="button" onClick={() => handleSwitchTimerMode('focus')} className={isFocus ? 'active' : ''}><Flame size={16}/> تركيز <span>{Number(focusDuration).toLocaleString('en-US')} د</span></button>
          <button type="button" onClick={() => handleSwitchTimerMode('break')} className={!isFocus ? 'active' : ''}><Coffee size={16}/> استراحة <span>{Number(breakDuration).toLocaleString('en-US')} د</span></button>
        </div>

        <div className="sdt-focus-clock-wrap">
          <div className="sdt-focus-clock" style={{'--focus-progress': `${focusPercent}%`}}>
            <div className="sdt-focus-clock-inner">
              <span className="sdt-focus-clock-caption">{isFocus ? 'وقت التركيز' : 'وقت الاستراحة'}</span>
              <strong dir="ltr">{formattedTimer}</strong>
              <span className="sdt-focus-clock-foot">{isTimerRunning ? 'استمر، أنت على المسار' : 'كل دقيقة تصنع فرقاً'}</span>
            </div>
          </div>
        </div>

        <div className="sdt-focus-linked-task">
          <label htmlFor="sdt-focus-task">المهمة التي تعمل عليها</label>
          <div className="sdt-focus-select-wrap">
            <Crosshair size={17}/>
            <select id="sdt-focus-task" value={linkedTaskId} onChange={(event) => setLinkedTaskId(event.target.value)}>
              <option value="">جلسة عامة بدون مهمة محددة</option>
              {pendingTasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
            </select>
          </div>
        </div>

        <div className="sdt-focus-controls">
          <button type="button" onClick={handleToggleTimerRunning} className="sdt-focus-primary">
            {isTimerRunning ? <><Pause size={19}/> إيقاف مؤقت</> : <><Play size={19} fill="currentColor"/> {secondsLeft === (isFocus ? focusDuration : breakDuration) * 60 ? 'ابدأ الجلسة' : 'استئناف الجلسة'}</>}
          </button>
          <button type="button" onClick={handleResetTimer} className="sdt-focus-reset" aria-label="إعادة ضبط المؤقت" title="إعادة ضبط"><RotateCcw size={18}/></button>
        </div>
        {isFocus && <button type="button" onClick={handleManualLogTimer} className="sdt-focus-log">إنهاء الجلسة وتسجيل الوقت</button>}
      </section>

      <div className="sdt-focus-tools">
        <section className="sdt-focus-tool-card">
          <div className="sdt-focus-tool-heading"><span className="sdt-focus-tool-icon sound"><AudioLines size={17}/></span><div><h3>الصوت والإيقاع</h3><p>تحكم في التنبيهات الصوتية أثناء الجلسة</p></div></div>
          <button type="button" role="switch" aria-checked={soundEnabled} onClick={() => setSoundEnabled((value) => !value)} className={`sdt-focus-sound-switch ${soundEnabled ? 'enabled' : ''}`}><span/>{soundEnabled ? <><Volume2 size={15}/> الصوت مفعّل</> : <><VolumeX size={15}/> الصوت متوقف</>}</button>
          <div className="sdt-focus-preview-row">
            <button type="button" onClick={() => playStudySound('focus')}><Play size={13}/> معاينة صوت التركيز</button>
            <button type="button" onClick={() => playStudySound('task')}><BadgeCheck size={13}/> صوت الإنجاز</button>
          </div>
        </section>

        <section className="sdt-focus-tool-card">
          <div className="sdt-focus-tool-heading"><span className="sdt-focus-tool-icon notice"><BellRing size={17}/></span><div><h3>تنبيهات الجهاز</h3><p>{notificationPermission === 'granted' ? 'إذن الإشعارات مفعّل' : 'فعّل الإشعارات لعرض تنبيهات الجلسة'}</p></div></div>
          <button type="button" onClick={enableStudyNotifications} className="sdt-focus-notification-button"><BellRing size={15}/> تفعيل إشعارات الجهاز</button>
        </section>

        <section className="sdt-focus-tool-card sdt-focus-reminder">
          <div className="sdt-focus-tool-heading"><span className="sdt-focus-tool-icon reminder"><CalendarClock size={17}/></span><div><h3>تذكير يومي</h3><p>موعد ثابت للعودة إلى الدراسة</p></div></div>
          <label className="sdt-focus-reminder-toggle"><span>تفعيل التذكير اليومي</span><input type="checkbox" checked={reminderEnabled} onChange={(event) => setReminderEnabled(event.target.checked)}/></label>
          <div className="sdt-focus-reminder-controls"><input aria-label="وقت التذكير اليومي" type="time" value={reminderTime} onChange={(event) => setReminderTime(event.target.value)}/><button type="button" onClick={saveDailyReminder}>حفظ الموعد</button></div>
        </section>
      </div>
    </section>
  );
}
