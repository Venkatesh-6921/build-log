// The log itself: storage, shapes, and the small pure operations on entries.
// No React and no JSX here.

import { relativeDay } from "./dates";
import { normalizeMood } from "./moods";

export const STORAGE_KEY = "build-log.entries.v1";

export function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistEntries(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    // A full or locked browser still keeps this session running, and the
    // footer warns that the log is not being written to disk.
    return false;
  }
}

export function cleanText(value) {
  return value
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function cleanProject(value) {
  return value.replace(/\s+/g, " ").trim();
}

export function sortEntries(entries) {
  return [...entries].sort(
    (a, b) => b.date.localeCompare(a.date) || b.addedAt - a.addedAt
  );
}

// One entry per spelling. The first way a project was typed wins, so
// "Jobs-in" does not become a second project next to "jobs-in".
export function projectNames(entries) {
  const seen = new Map();
  entries.forEach((entry) => {
    if (!entry.project) return;
    const key = entry.project.toLowerCase();
    if (!seen.has(key)) seen.set(key, entry.project);
  });
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

export function entriesForProject(sorted, filter) {
  if (filter === "all") return sorted;
  return sorted.filter(
    (entry) => (entry.project ?? "").toLowerCase() === filter.toLowerCase()
  );
}

// Free text over what you wrote and what you called the project. Blank means
// no narrowing, so the same function works for an empty search box.
export function searchEntries(entries, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return entries;
  return entries.filter(
    (entry) =>
      entry.text.toLowerCase().includes(needle) ||
      (entry.project ?? "").toLowerCase().includes(needle)
  );
}

// Every project's size and recency in one place: the answer to "what am I
// working on" without reading the whole thread.
export function buildLedger(entries, today) {
  const byProject = new Map();
  let newest = "";

  entries.forEach((entry) => {
    if (entry.date > newest) newest = entry.date;
    if (!entry.project) return;

    const key = entry.project.toLowerCase();
    const row = byProject.get(key) ?? {
      key,
      name: entry.project,
      count: 0,
      last: entry.date,
    };
    row.count += 1;
    if (entry.date > row.last) row.last = entry.date;
    byProject.set(key, row);
  });

  const rows = [...byProject.values()].sort(
    (a, b) =>
      b.last.localeCompare(a.last) ||
      b.count - a.count ||
      a.name.localeCompare(b.name)
  );

  return {
    today,
    newest,
    entries: entries.length,
    rows: rows.map((row) => ({ ...row, when: relativeDay(row.last, today) })),
  };
}

export function createEntry({ date, project, text, mood }) {
  const entry = {
    id: crypto.randomUUID(),
    date,
    project: cleanProject(project),
    text,
    addedAt: Date.now(),
  };
  if (normalizeMood(mood)) entry.mood = mood;
  return entry;
}

// Patches may touch only one thing: the star toggles without rewriting the
// text, and an edit keeps the existing mood unless a new one is passed.
export function applyEdit(entries, id, patch) {
  return entries.map((entry) => {
    if (entry.id !== id) return entry;
    const next = { ...entry, editedAt: Date.now() };
    if (patch.text !== undefined) next.text = patch.text;
    if (patch.project !== undefined) next.project = cleanProject(patch.project);
    if (patch.mood !== undefined) {
      const mood = normalizeMood(patch.mood);
      if (mood) next.mood = mood;
      else delete next.mood;
    }
    if (patch.best !== undefined) {
      if (patch.best) next.best = true;
      else delete next.best;
    }
    return next;
  });
}

export function dropEntry(entries, id) {
  return entries.filter((entry) => entry.id !== id);
}
