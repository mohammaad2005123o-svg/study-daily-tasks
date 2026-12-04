import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PREFERENCE_KEYS, PREFERENCE_DEFAULTS, getJsonPreference } from './app-preferences.js';
import { createSerialQueue } from './serial-queue.js';
import { parseDailyReminderTime } from './notification-time.js';
import { normalizeExactAlarmPermission } from './exact-alarm.js';

const CHANNELS = {
  focus: { id: 'study_focus_v3', name: 'رنين انتهاء جلسة التركيز', sound: 'focus_complete' },
  task: { id: 'study_tasks_v3', name: 'إنجاز المهام', sound: 'task_complete' },
  reminder: { id: 'study_reminders_v3', name: 'التذكيرات والاستراحة', sound: 'reminder' },
};
const NOTIFICATION_SOUND_CHOICES = {
  focus: { 'focus-bell': 'focus_bell', ascending: 'focus_ascending', 'soft-bell': 'focus_soft_bell' },
  task: { 'success-bright': 'success_bright', marimba: 'success_marimba', 'crystal-success': 'success_crystal' },
  reminder: { 'soft-ping': 'reminder_soft_ping', 'double-chime': 'reminder_double_chime', pulse: 'reminder_pulse' },
};
function getSelectedChannel(kind) {
  const base = CHANNELS[kind] || CHANNELS.focus;
  let choice = 'classic';
  const choices = getJsonPreference(PREFERENCE_KEYS.soundChoices, PREFERENCE_DEFAULTS.soundChoices);
  choice = choices[kind] || 'classic';
  const sound = NOTIFICATION_SOUND_CHOICES[kind]?.[choice] || base.sound;
  return { id: `${base.id}_${choice}`, name: `${base.name} — ${choice}`, sound };
}
const TIMER_NOTIFICATION_ID = 9410;
const DAILY_REMINDER_ID = 9411;
let channelsReady = false;
let channelsInitialization = null;
const enqueueTimerNotification = createSerialQueue();
const enqueueDailyReminder = createSerialQueue();
let lastTapAt = 0;


let activeAudio = null;
let activeAudioContext = null;
let activeOscillators = [];
let activeSoundTimer = null;

export function stopStudySound() {
  if (activeSoundTimer) { clearTimeout(activeSoundTimer); activeSoundTimer = null; }
  if (activeAudio) { try { activeAudio.pause(); activeAudio.currentTime = 0; } catch {} activeAudio = null; }
  activeOscillators.forEach(oscillator => { try { oscillator.stop(); } catch {} });
  activeOscillators = [];
  if (activeAudioContext) { const context = activeAudioContext; activeAudioContext = null; context.close().catch(() => {}); }
}

export async function checkExactAlarmPermission() {
  if (!Capacitor.isNativePlatform()) return 'granted';
  try {
    return normalizeExactAlarmPermission(await LocalNotifications.checkExactNotificationSetting());
  } catch (error) {
    console.warn('Exact alarm permission check failed:', error);
    return 'unknown';
  }
}

export async function requestExactAlarmPermission() {
  if (!Capacitor.isNativePlatform()) return 'granted';
  try {
    const current = await checkExactAlarmPermission();
    if (current === 'granted') return current;
    const result = await LocalNotifications.changeExactNotificationSetting();
    const returnedState = normalizeExactAlarmPermission(result);
    if (returnedState === 'granted') return returnedState;
    return await checkExactAlarmPermission();
  } catch (error) {
    console.warn('Exact alarm permission request failed:', error);
    return 'unknown';
  }
}

export async function requestStudyNotificationPermission() {
  try {
    if (!Capacitor.isNativePlatform()) {
      if (!('Notification' in window)) return 'denied';
      return await Notification.requestPermission();
    }
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
    if (permission.display === 'granted') await ensureChannels();
    return permission.display;
  } catch (error) {
    console.warn('Notification permission request failed:', error);
    return 'denied';
  }
}

async function ensureChannels() {
  if (!Capacitor.isNativePlatform() || channelsReady) return;
  if (channelsInitialization) return channelsInitialization;
  channelsInitialization = (async () => {
    for (const [kind, base] of Object.entries(CHANNELS)) {
      const choices = Object.entries(NOTIFICATION_SOUND_CHOICES[kind] || {});
      const channels = [{ id: `${base.id}_classic`, name: `${base.name} — classic`, sound: base.sound },
        ...choices.map(([choice, sound]) => ({ id: `${base.id}_${choice}`, name: `${base.name} — ${choice}`, sound }))];
      for (const channel of channels) {
        await LocalNotifications.createChannel({
          id: channel.id,
          name: channel.name,
          description: 'إشعارات تطبيق study_ByOrabi',
          importance: 5,
          visibility: 1,
          sound: channel.sound,
          vibration: true,
          lights: true,
          lightColor: '#6366f1',
        });
      }
    }
    channelsReady = true;
  })();
  try {
    await channelsInitialization;
  } catch (error) {
    channelsInitialization = null;
    throw error;
  }
}

const SOUND_FILES = {
  tap: 'ui_tap',
  focus: 'focus_complete',
  task: 'task_complete',
  reminder: 'reminder',
};

const TONES = {
  'soft-click': [760, 0.045, 'sine'],
  'digital-tick': [1180, 0.055, 'square'],
  'crystal-tap': [1450, 0.12, 'sine'],
  'success-bright': [[660, 880, 1175], 0.48, 'sine'],
  marimba: [[523, 659, 784], 0.62, 'triangle'],
  'crystal-success': [[784, 988, 1318], 0.72, 'sine'],
  'focus-bell': [[523, 659, 784], 1.05, 'sine'],
  ascending: [[440, 554, 659, 880], 0.9, 'triangle'],
  'soft-bell': [[392, 494, 587], 1.1, 'sine'],
  'soft-ping': [880, 0.42, 'sine'],
  'double-chime': [[659, 880], 0.72, 'sine'],
  pulse: [[440, 660, 440], 0.8, 'triangle'],
};

function playToneSequence(frequencies, duration, waveform = 'sine') {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  const context = new AudioContextClass();
  activeAudioContext = context;
  activeOscillators = [];
  const notes = Array.isArray(frequencies) ? frequencies : [frequencies];
  const noteDuration = duration / notes.length;
  notes.forEach((frequency, index) => {
    const start = context.currentTime + index * noteDuration;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + noteDuration * 0.92);
    activeOscillators.push(oscillator);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + noteDuration);
  });
  activeSoundTimer = window.setTimeout(() => { if (activeAudioContext === context) { activeAudioContext = null; activeOscillators = []; } context.close().catch(() => {}); activeSoundTimer = null; }, duration * 1000 + 120);
  return true;
}

export function playStudySound(kind = 'focus', choice) {
  if (typeof window === 'undefined') return;
  stopStudySound();
  const now = Date.now();
  if (kind === 'tap' && now - lastTapAt < 65) return;
  if (kind === 'tap') lastTapAt = now;
  let selected = choice;
  if (!selected) {
    const choices = getJsonPreference(PREFERENCE_KEYS.soundChoices, PREFERENCE_DEFAULTS.soundChoices);
    selected = choices[kind];
  }
  if (selected && selected !== 'classic' && TONES[selected]) {
    const [frequencies, duration, waveform] = TONES[selected];
    try { if (playToneSequence(frequencies, duration, waveform)) return; } catch (error) { console.debug('Tone playback unavailable:', error); }
  }
  try {
    const audio = new Audio(`/sounds/${SOUND_FILES[kind] || SOUND_FILES.focus}.wav`);
    activeAudio = audio;
    audio.preload = 'auto';
    audio.volume = kind === 'tap' ? 0.18 : 0.82;
    const playback = audio.play();
    if (playback?.catch) playback.catch((error) => { if (activeAudio === audio) activeAudio = null; console.debug('Audio playback blocked:', error); });
  } catch (error) {
    console.warn('Audio playback unavailable:', error);
  }
}

export function scheduleTimerNotification(seconds, mode = 'focus') {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  return enqueueTimerNotification(async () => {
    // Remove the previous timer first, even if permission was revoked or
    // channel initialization now fails, so an obsolete alarm cannot linger.
    await LocalNotifications.cancel({ notifications: [{ id: TIMER_NOTIFICATION_ID }] });
    await ensureChannels();
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') return;
    const channel = getSelectedChannel(mode === 'focus' ? 'focus' : 'reminder');
    await LocalNotifications.schedule({
      notifications: [{
        id: TIMER_NOTIFICATION_ID,
        title: mode === 'focus' ? 'اكتملت جلسة التركيز' : 'انتهت الاستراحة',
        body: mode === 'focus' ? 'أحسنت! انتهت جلسة التركيز. خذ استراحة قصيرة.' : 'انتهت الاستراحة، حان وقت جولة تركيز جديدة.',
        schedule: { at: new Date(Date.now() + Math.max(1, seconds) * 1000), allowWhileIdle: true },
        channelId: channel.id,
        smallIcon: 'ic_stat_icon_config_sample',
        extra: { type: 'pomodoro', mode },
      }],
    });
  });
}

export function cancelTimerNotification() {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  return enqueueTimerNotification(() =>
    LocalNotifications.cancel({ notifications: [{ id: TIMER_NOTIFICATION_ID }] })
  );
}

export function scheduleDailyReminder(time = '19:00') {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  return enqueueDailyReminder(async () => {
    // Clear any previously scheduled reminder before rejecting corrupted
    // persisted time values, so an obsolete reminder cannot remain active.
    await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
    const parsedTime = parseDailyReminderTime(time);
    if (!parsedTime) {
      throw new RangeError('Invalid daily reminder time; expected HH:mm.');
    }
    await ensureChannels();
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') return;
    const { hour, minute } = parsedTime;
    await LocalNotifications.schedule({
      notifications: [{
        id: DAILY_REMINDER_ID,
        title: 'موعد الدراسة',
        body: 'حان وقت مراجعة مهامك الدراسية وتحقيق تقدم جديد.',
        schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
        channelId: getSelectedChannel('reminder').id,
        extra: { type: 'daily-study-reminder' },
      }],
    });
  });
}

export function cancelDailyReminder() {
  if (!Capacitor.isNativePlatform()) return Promise.resolve();
  return enqueueDailyReminder(() =>
    LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] })
  );
}

export async function showStudyNotification(title, body, kind = 'focus') {
  if (!Capacitor.isNativePlatform()) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.ico' });
    }
    return;
  }
  await ensureChannels();
  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') return;
  const channel = getSelectedChannel(kind === 'task' ? 'task' : kind === 'reminder' ? 'reminder' : 'focus');
  await LocalNotifications.schedule({
    notifications: [{
      id: Math.floor(Date.now() % 2000000000),
      title,
      body,
      schedule: { at: new Date(Date.now() + 500) },
      channelId: channel.id,
      extra: { type: 'study-event', kind },
    }],
  });
}
