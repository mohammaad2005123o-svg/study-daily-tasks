/**
 * Centralized, backward-compatible local preference and local-data access.
 *
 * Existing sdt_* keys and serialized formats are preserved. This module does
 * not rename, migrate, clear, encrypt, or silently overwrite existing data.
 * Preferences and user data are separate logical groups over the same storage.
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

export const PREFERENCE_DEFAULTS = Object.freeze({
  tasks: [],
  subjects: [],
  studyLogs: [],
  soundProfile: 'crystal',
  soundEnabled: true,
  reminderEnabled: false,
  reminderTime: '19:00',
  theme: 'light',
  soundChoices: { tap: 'soft-click' },
  firstRunDone: false,
});

const ALLOWED_KEYS = new Set(Object.values(PREFERENCE_KEYS));
const JSON_KEYS = new Set([
  PREFERENCE_KEYS.tasks,
  PREFERENCE_KEYS.subjects,
  PREFERENCE_KEYS.studyLogs,
  PREFERENCE_KEYS.soundChoices,
]);
const BOOLEAN_KEYS = new Set([
  PREFERENCE_KEYS.soundEnabled,
  PREFERENCE_KEYS.reminderEnabled,
  PREFERENCE_KEYS.firstRunDone,
]);
const listeners = new Map();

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

function cloneFallback(fallback) {
  if (Array.isArray(fallback)) return [...fallback];
  if (fallback && typeof fallback === 'object') return { ...fallback };
  return fallback;
}

function isValidJsonValue(key, value) {
  if (value === null || value === undefined) return false;
  if (key === PREFERENCE_KEYS.tasks || key === PREFERENCE_KEYS.subjects || key === PREFERENCE_KEYS.studyLogs) {
    return Array.isArray(value);
  }
  if (key === PREFERENCE_KEYS.soundChoices) {
    return typeof value === 'object' && !Array.isArray(value);
  }
  return false;
}

function isValidScalar(key, value) {
  if (value === null || value === undefined) return false;
  const normalized = String(value);
  if (BOOLEAN_KEYS.has(key)) return normalized === 'true' || normalized === 'false';
  if (key === PREFERENCE_KEYS.theme) return normalized === 'light' || normalized === 'dark';
  if (key === PREFERENCE_KEYS.reminderTime) return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(normalized);
  if (key === PREFERENCE_KEYS.soundProfile) return normalized.trim().length > 0;
  return !JSON_KEYS.has(key);
}

function notify(key, value) {
  const subscribers = listeners.get(key);
  if (subscribers) {
    for (const callback of [...subscribers]) {
      try { callback(value, key); }
      catch (error) { console.warn('Preference subscriber failed:', key, error); }
    }
  }
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sdt:preference-change', { detail: { key, value } }));
    }
  } catch { /* Event delivery is optional; storage remains authoritative. */ }
}

function writeRaw(key, rawValue) {
  if (!isAllowedKey(key) || rawValue === null || rawValue === undefined) return false;
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(key, String(rawValue));
    notify(key, String(rawValue));
    return true;
  } catch (error) {
    console.warn('Preference write unavailable:', key, error);
    return false;
  }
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

/** Write a validated scalar value using the existing legacy string format. */
export function setPreference(key, value) {
  if (!isValidScalar(key, value)) return false;
  return writeRaw(key, value);
}

/** Read JSON-backed settings or user data while preserving safe fallbacks. */
export function getJsonPreference(key, fallback) {
  if (!JSON_KEYS.has(key)) return cloneFallback(fallback);
  const raw = getPreference(key, null);
  if (raw === null) return cloneFallback(fallback);
  try {
    const parsed = JSON.parse(raw);
    return isValidJsonValue(key, parsed) ? parsed : cloneFallback(fallback);
  } catch (error) {
    console.warn('Stored JSON is invalid; using fallback:', key, error);
    return cloneFallback(fallback);
  }
}

/** Persist JSON-backed values without changing their existing storage keys. */
export function setJsonPreference(key, value) {
  if (!JSON_KEYS.has(key) || !isValidJsonValue(key, value)) return false;
  try {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) return false;
    return writeRaw(key, serialized);
  } catch (error) {
    console.warn('Could not serialize stored value:', key, error);
    return false;
  }
}

export function getBooleanPreference(key, fallback = false) {
  if (!BOOLEAN_KEYS.has(key)) return fallback;
  const raw = getPreference(key, null);
  if (raw === null) return fallback;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return fallback;
}

export function setBooleanPreference(key, value) {
  if (!BOOLEAN_KEYS.has(key) || typeof value !== 'boolean') return false;
  return writeRaw(key, value ? 'true' : 'false');
}

/**
 * Subscribe to same-tab updates and cross-tab storage events.
 * Returns an unsubscribe function. No polling or background timer is used.
 */
export function subscribePreference(key, callback) {
  if (!isAllowedKey(key) || typeof callback !== 'function') return () => {};
  if (!listeners.has(key)) listeners.set(key, new Set());
  const subscribers = listeners.get(key);
  subscribers.add(callback);

  const handleStorage = event => {
    if (event && event.key === key) {
      try { callback(event.newValue, key); }
      catch (error) { console.warn('Preference storage subscriber failed:', key, error); }
    }
  };
  try {
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('storage', handleStorage);
    }
  } catch { /* Subscription still works for same-tab writes. */ }

  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0) listeners.delete(key);
    try {
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('storage', handleStorage);
      }
    } catch { /* No-op during teardown. */ }
  };
}
