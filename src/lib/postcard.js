// The last seven days, as numbers a postcard can print. Pure: no canvas here.

import { fromKey, toKey } from "./dates";

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const monthName = new Intl.DateTimeFormat("en-GB", { month: "long" });

export function weekRange(todayKey) {
  const end = fromKey(todayKey);
  const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6);
  return { start: toKey(start), end: toKey(end) };
}

export function rangeLabel(startKey, endKey) {
  const start = fromKey(startKey);
  const end = fromKey(endKey);
  const startMonth = monthName.format(start);
  const endMonth = monthName.format(end);

  if (startMonth === endMonth) {
    return `${start.getDate()}–${end.getDate()} ${endMonth}`;
  }
  return `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth}`;
}

export function buildWeekCard(entries, todayKey, restDays = []) {
  const { start, end } = weekRange(todayKey);
  const startDate = fromKey(start);
  const rest = new Set(restDays);
  const inWeek = entries.filter(
    (entry) => entry.date >= start && entry.date <= end
  );

  const counts = inWeek.reduce((map, entry) => {
    map[entry.date] = (map[entry.date] ?? 0) + 1;
    return map;
  }, {});

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + index
    );
    const key = toKey(date);
    return {
      key,
      day: date.getDate(),
      name: weekday.format(date),
      count: counts[key] ?? 0,
      isToday: key === todayKey,
      isRest: rest.has(key),
    };
  });

  const projectNames = [];
  const seen = new Set();
  inWeek.forEach((entry) => {
    if (!entry.project) return;
    const key = entry.project.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    projectNames.push(entry.project);
  });

  const bestEntry = [...inWeek]
    .filter((entry) => entry.best)
    .sort((a, b) => b.addedAt - a.addedAt)[0];
  const lineEntry =
    bestEntry ??
    [...inWeek].sort(
      (a, b) => b.text.length - a.text.length || b.addedAt - a.addedAt
    )[0];

  return {
    start,
    end,
    label: rangeLabel(start, end),
    days,
    entries: inWeek.length,
    daysWritten: days.filter((day) => day.count > 0).length,
    projects: projectNames,
    line: lineEntry?.text ?? "",
    lineDate: lineEntry?.date ?? "",
    best: Boolean(bestEntry),
  };
}
