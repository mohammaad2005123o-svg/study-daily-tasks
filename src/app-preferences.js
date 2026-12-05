/** Versioned local preferences. User content and account data stay outside this module. */
export const APP_PREFERENCES_KEY = 'sdt_app_preferences_v1';
export const DEFAULT_APP_PREFERENCES = Object.freeze({ themeMode: "light", fontScale: 1, reducedMotion: false, soundEnabled: true, clockSoundEnabled: false, clockSoundVolume: 0.35, clockSoundMode: 'mechanical', focusDuration: 25, breakDuration: 5 });
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export function normalizeAppPreferences(value = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) value = {};
  const themeMode = ['light', 'dark', 'system'].includes(value.themeMode) ? value.themeMode : 'light';
  const parsedScale = Number(value.fontScale);
  const fontScale = Number.isFinite(parsedScale) ? Math.round(clamp(parsedScale, 0.9, 1.15) * 100) / 100 : 1;
  const clockSoundVolume = Number.isFinite(Number(value.clockSoundVolume)) ? Math.round(clamp(Number(value.clockSoundVolume), 0, 1) * 100) / 100 : 0.35;
  const clockSoundMode = ['mechanical', 'digital'].includes(value.clockSoundMode) ? value.clockSoundMode : 'mechanical';
  return { themeMode, fontScale, reducedMotion: value.reducedMotion === true, soundEnabled: value.soundEnabled !== false, clockSoundEnabled: value.clockSoundEnabled === true, clockSoundVolume, clockSoundMode, focusDuration: Math.round(clamp(Number(value.focusDuration) || 25, 1, 120)), breakDuration: Math.round(clamp(Number(value.breakDuration) || 5, 1, 60)) };
}
export function readAppPreferences(storage = globalThis.localStorage) {
  let saved = {};
  try { const raw = storage?.getItem(APP_PREFERENCES_KEY); if (raw) saved = JSON.parse(raw); } catch { saved = {}; }
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};
  if (!saved.themeMode) { try { saved.themeMode = storage?.getItem('sdt_theme') === 'dark' ? 'dark' : 'light'; } catch { saved.themeMode = 'light'; } }
  try { if (storage?.getItem('sdt_sound_enabled') === 'false') saved.soundEnabled = false; } catch {}
  return normalizeAppPreferences(saved);
}
export function writeAppPreferences(patch, storage = globalThis.localStorage) {
  const next = normalizeAppPreferences({ ...readAppPreferences(storage), ...patch });
  try { storage?.setItem(APP_PREFERENCES_KEY, JSON.stringify(next)); if (next.themeMode !== "system") storage?.setItem("sdt_theme", next.themeMode); storage?.setItem("sdt_sound_enabled", String(next.soundEnabled)); } catch {}
  return next;
}
export function resolveThemeMode(mode, systemDark = false) { return mode === 'system' ? !!systemDark : mode === 'dark'; }
