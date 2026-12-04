/**
 * Centralized, backward-compatible local preference and local-data access.
 *
 * IMPORTANT:
 * - Existing storage keys and their serialized formats are intentionally kept.
 * - This module does not rename, migrate, clear, or encrypt existing user data.
 * - Preferences and user data remain separate logical groups even though both
 *   currently use the same browser storage engine.
 */

export const PREFERENCE_KEYS = Object.freeze({
  tasks: 'sdt_tasks',
  subjects: 'sdt_subjects',
  studyLogs: 'sdt_logs',
  soundProfile: 'sdt_sound_profile',
  soundEnabled: 'sdt_sound_enabled',
  reminderEnabled: 'sdt_reminder_enabled',
  reminderTime: 'sdt_reminder_time',
  theme: 'sdt_theme',
  soundChoices: 'sdt_sound_choices',
  firstRunDone: 'sdt_first_run_done',
});

const ALLOWED_KEYS = new Set(Object.values(PREFERENCE_KEYS));

function getStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function isAllowedKey(key) {
  return ALLOWED_KEYS.has(key);
}

/** Read a legacy-compatible scalar value without changing its representation. */
export function getPreference(key, fallback = null) {
  if (!isAllowedKey(key)) return fallback;
  try {
    const storage = getStorage();
    if (!storage) return fallback;
    const value = storage.getItem(key);
    return value === null ? fallback : value;
  } catch (error) {
    console.warn('Preference read unavailable:', key, error);
    return fallback;
  }
}

/** Write a scalar value using the exact legacy string representation. */
export function setPreference(key, value) {
  if (!isAllowedKey(key)) return false;
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, String(value));
    return true;
  } catch (error) {
    console.warn('Preference write unavailable:', key, error);
    return false;
  }
}

/** Read JSON-backed settings or user data while preserving safe fallbacks. */
export function getJsonPreference(key, fallback) {
  const raw = getPreference(key, null);
  if (raw === null) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed === null ? fallback : parsed;
  } catch (error) {
    console.warn('Stored JSON is invalid; using fallback:', key, error);
    return fallback;
  }
}

/** Persist JSON-backed settings or user data without changing their storage key. */
export function setJsonPreference(key, value) {
  try {
    return setPreference(key, JSON.stringify(value));
  } catch (error) {
    console.warn('Could not serialize stored value:', key, error);
    return false;
  }
}

export function getBooleanPreference(key, fallback = false) {
  const raw = getPreference(key, null);
  if (raw === null) return fallback;
  return raw === 'true';
}

export function setBooleanPreference(key, value) {
  return setPreference(key, value ? 'true' : 'false');
}
