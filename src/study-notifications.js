import { Capacitor } from '@capacitor/core';
import { SERVER_BASE_URL } from './app-updates.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';

const CHANNELS = {
  focus: { id: 'study_focus_v6', name: 'رنين انتهاء جلسة التركيز', sound: 'focus_bell' },
  task: { id: 'study_tasks_v6', name: 'إنجاز المهام', sound: 'success_bright' },
  reminder: { id: 'study_reminders_v6', name: 'التذكيرات والاستراحة', sound: 'reminder_double_chime' },
};
export const DEFAULT_SOUND_CHOICES = { tap: 'sonar-tap', focus: 'deep-chime', task: 'victory-bells', reminder: 'soft-pulse' };
const NOTIFICATION_SOUND_CHOICES = {
  focus: { 'focus-bell': 'focus_bell', ascending: 'focus_ascending', 'soft-bell': 'focus_soft_bell' },
  task: { 'success-bright': 'success_bright', marimba: 'success_marimba', 'crystal-success': 'success_crystal' },
  reminder: { 'soft-ping': 'reminder_soft_ping', 'double-chime': 'reminder_double_chime', pulse: 'reminder_pulse' },
};
function getSelectedChannel(kind) {
  const base = CHANNELS[kind] || CHANNELS.focus;
  let choice = DEFAULT_SOUND_CHOICES[kind] || 'soft-click';
  try { const saved = JSON.parse(localStorage.getItem('sdt_sound_choices') || '{}')[kind]; if (saved && saved !== 'classic' && NOTIFICATION_SOUND_CHOICES[kind]?.[saved]) choice = saved; } catch {}
  const sound = NOTIFICATION_SOUND_CHOICES[kind]?.[choice] || base.sound;
  return { id: `${base.id}_${choice}`, name: `${base.name} — ${choice}`, sound };
}
const TIMER_NOTIFICATION_ID = 9410;
const DAILY_REMINDER_ID = 9411;
const PUSH_CHANNEL = { id: 'study_push_v6_signature', name: 'إشعارات التطبيق', sound: 'notification_signature' };
let pushSetupPromise = null;
const PUSH_SEEN_KEY = 'sdt_seen_remote_push_ids';
function hasSeenPush(id) { try { const ids = JSON.parse(localStorage.getItem(PUSH_SEEN_KEY) || '[]'); return Array.isArray(ids) && ids.includes(id); } catch { return false; } }
function rememberPush(id) { try { const ids = JSON.parse(localStorage.getItem(PUSH_SEEN_KEY) || '[]'); const next = [...new Set([...(Array.isArray(ids) ? ids : []), id])].slice(-500); localStorage.setItem(PUSH_SEEN_KEY, JSON.stringify(next)); } catch {} }
function stableNotificationId(value) { let hash = 2166136261; for (const char of String(value)) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); } return (hash >>> 0) % 2000000000 || 1; }

// Initialize Firebase Cloud Messaging on Android/iOS. The token is exposed as
// a same-app event so a future authenticated backend registration can consume it.
export async function initializeRemotePushNotifications(requestPermission = false) {
  if (!Capacitor.isNativePlatform()) return false;
  if (pushSetupPromise) return pushSetupPromise;
  pushSetupPromise = (async () => {
    let permission = await PushNotifications.checkPermissions();
    if (permission.receive !== 'granted' && requestPermission) permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') {
      // Allow a later explicit permission grant to retry token registration.
      pushSetupPromise = null;
      return false;
    }

    await ensureChannels();
    await PushNotifications.addListener('registration', token => {
      try { localStorage.setItem('sdt_fcm_token', token.value); } catch {}
      fetch(SERVER_BASE_URL + '/api/push/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.value, platform: 'android', appId: 'com.study.dailytasks' }),
        keepalive: true,
      }).catch(error => console.warn('FCM token registration failed:', error));
      window.dispatchEvent(new CustomEvent('sdt:fcm-token', { detail: token.value }));
    });
    await PushNotifications.addListener('registrationError', error => {
      console.warn('FCM registration failed:', error);
    });
    await PushNotifications.addListener('pushNotificationReceived', notification => {
      const data = notification.data || {};
      const eventId = String(data.eventId || data.notificationId || data.id || `${notification.title || ''}:${notification.body || ''}`);
      if (hasSeenPush(eventId)) return;
      const title = notification.title || 'Study Pharma';
      const body = notification.body || '';
      if (!body && !title) return;
      LocalNotifications.schedule({
        notifications: [{
          id: stableNotificationId(eventId),
          title,
          body,
          schedule: { at: new Date(Date.now() + 250) },
          channelId: PUSH_CHANNEL.id,
          extra: notification.data || {},
        }],
      }).then(() => rememberPush(eventId)).catch(error => console.warn('Foreground push display failed:', error));
    });
    await PushNotifications.addListener('pushNotificationActionPerformed', action => {
      window.dispatchEvent(new CustomEvent('sdt:push-action', { detail: action.notification?.data || {} }));
    });
    await PushNotifications.register();
    return true;
  })().catch(error => {
    pushSetupPromise = null;
    console.warn('Remote push initialization failed:', error);
    return false;
  });
  return pushSetupPromise;
}

let channelsReady = false;
let lastTapAt = 0;
let activeAudio = null;
let activeAudioContext = null;
let activeOscillators = [];
let activeSoundTimer = null;
let clockAudioContext = null;
let clockNoiseBuffer = null;

export function unlockStudyAudio() {
  if (typeof window === 'undefined') return false;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  try {
    if (!clockAudioContext || clockAudioContext.state === 'closed') {
      clockAudioContext = new AudioContextClass();
    }
    if (clockAudioContext.state === 'suspended') {
      clockAudioContext.resume().catch(error => console.debug('Clock audio unlock failed:', error));
    }
    return true;
  } catch (error) {
    console.debug('Clock audio initialization unavailable:', error);
    return false;
  }
}

export function playClockTick(mode = 'mechanical', volume = 0.35, isTick = true) {
  if (typeof window === 'undefined') return false;
  const level = Math.max(0, Math.min(1, Number(volume) || 0));
  if (level === 0) return false;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  try {
    if (!clockAudioContext || clockAudioContext.state === 'closed') {
      clockAudioContext = new AudioContextClass();
      const frames = Math.max(1, Math.floor(clockAudioContext.sampleRate * 0.035));
      clockNoiseBuffer = clockAudioContext.createBuffer(1, frames, clockAudioContext.sampleRate);
      const data = clockNoiseBuffer.getChannelData(0);
      for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    }
    const context = clockAudioContext;
    if (context.state === 'suspended') context.resume().catch(() => {});
    const now = context.currentTime;
    const gain = context.createGain();
    const filter = context.createBiquadFilter();
    const click = context.createBufferSource();
    const body = context.createOscillator();
    const bodyGain = context.createGain();
    const mechanical = mode !== 'digital';
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(mechanical ? (isTick ? 2350 : 1650) : 3100, now);
    filter.Q.setValueAtTime(mechanical ? 1.25 : 0.8, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(level * (mechanical ? 0.34 : 0.22), now + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (mechanical ? 0.026 : 0.012));
    click.buffer = clockNoiseBuffer;
    click.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    body.type = 'sine';
    body.frequency.setValueAtTime(mechanical ? (isTick ? 980 : 720) : 1450, now);
    bodyGain.gain.setValueAtTime(level * 0.0001, now);
    bodyGain.gain.exponentialRampToValueAtTime(level * (mechanical ? 0.12 : 0.06), now + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + (mechanical ? 0.045 : 0.018));
    body.connect(bodyGain);
    bodyGain.connect(context.destination);
    click.start(now);
    body.start(now);
    click.stop(now + 0.035);
    body.stop(now + 0.05);
    return true;
  } catch (error) {
    console.debug('Clock sound unavailable:', error);
    return false;
  }
}

export function stopStudySound() {
  if (activeSoundTimer) { clearTimeout(activeSoundTimer); activeSoundTimer = null; }
  if (activeAudio) { try { activeAudio.pause(); activeAudio.currentTime = 0; } catch {} activeAudio = null; }
  activeOscillators.forEach(oscillator => { try { oscillator.stop(); } catch {} });
  activeOscillators = [];
  if (activeAudioContext) { const context = activeAudioContext; activeAudioContext = null; context.close().catch(() => {}); }
}

export async function requestStudyNotificationPermission() {
  try {
    if (!Capacitor.isNativePlatform()) {
      if (!('Notification' in window)) return 'denied';
      return await Notification.requestPermission();
    }
    let permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
    if (permission.display === 'granted') {
      await ensureChannels();
    }
    return permission.display;
  } catch (error) {
    console.warn('Notification permission request failed:', error);
    return 'denied';
  }
}

async function ensureChannels() {
  if (!Capacitor.isNativePlatform() || channelsReady) return;
  for (const [kind, base] of Object.entries(CHANNELS)) {
    const choices = Object.entries(NOTIFICATION_SOUND_CHOICES[kind] || {});
    const channels = choices.map(([choice, sound]) => ({ id: `${base.id}_${choice}`, name: `${base.name} — ${choice}`, sound }));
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
  await LocalNotifications.createChannel({
    id: PUSH_CHANNEL.id,
    name: PUSH_CHANNEL.name,
    description: 'إشعارات عامة من إدارة التطبيق',
    importance: 5,
    visibility: 1,
    sound: 'default',
    vibration: true,
    lights: true,
    lightColor: '#6366f1',
  });
  channelsReady = true;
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
  'mechanical-tick': [1520, 0.052, 'square'],
  'mechanical-tock': [920, 0.078, 'triangle'],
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
  'sonar-tap': [[920, 1380], 0.18, 'sine'],
  'soft-pulse': [[520, 740, 520], 0.34, 'triangle'],
  triumph: [[523, 659, 784, 1047, 1318], 1.65, 'triangle'],
  'victory-bells': [[784, 988, 1175, 1568, 1175], 2.1, 'sine'],
  'grand-bell': [[392, 523, 659, 784, 1047], 2.35, 'sine'],
  'long-ascending': [[349, 440, 523, 659, 784, 988, 1175], 2.5, 'triangle'],
  'urgent-alert': [[880, 660, 880, 660, 1047], 1.75, 'square'],
  'deep-chime': [[294, 392, 587, 784], 2.0, 'sine'],
};

function playToneSequence(frequencies, duration, waveform = 'sine', volume = 1) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  const context = new AudioContextClass();
  activeAudioContext = context;
  if (context.state === 'suspended') context.resume().catch(error => console.debug('AudioContext resume failed:', error));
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
    gain.gain.exponentialRampToValueAtTime(0.12 * Math.max(0.001, Math.min(1, volume)), start + 0.012);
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

export function playStudySound(kind = 'focus', choice, volume = 1) {
  if (typeof window === 'undefined') return;
  const safeVolume = Math.max(0, Math.min(1, Number(volume) || 0));
  if (safeVolume <= 0) return;
  stopStudySound();
  const now = Date.now();
  if (kind === 'tap' && now - lastTapAt < 65) return;
  if (kind === 'tap') lastTapAt = now;
  let selected = choice;
  if (!selected) {
    try { selected = JSON.parse(localStorage.getItem('sdt_sound_choices') || '{}')[kind]; } catch {}
  }
  if (!selected || selected === 'classic') selected = DEFAULT_SOUND_CHOICES[kind] || 'soft-click';
  if (TONES[selected]) {
    const [frequencies, duration, waveform] = TONES[selected];
    try { if (playToneSequence(frequencies, duration, waveform, safeVolume)) return; } catch (error) { console.debug('Tone playback unavailable:', error); }
  }
  try {
    const audio = new Audio(`/sounds/${SOUND_FILES[kind] || SOUND_FILES.focus}.wav`);
    activeAudio = audio;
    audio.preload = 'auto';
    audio.volume = (kind === 'tap' ? 0.18 : 0.82) * safeVolume;
    const playback = audio.play();
    if (playback?.catch) playback.catch((error) => { if (activeAudio === audio) activeAudio = null; console.debug('Audio playback blocked:', error); });
  } catch (error) {
    console.warn('Audio playback unavailable:', error);
  }
}

export async function scheduleTimerNotification(seconds, mode = 'focus') {
  if (!Capacitor.isNativePlatform()) return;
  await ensureChannels();
  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') return;
  await LocalNotifications.cancel({ notifications: [{ id: TIMER_NOTIFICATION_ID }] });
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
}

export async function cancelTimerNotification() {
  if (Capacitor.isNativePlatform()) {
    await LocalNotifications.cancel({ notifications: [{ id: TIMER_NOTIFICATION_ID }] });
  }
}

export async function scheduleDailyReminder(time = '19:00') {
  if (!Capacitor.isNativePlatform()) return;
  await ensureChannels();
  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') return;
  const [hour, minute] = time.split(':').map(Number);
  await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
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
}

export async function cancelDailyReminder() {
  if (Capacitor.isNativePlatform()) {
    await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
  }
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
