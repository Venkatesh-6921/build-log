// Moods are optional. An entry without one is still a complete entry.

export const MOODS = [
  {
    id: "focused",
    label: "Focused",
    hint: "Head down, one thing at a time",
    color: "#3e6b5a",
  },
  {
    id: "stuck",
    label: "Stuck",
    hint: "The wall won this round",
    color: "#a97f2f",
  },
  {
    id: "proud",
    label: "Proud",
    hint: "Something finally worked",
    color: "#c98a3f",
  },
  {
    id: "tired",
    label: "Tired",
    hint: "Running on the last spoon",
    color: "#6c7f8e",
  },
];

const byId = new Map(MOODS.map((mood) => [mood.id, mood]));

export function normalizeMood(value) {
  return byId.has(value) ? value : "";
}

export function moodById(value) {
  return byId.get(value) ?? null;
}

// The newest mood wins the day. Entries without a mood never take it over.
export function moodForDay(entries, day) {
  let latest = null;
  entries.forEach((entry) => {
    if (entry.date !== day || !entry.mood) return;
    if (!latest || entry.addedAt >= latest.addedAt) latest = entry;
  });
  return latest?.mood ?? "";
}
