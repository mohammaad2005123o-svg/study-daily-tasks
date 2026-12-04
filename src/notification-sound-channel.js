const CHANNELS = {
  focus: { id: 'study_focus_v3', name: 'رنين انتهاء جلسة التركيز', sound: 'focus_complete' },
  task: { id: 'study_tasks_v3', name: 'إنجاز المهام', sound: 'task_complete' },
  reminder: { id: 'study_reminders_v3', name: 'التذكيرات والاستراحة', sound: 'reminder' },
};

export const NOTIFICATION_CHANNELS = Object.freeze(CHANNELS);

export const NOTIFICATION_SOUND_CHOICES = Object.freeze({
  focus: Object.freeze({ 'focus-bell': 'focus_bell', ascending: 'focus_ascending', 'soft-bell': 'focus_soft_bell' }),
  task: Object.freeze({ 'success-bright': 'success_bright', marimba: 'success_marimba', 'crystal-success': 'success_crystal' }),
  reminder: Object.freeze({ 'soft-ping': 'reminder_soft_ping', 'double-chime': 'reminder_double_chime', pulse: 'reminder_pulse' }),
});

export function resolveNotificationChannel(kind, requestedChoice) {
  const base = CHANNELS[kind] || CHANNELS.focus;
  const choices = NOTIFICATION_SOUND_CHOICES[kind] || {};
  const choice = Object.hasOwn(choices, requestedChoice) ? requestedChoice : 'classic';
  return {
    id: `${base.id}_${choice}`,
    name: `${base.name} — ${choice}`,
    sound: choices[choice] || base.sound,
  };
}
