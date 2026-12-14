// Dates only. No React, no storage, no DOM.

import { moodForDay } from "./moods";

export const fullDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export const shortDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

const monthTitle = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
});

// The calendar starts on Monday.
export const weekdays = ["M", "T", "W", "T", "F", "S", "S"];

export function toKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function todayKey() {
  return toKey(new Date());
}

// A month as a calendar key, e.g. "2026-12", and a safe way to step between
// months without overflowing a year.
export function monthKey(date = new Date()) {
  return toKey(date).slice(0, 7);
}

export function shiftMonth(date, delta) {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

// Recency in words. "Fri 12 Dec" makes you do the arithmetic yourself.
export function daysSince(key, referenceKey) {
  return Math.max(
    0,
    Math.round((fromKey(referenceKey) - fromKey(key)) / 86400000)
  );
}

export function relativeDay(key, referenceKey) {
  const days = daysSince(key, referenceKey);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return shortDate.format(fromKey(key));
}

export function countByDay(entries) {
  return entries.reduce((counts, entry) => {
    counts[entry.date] = (counts[entry.date] || 0) + 1;
    return counts;
  }, {});
}

// A rest day is a bridge, not a brick: the run steps over it without growing.
// Without one the old behaviour holds — a missing day ends the run.
export function computeStreak(dates, restDates = []) {
  const logged = new Set(dates);
  const rest = new Set(restDates);
  const cursor = new Date();

  if (!logged.has(toKey(cursor)) && !rest.has(toKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (true) {
    const key = toKey(cursor);
    if (logged.has(key)) streak += 1;
    else if (!rest.has(key)) break;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// The longest run in the whole log, not just the run that is still alive. Days
// are compared as calendar days, so a clock change cannot break a streak. Rest
// days may bridge a gap but never add a day to the total.
export function longestStreak(dates, restDates = []) {
  const rest = new Set(restDates);
  const days = [...new Set([...dates, ...restDates])].sort();
  if (days.length === 0) return 0;

  let longest = 0;
  let run = 0;
  let previous = null;

  for (const day of days) {
    if (previous) {
      const gap = Math.round(
        (fromKey(day) - fromKey(previous)) / 86400000
      );
      if (gap !== 1) run = 0;
    }
    if (!rest.has(day)) run += 1;
    if (run > longest) longest = run;
    previous = day;
  }
  return longest;
}

export function streakText(streak) {
  if (streak === 0) return "No streak yet. One entry starts it.";
  if (streak === 1) return "1 day in a row.";
  return `${streak} days in a row.`;
}

// Every day of the current month, padded to the first Monday, with the count
// of entries on it and whether it was taken as a rest day. Pure: pass the
// entries, get the grid.
export function monthShape(entries, now = new Date(), restDates = []) {
  const counts = countByDay(entries);
  const rest = new Set(restDates);
  const today = todayKey();
  const year = now.getFullYear();
  const month = now.getMonth();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let pad = 0; pad < offset; pad += 1) {
    cells.push({ key: `pad-${pad}`, blank: true });
  }

  for (let day = 1; day <= days; day += 1) {
    const key = toKey(new Date(year, month, day));
    cells.push({
      key,
      day,
      count: counts[key] ?? 0,
      mood: moodForDay(entries, key),
      isRest: rest.has(key),
      isToday: key === today,
      isFuture: key > today,
    });
  }

  return {
    label: monthTitle.format(first),
    cells,
    days,
    logged: cells.filter((cell) => cell.count > 0).length,
  };
}
