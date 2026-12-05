import { Capacitor, registerPlugin } from '@capacitor/core';

const NativeTimer = registerPlugin('TimerLockScreen');

const TIMER_STATE_KEY = 'sdt_native_timer_state';

export function readLockScreenTimerState() {
  try {
    const saved = JSON.parse(localStorage.getItem(TIMER_STATE_KEY) || 'null');
    if (!saved || !Number.isFinite(saved.deadline)) return null;
    const remainingSeconds = Math.max(0, Math.ceil((saved.deadline - Date.now()) / 1000));
    if (remainingSeconds <= 0) {
      localStorage.removeItem(TIMER_STATE_KEY);
      return null;
    }
    return { mode: saved.mode === 'break' ? 'break' : 'focus', remainingSeconds, running: true };
  } catch {
    return null;
  }
}

export async function startLockScreenTimer(durationSeconds, mode = 'focus', soundEnabled = true) {
  const safeDuration = Math.max(1, Math.floor(Number(durationSeconds) || 1));
  try {
    localStorage.setItem(TIMER_STATE_KEY, JSON.stringify({ deadline: Date.now() + safeDuration * 1000, mode }));
  } catch {}
  if (!Capacitor.isNativePlatform()) return false;
  await NativeTimer.startTimer({ durationSeconds: safeDuration, mode, soundEnabled: Boolean(soundEnabled) });
  return true;
}

export async function stopLockScreenTimer() {
  try { localStorage.removeItem(TIMER_STATE_KEY); } catch {}
  if (!Capacitor.isNativePlatform()) return false;
  await NativeTimer.stopTimer();
  return true;
}
