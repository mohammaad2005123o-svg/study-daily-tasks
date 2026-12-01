import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const CHANNELS = {
  focus: { id: 'study_focus_v2', name: 'رنين انتهاء جلسة التركيز', sound: 'focus_complete' },
  task: { id: 'study_tasks_v2', name: 'إنجاز المهام', sound: 'task_complete' },
  reminder: { id: 'study_reminders_v2', name: 'التذكيرات الدراسية', sound: 'reminder' },
};
const TIMER_NOTIFICATION_ID = 9410;
const DAILY_REMINDER_ID = 9411;
let channelsReady = false;
let lastTapAt = 0;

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
  for (const channel of Object.values(CHANNELS)) {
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
  channelsReady = true;
}

const SOUND_FILES = {
  tap: 'ui_tap',
  focus: 'focus_complete',
  task: 'task_complete',
  reminder: 'reminder',
};

export function playStudySound(kind = 'focus') {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (kind === 'tap' && now - lastTapAt < 65) return;
  if (kind === 'tap') lastTapAt = now;
  try {
    const audio = new Audio(`/sounds/${SOUND_FILES[kind] || SOUND_FILES.focus}.wav`);
    audio.preload = 'auto';
    audio.volume = kind === 'tap' ? 0.18 : 0.82;
    const playback = audio.play();
    if (playback?.catch) playback.catch((error) => console.debug('Audio playback blocked:', error));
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
  const channel = mode === 'focus' ? CHANNELS.focus : CHANNELS.reminder;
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
      channelId: CHANNELS.reminder.id,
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
  const channel = CHANNELS[kind] || CHANNELS.focus;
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
