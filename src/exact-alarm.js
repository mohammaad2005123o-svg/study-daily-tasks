const EXACT_ALARM_PERMISSION_STATES = new Set([
  'prompt',
  'prompt-with-rationale',
  'granted',
  'denied',
]);

export function normalizeExactAlarmPermission(result) {
  const state = result?.exact_alarm;
  return EXACT_ALARM_PERMISSION_STATES.has(state) ? state : 'unknown';
}
