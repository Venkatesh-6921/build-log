// Import and export. Validation and file shape are pure; only downloadText
// touches the DOM.

import { cleanProject } from "./entries";
import { normalizeMood } from "./moods";

const INVALID = "That file isn't a Build log export.";
const DUPLICATE = "Nothing new in that file. Everything in it is already here.";

// Import merges. It never replaces what is already here, and it skips any id
// it already knows, so importing the same file twice adds nothing.
export function parseImport(raw, knownIds) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { message: INVALID };
  }
  if (!Array.isArray(parsed)) return { message: INVALID };

  const known = new Set(knownIds);
  const incoming = [];

  for (const item of parsed) {
    if (!item || typeof item.text !== "string" || !item.text.trim()) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date ?? "")) continue;

    const id =
      typeof item.id === "string" && item.id ? item.id : crypto.randomUUID();
    if (known.has(id)) continue;
    known.add(id);

    const entry = {
      id,
      date: item.date,
      project:
        typeof item.project === "string" ? cleanProject(item.project) : "",
      text: item.text,
      addedAt: Number(item.addedAt) || Date.now(),
    };
    const mood = normalizeMood(item.mood);
    if (mood) entry.mood = mood;
    if (item.best === true) entry.best = true;

    incoming.push(entry);
  }

  if (incoming.length === 0) return { message: DUPLICATE };

  return {
    incoming,
    message: `Added ${incoming.length} ${
      incoming.length === 1 ? "entry" : "entries"
    }.`,
  };
}

export function exportText(entries) {
  const ordered = [...entries].sort(
    (a, b) => a.date.localeCompare(b.date) || a.addedAt - b.addedAt
  );
  return JSON.stringify(ordered, null, 2);
}

export function downloadText(text, filename) {
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// A backup is only a backup if you know how old it is. We remember the day of
// the last export, nothing about the file itself.
const EXPORT_KEY = "build-log.last-export.v1";

export function readLastExport() {
  try {
    return localStorage.getItem(EXPORT_KEY) || "";
  } catch {
    return "";
  }
}

export function markExported(day) {
  try {
    localStorage.setItem(EXPORT_KEY, day);
  } catch {
    // Private mode can refuse storage; the export still downloaded.
  }
  return day;
}

// Older than a week is when a nudge stops being noise and starts being useful.
export const EXPORT_STALE_DAYS = 7;
