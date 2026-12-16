// The composer's unfinished text, kept so a reload or a closed tab doesn't eat
// it. Storage only; validation and shaping stay pure.
import { normalizeMood } from "./moods";

export const DRAFT_KEY = "build-log.draft.v1";

export function loadDraft(today) {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.text !== "string" || !parsed.text.trim()) {
      return null;
    }
    const date =
      typeof parsed.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) &&
      parsed.date <= today
        ? parsed.date
        : today;
    return {
      text: parsed.text,
      project: typeof parsed.project === "string" ? parsed.project : "",
      mood: normalizeMood(parsed.mood) || "",
      date,
    };
  } catch {
    return null;
  }
}

export function saveDraft(draft) {
  try {
    if (!draft.text.trim()) {
      localStorage.removeItem(DRAFT_KEY);
      return;
    }
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // A full or locked browser still lets the composer work for this session.
  }
}
