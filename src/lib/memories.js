// A small memory from the same day in an earlier month. Pure: pass the
// entries and today, get the candidates newest-first.

import { fromKey } from "./dates";

export function memoryCandidates(entries, todayKey) {
  const day = Number(todayKey.slice(8, 10));

  return entries
    .filter(
      (entry) =>
        entry.date < todayKey && Number(entry.date.slice(8, 10)) === day
    )
    .sort(
      (a, b) => b.date.localeCompare(a.date) || b.addedAt - a.addedAt
    );
}

export function monthsAgoLabel(dayKey, todayKey) {
  const past = fromKey(dayKey);
  const now = fromKey(todayKey);
  const months =
    (now.getFullYear() - past.getFullYear()) * 12 +
    (now.getMonth() - past.getMonth());

  if (months <= 0) return "Earlier this month";
  if (months === 1) return "A month ago today";
  if (months === 12) return "A year ago today";
  if (months % 12 === 0) return `${months / 12} years ago today`;
  return `${months} months ago today`;
}
