// Dates only. No React, no storage, no DOM.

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

export function computeStreak(dates) {
  const logged = new Set(dates);
  const cursor = new Date();

  if (!logged.has(toKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (logged.has(toKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// The longest run in the whole log, not just the run that is still alive. Days
// are compared as calendar days, so a clock change cannot break a streak.
export function longestStreak(dates) {
  const days = [...new Set(dates)].sort();
  if (days.length === 0) return 0;

  let longest = 1;
  let run = 1;
  for (let index = 1; index < days.length; index += 1) {
    const gap = Math.round(
      (fromKey(days[index]) - fromKey(days[index - 1])) / 86400000
    );
    run = gap === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }
  return longest;
}

export function streakText(streak) {
  if (streak === 0) return "No streak yet. One entry starts it.";
  if (streak === 1) return "1 day in a row.";
  return `${streak} days in a row.`;
}

// Every day of the current month, padded to the first Monday, with the count
// of entries on it. Pure: pass the entries, get the grid.
export function monthShape(entries, now = new Date()) {
  const counts = countByDay(entries);
  const today = toKey(now);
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
