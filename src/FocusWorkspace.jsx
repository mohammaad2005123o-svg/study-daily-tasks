import React, { useMemo, useState } from 'react';
import {
  AlarmClock, AudioLines, BadgeCheck, BellRing, CalendarClock, Check,
  ChevronDown, Clock3, Coffee, Flame, Maximize2, Pause, Play, RotateCcw,
  Settings2, Volume2, VolumeX, X
} from 'lucide-react';

export default function FocusWorkspace({
  darkMode, studyLogs, tasks, formatDateKey, timerMode, secondsLeft, handleSwitchTimerMode,
  focusDuration, breakDuration, showTimerSettings, setShowTimerSettings, TimerSettingsPanel,
  handleApplyTimerSettings, timerProgressPercent, formattedTimer, linkedTaskId, setLinkedTaskId,
  isTimerRunning, handleToggleTimerRunning, handleResetTimer, handleManualLogTimer,
  soundEnabled, setSoundEnabled, clockSoundEnabled, clockSoundVolume, clockSoundMode, playStudySound, notificationPermission,
  enableStudyNotifications, reminderEnabled, setReminderEnabled, reminderTime,
  setReminderTime, saveDailyReminder
}) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const today = formatDateKey(new Date());
  const todayMinutes = studyLogs.filter(log => log.date === today).reduce((sum, log) => sum + (Number(log.minutes) || 0), 0);
  const completedToday = tasks.filter(task => task.completed && task.date === today).length;
  const pendingTasks = tasks.filter(task => !task.completed);
  const selectedTask = pendingTasks.find(task => task.id === linkedTaskId);
  const isFocus = timerMode === 'focus';
  const progress = Math.max(0, Math.min(100, Number(timerProgressPercent) || 0));
  const circumference = 2 * Math.PI * 118;
  const dashOffset = circumference * (1 - progress / 100);
  const statusLabel = isTimerRunning ? 'الجلسة نشطة' : secondsLeft < (isFocus ? focusDuration : breakDuration) * 60 ? 'الجلسة متوقفة مؤقتاً' : 'جاهز للبدء';

  return (
    <section className={`sdt-v2-screen sdt-v2-focus ${darkMode ? 'is-dark' : 'is-light'}`} dir="rtl" aria-label="مساحة التركيز">
      <header className="sdt-v2-topbar">
        <div className="sdt-v2-brandline"><span className="sdt-v2-mark focus-mark"><AlarmClock size={19}/></span><div><span className="sdt-v2-overline">STADY PHARMA / DEEP WORK</span><h1>مساحة التركيز</h1></div></div>
        <div className="sdt-v2-top-actions">
          <button type="button" className={toolsOpen ? 'is-active' : ''} onClick={() => setToolsOpen(value => !value)} aria-expanded={toolsOpen} aria-label="أدوات التركيز"><Settings2 size={18}/></button>
          <button type="button" className={showTimerSettings ? 'is-active' : ''} onClick={() => setShowTimerSettings(value => !value)} aria-expanded={showTimerSettings} aria-label="إعدادات المؤقت"><Maximize2 size={17}/></button>
        </div>
      </header>

      <div className="sdt-v2-focus-status">
        <span className={`sdt-v2-live-dot ${isTimerRunning ? 'is-running' : ''}`}/><span>{statusLabel}</span>
        <span className="sdt-v2-status-divider"/>
        <span>{todayMinutes.toLocaleString('en-US')} دقيقة دراسة اليوم</span>
        <span className="sdt-v2-status-divider"/>
        <span>{completedToday.toLocaleString('en-US')} مهمة مكتملة</span>
      </div>

      <div className="sdt-v2-focus-stage">
        <div className="sdt-v2-mode-selector" role="group" aria-label="نمط المؤقت">
          <button type="button" onClick={() => handleSwitchTimerMode('focus')} className={isFocus ? 'active focus' : ''}><Flame size={16}/> تركيز <small>{focusDuration} د</small></button>
          <button type="button" onClick={() => handleSwitchTimerMode('break')} className={!isFocus ? 'active break' : ''}><Coffee size={16}/> استراحة <small>{breakDuration} د</small></button>
        </div>

        <div className={`sdt-v2-timer-orbit ${isFocus ? 'mode-focus' : 'mode-break'} ${isTimerRunning ? 'is-running' : ''}`}>
          <svg className="sdt-v2-timer-svg" viewBox="0 0 270 270" role="img" aria-label={`التقدم ${Math.round(progress)} بالمئة`}>
            <circle className="sdt-v2-timer-track" cx="135" cy="135" r="118"/>
            <circle className="sdt-v2-timer-progress" cx="135" cy="135" r="118" strokeDasharray={circumference} strokeDashoffset={dashOffset}/>
            <circle className="sdt-v2-timer-marker" cx="253" cy="135" r="5" transform={`rotate(${progress * 3.6} 135 135)`}/>
          </svg>
          <div className="sdt-v2-timer-center">
            <span className="sdt-v2-timer-caption">{isFocus ? 'وقت التركيز' : 'وقت الاستراحة'}</span>
            <strong dir="ltr">{formattedTimer}</strong>
            <span className="sdt-v2-timer-sub">{isTimerRunning ? 'حافظ على إيقاعك' : 'خذ نفساً وابدأ'}</span>
          </div>
          <div className="sdt-v2-orbit-dot dot-one"/><div className="sdt-v2-orbit-dot dot-two"/>
        </div>

        <div className="sdt-v2-focus-task">
          <span className="sdt-v2-focus-task-icon"><TargetIcon/></span>
          <div className="sdt-v2-focus-task-select"><small>أركز الآن على</small><select aria-label="المهمة المرتبطة بالجلسة" value={linkedTaskId} onChange={event => setLinkedTaskId(event.target.value)}><option value="">جلسة عامة بدون مهمة محددة</option>{pendingTasks.map(task => <option key={task.id} value={task.id}>{task.title}</option>)}</select></div>
          {selectedTask && <span className="sdt-v2-task-estimate">{selectedTask.estimatedMinutes || 30} د</span>}
        </div>

        <div className="sdt-v2-focus-controls">
          <button type="button" className="sdt-v2-reset-button" onClick={handleResetTimer} aria-label="إعادة ضبط المؤقت"><RotateCcw size={19}/></button>
          <button type="button" className="sdt-v2-main-control" onClick={handleToggleTimerRunning}>{isTimerRunning ? <><Pause size={20} fill="currentColor"/> إيقاف مؤقت</> : <><Play size={20} fill="currentColor"/> {secondsLeft < (isFocus ? focusDuration : breakDuration) * 60 ? 'استئناف التركيز' : 'ابدأ الجلسة'}</>}</button>
          <button type="button" className={`sdt-v2-sound-button ${soundEnabled ? 'enabled' : ''}`} onClick={() => setSoundEnabled(value => !value)} aria-label={soundEnabled ? 'كتم الصوت' : 'تفعيل الصوت'}>{soundEnabled ? <Volume2 size={19}/> : <VolumeX size={19}/>}</button>
        </div>
        {isFocus && <button type="button" className="sdt-v2-log-session" onClick={handleManualLogTimer}>إنهاء الجلسة وتسجيل الوقت</button>}
      </div>

      {showTimerSettings && <div className="sdt-v2-settings-overlay"><div className="sdt-v2-settings-card"><div className="sdt-v2-settings-heading"><strong>ضبط إيقاع الجلسة</strong><button type="button" onClick={() => setShowTimerSettings(false)} aria-label="إغلاق الإعدادات"><X size={18}/></button></div><TimerSettingsPanel darkMode={darkMode} focusDuration={focusDuration} breakDuration={breakDuration} onApply={handleApplyTimerSettings} onCancel={() => setShowTimerSettings(false)}/></div></div>}

      {toolsOpen && <div className="sdt-v2-tools-overlay" role="dialog" aria-label="أدوات التركيز">
        <div className="sdt-v2-tools-card"><div className="sdt-v2-settings-heading"><strong>إعدادات التجربة</strong><button type="button" onClick={() => setToolsOpen(false)} aria-label="إغلاق"><X size={18}/></button></div>
          <div className="sdt-v2-tool-row"><span><AudioLines size={17}/> صوت النبض والتنبيهات</span><button type="button" role="switch" aria-checked={soundEnabled} onClick={() => setSoundEnabled(value => !value)}>{soundEnabled ? <Volume2 size={16}/> : <VolumeX size={16}/>} {soundEnabled ? 'مفعّل' : 'مكتوم'}</button></div>
          <div className="sdt-v2-tool-row"><span><Clock3 size={17}/> ساعة Tick-Tock</span><span className={clockSoundEnabled && soundEnabled ? 'text-emerald-500' : 'opacity-55'}>{clockSoundEnabled && soundEnabled ? (clockSoundMode === 'mechanical' ? 'ميكانيكية' : 'رقمية') : 'متوقفة'}</span></div>
          <p className="text-[10px] leading-5 opacity-60">تعمل الساعة أثناء بقاء التطبيق مفتوحاً والمؤقت نشطاً فقط.</p>
          <div className="sdt-v2-tool-row"><span><BellRing size={17}/> إشعارات نهاية الجلسة</span><button type="button" onClick={enableStudyNotifications}>{notificationPermission === 'granted' ? <Check size={16}/> : <BellRing size={16}/>} {notificationPermission === 'granted' ? 'مفعّلة' : 'تفعيل'}</button></div>
          <div className="sdt-v2-reminder"><div><CalendarClock size={17}/><span>تذكير يومي</span></div><label><input type="checkbox" checked={reminderEnabled} onChange={event => setReminderEnabled(event.target.checked)}/> تفعيل</label><input aria-label="وقت التذكير اليومي" type="time" value={reminderTime} onChange={event => setReminderTime(event.target.value)}/><button type="button" onClick={saveDailyReminder}>حفظ</button></div>
          <div className="sdt-v2-sound-preview"><button type="button" onClick={() => playStudySound('focus')}><Play size={14}/> معاينة صوت التركيز</button><button type="button" onClick={() => playStudySound('task')}><BadgeCheck size={14}/> معاينة الإنجاز</button></div>
        </div>
      </div>}

      <footer className="sdt-v2-focus-footer"><span><Clock3 size={15}/> {isFocus ? 'كل دقيقة تركيز تُحتسب في سجلك' : 'استراحة قصيرة تعيد صفاءك'}</span><span>{pendingTasks.length} مهمة بانتظارك</span></footer>
    </section>
  );
}

function TargetIcon() {
  return <span className="sdt-v2-target-icon"><span/></span>;
}
