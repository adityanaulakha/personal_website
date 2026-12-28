const DAY_MS = 86_400_000;
const dateValue = (date) => Date.parse(`${date}T00:00:00Z`);

export function normalizeContributions(records) {
  if (!Array.isArray(records) || records.length < 360 || records.length > 367) return null;
  if (records.some((day) => !/^\d{4}-\d{2}-\d{2}$/.test(day?.date) || !Number.isInteger(day.count) || day.count < 0 || !Number.isInteger(day.level) || day.level < 0 || day.level > 4)) return null;
  const days = [...records].sort((a, b) => a.date.localeCompare(b.date));
  if (days.some((day, i) => !Number.isFinite(dateValue(day.date)) || (i && dateValue(day.date) - dateValue(days[i - 1].date) !== DAY_MS))) return null;
  return days;
}

export function summarizeContributions(days) {
  let total = 0, longest = 0, run = 0, best = 0;
  for (const day of days) {
    total += day.count;
    best = Math.max(best, day.count);
    run = day.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // A zero today does not break yesterday's streak until the day ends.
  let end = days.length - 1;
  const today = new Date().toISOString().slice(0, 10);
  if (days[end]?.date === today && days[end].count === 0) end--;
  let current = 0;
  for (let i = end; i >= 0 && days[i].count > 0; i--) current++;
  return { total, current, longest, best };
}

export function calendarWeeks(days) {
  const first = new Date(dateValue(days[0].date)).getUTCDay();
  const cells = Array(first).fill(null).concat(days);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7);
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  return weeks;
}
