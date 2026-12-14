// Rest days are a promise to yourself: one day off a month, saved next to the
// entries so the streak can step over it. No React and no DOM here.

export const REST_KEY = "build-log.rest.v1";

export function loadRestDays() {
  try {
    const raw = localStorage.getItem(REST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((day) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day))
      : [];
  } catch {
    return [];
  }
}

export function persistRestDays(days) {
  try {
    localStorage.setItem(REST_KEY, JSON.stringify(days));
  } catch {
    // Private mode can refuse storage; the rest of the day still works.
  }
}

export function usedRestThisMonth(restDays, dayKey) {
  const month = dayKey.slice(0, 7);
  return restDays.some((day) => day.slice(0, 7) === month);
}

export function isRestDay(restDays, dayKey) {
  return restDays.includes(dayKey);
}
