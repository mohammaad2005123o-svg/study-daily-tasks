/** Parse a strict 24-hour HH:mm value for native daily reminder scheduling. */
export function parseDailyReminderTime(value) {
  if (typeof value !== 'string') return null;
  const match = /^(?:([01]\d|2[0-3])):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}
