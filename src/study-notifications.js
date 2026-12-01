import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const CHANNELS = {
  focus: { id: 'study_focus', name: 'انتهاء جلسة التركيز', sound: 'focus_complete' },
  task: { id: 'study_tasks', name: 'إنجاز المهام', sound: 'task_complete' },
  reminder: { id: 'study_reminders', name: 'التذكيرات الدراسية', sound: 'reminder' },
};
const TIMER_NOTIFICATION_ID = 9410;
const DAILY_REMINDER_ID = 9411;
let channelsReady = false;

export async function requestStudyNotificationPermission() {
  if (!Capacitor.isNativePlatform()) {
    if (!('Notification' in window)) return 'denied';
    const result = await Notification.requestPermission();
    return result;
  }
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions();
  if (permission.display === 'granted') await ensureChannels();
  return permission.display;
}

async function ensureChannels() {
  if (!Capacitor.isNativePlatform() || channelsReady) return;
  for (const channel of Object.values(CHANNELS)) {
    await LocalNotifications.createChannel({
      id: channel.id, name: channel.name, description: 'إشعارات تطبيق Study ByOrabi',
      importance: 5, visibility: 1, sound: channel.sound, vibration: true,
    });
  }
  channelsReady = true;
}

export function playStudySound(kind = 'focus') {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const patterns = {
      focus: [[660, 0], [880, 0.18], [1046, 0.36]],
      task: [[784, 0], [988, 0.14], [1175, 0.28], [1568, 0.46]],
      reminder: [[523, 0], [659, 0.2], [784, 0.4]],
    };
    (patterns[kind] || patterns.focus).forEach(([frequency, delay], index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = index % 2 ? 'sine' : 'triangle';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, context.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + delay + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + delay + 0.2);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(context.currentTime + delay);
      oscillator.stop(context.currentTime + delay + 0.22);
    });
    window.setTimeout(() => context.close().catch(() => {}), 1200);
  } catch (error) { console.warn('Audio playback unavailable:', error); }
}

export async function scheduleTimerNotification(seconds, mode = 'focus') {
  if (!Capacitor.isNativePlatform()) return;
  await ensureChannels();
  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') return;
  await LocalNotifications.cancel({ notifications: [{ id: TIMER_NOTIFICATION_ID }] });
  const channel = mode === 'focus' ? CHANNELS.focus : CHANNELS.reminder;
  await LocalNotifications.schedule({ notifications: [{
    id: TIMER_NOTIFICATION_ID,
    title: mode === 'focus' ? 'اكتملت جلسة التركيز' : 'انتهت الاستراحة',
    body: mode === 'focus' ? 'أحسنت! خذ استراحة قصيرة.' : 'حان وقت جولة تركيز جديدة.',
    schedule: { at: new Date(Date.now() + Math.max(1, seconds) * 1000), allowWhileIdle: true },
    channelId: channel.id,
    sound: channel.sound + '.wav',
    smallIcon: 'ic_stat_icon_config_sample',
    extra: { type: 'pomodoro', mode },
  }] });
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
  await LocalNotifications.schedule({ notifications: [{
    id: DAILY_REMINDER_ID,
    title: 'موعد الدراسة',
    body: 'حان وقت مراجعة مهامك الدراسية وتحقيق تقدم جديد.',
    schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
    channelId: CHANNELS.reminder.id,
    sound: 'reminder.wav',
    extra: { type: 'daily-study-reminder' },
  }] });
}

export async function cancelDailyReminder() {
  if (Capacitor.isNativePlatform()) {
    await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
  }
}

export async function showStudyNotification(title, body, kind = 'focus') {
  if (!Capacitor.isNativePlatform()) {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body });
    return;
  }
  await ensureChannels();
  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') return;
  const channel = CHANNELS[kind] || CHANNELS.focus;
  await LocalNotifications.schedule({ notifications: [{
    id: Math.floor(Date.now() % 2000000000),
    title, body, schedule: { at: new Date(Date.now() + 500) },
    channelId: channel.id, sound: channel.sound + '.wav',
  }] });
}
