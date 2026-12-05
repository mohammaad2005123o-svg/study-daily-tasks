import { Capacitor, registerPlugin } from '@capacitor/core';

const NativeTimer = registerPlugin('TimerLockScreen');

export async function startLockScreenTimer(durationSeconds, mode = 'focus', soundEnabled = true) {
  if (!Capacitor.isNativePlatform()) return false;
  await NativeTimer.startTimer({
    durationSeconds: Math.max(1, Math.floor(Number(durationSeconds) || 1)),
    mode,
    soundEnabled: Boolean(soundEnabled),
  });
  return true;
}

export async function stopLockScreenTimer() {
  if (!Capacitor.isNativePlatform()) return false;
  await NativeTimer.stopTimer();
  return true;
}
