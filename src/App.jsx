import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Pencil, Trash2 } from "lucide-react";

const STORAGE_KEY = "build-log.entries.v1";

const fullDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const shortDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

function toKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function countByDay(entries) {
  return entries.reduce((counts, entry) => {
    counts[entry.date] = (counts[entry.date] || 0) + 1;
    return counts;
  }, {});
}

function computeStreak(dates) {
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

function streakText(streak) {
  if (streak === 0) return "No streak yet. One entry starts it.";
  if (streak === 1) return "1 day in a row.";
  return `${streak} days in a row.`;
}

export default function App() {
  const reduceMotion = useReducedMotion();
  const [entries, setEntries] = useState(loadEntries);
  const [text, setText] = useState("");
  const [date, setDate] = useState(() => toKey(new Date()));
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  const sorted = useMemo(
    () =>
      [...entries].sort(
        (a, b) => b.date.localeCompare(a.date) || b.addedAt - a.addedAt
      ),
    [entries]
  );

  const days = useMemo(() => {
    const today = new Date();
    const counts = countByDay(entries);
    return Array.from({ length: 30 }, (_, index) => {
      const day = new Date(today);
      day.setDate(day.getDate() - (29 - index));
      const key = toKey(day);
      return {
        key,
        date: day,
        count: counts[key] || 0,
        isToday: index === 29,
      };
    });
  }, [entries]);

  const streak = useMemo(
    () => computeStreak(entries.map((entry) => entry.date)),
    [entries]
  );
  const loggedDays = days.filter((day) => day.count > 0).length;

  function handleSubmit(event) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;

    setEntries((previous) => [
      {
        id: crypto.randomUUID(),
        date,
        text: value,
        addedAt: Date.now(),
      },
      ...previous,
    ]);
    setText("");
  }

  function removeEntry(id) {
    setEntries((previous) => previous.filter((entry) => entry.id !== id));
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setDraft(entry.text);
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft("");
  }

  function saveEdit(event) {
    event.preventDefault();
    const value = draft.replace(/\s+/g, " ").trim();
    if (!value || !editingId) return;

    setEntries((previous) =>
      previous.map((entry) =>
        entry.id === editingId
          ? { ...entry, text: value, editedAt: Date.now() }
          : entry
      )
    );
    cancelEdit();
  }

  function exportEntries() {
    const ordered = [...entries].sort(
      (a, b) => a.date.localeCompare(b.date) || a.addedAt - b.addedAt
    );
    const blob = new Blob([JSON.stringify(ordered, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `build-log-${toKey(new Date())}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page">
      <main className="shell">
        <header className="masthead">
          <p className="brand">Build log</p>
          <h1>{fullDate.format(new Date())}</h1>
          <p className="streak">{streakText(streak)}</p>
        </header>

        <section className="strip">
          <div
            className="strip__bars"
            role="img"
            aria-label={`${loggedDays} of the last 30 days have an entry`}
          >
            {days.map((day, index) => (
              <motion.span
                key={day.key}
                aria-hidden="true"
                className={[
                  "strip__bar",
                  day.count > 0 ? "is-filled" : "",
                  day.isToday ? "is-today" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                style={{ height: day.count > 0 ? "100%" : "32%" }}
                title={`${shortDate.format(day.date)}: ${
                  day.count > 0 ? `${day.count} logged` : "no entry"
                }`}
                initial={reduceMotion ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{
                  duration: 0.4,
                  delay: reduceMotion ? 0 : index * 0.012,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            ))}
          </div>
          <p className="strip__caption">
            <span>Last 30 days</span>
            <span>{loggedDays} of 30</span>
          </p>
        </section>

        <form className="composer" onSubmit={handleSubmit}>
          <label className="composer__line">
            <span className="sr-only">What did you make today?</span>
            <input
              className="composer__text"
              type="text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="What did you make today?"
              autoComplete="off"
            />
          </label>
          <div className="composer__actions">
            <label className="composer__day">
              <span className="sr-only">Day</span>
              <input
                type="date"
                value={date}
                max={toKey(new Date())}
                onChange={(event) => {
                  if (event.target.value) setDate(event.target.value);
                }}
              />
            </label>
            <button
              className="composer__save"
              type="submit"
              disabled={!text.trim()}
            >
              Save entry
            </button>
          </div>
        </form>

        <section className="log" aria-label="Entries">
          {sorted.length === 0 ? (
            <p className="empty">
              Nothing logged yet. One sentence is enough to start.
            </p>
          ) : (
            <ul className="entries">
              <AnimatePresence initial={false}>
                {sorted.map((entry) => (
                  <motion.li
                    key={entry.id}
                    className="entry"
                    layout={reduceMotion ? false : "position"}
                    initial={
                      reduceMotion ? false : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? {} : { opacity: 0, y: -4 }}
                    transition={{
                      duration: 0.28,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <span className="entry__marker" aria-hidden="true">
                      <span className="entry__dot" />
                    </span>
                    <div className="entry__body">
                      <div className="entry__head">
                        <time
                          className="entry__date"
                          dateTime={entry.date}
                        >
                          {shortDate.format(fromKey(entry.date))}
                        </time>
                        {editingId === entry.id ? null : (
                          <div className="entry__tools">
                            <button
                              className="entry__edit-button"
                              type="button"
                              onClick={() => startEdit(entry)}
                              aria-label={`Edit entry from ${shortDate.format(
                                fromKey(entry.date)
                              )}`}
                              title="Edit entry"
                            >
                              <Pencil size={15} strokeWidth={1.75} />
                            </button>
                            <button
                              className="entry__delete"
                              type="button"
                              onClick={() => removeEntry(entry.id)}
                              aria-label={`Delete entry from ${shortDate.format(
                                fromKey(entry.date)
                              )}`}
                              title="Delete entry"
                            >
                              <Trash2 size={16} strokeWidth={1.75} />
                            </button>
                          </div>
                        )}
                      </div>

                      {editingId === entry.id ? (
                        <form className="entry__edit" onSubmit={saveEdit}>
                          <label
                            className="sr-only"
                            htmlFor={`edit-${entry.id}`}
                          >
                            Edit entry
                          </label>
                          <textarea
                            id={`edit-${entry.id}`}
                            value={draft}
                            rows={2}
                            onChange={(event) => setDraft(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Escape") cancelEdit();
                              if (event.key === "Enter") saveEdit(event);
                            }}
                            autoFocus
                          />
                          <div className="entry__edit-actions">
                            <button
                              className="entry__edit-cancel"
                              type="button"
                              onClick={cancelEdit}
                            >
                              Cancel
                            </button>
                            <button
                              className="entry__edit-save"
                              type="submit"
                              disabled={!draft.trim()}
                            >
                              Save
                            </button>
                          </div>
                        </form>
                      ) : (
                        <p className="entry__text">{entry.text}</p>
                      )}
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </section>

        <footer className="foot">
          <p>Saved in this browser. Nothing leaves your machine.</p>
          <button
            className="foot__export"
            type="button"
            onClick={exportEntries}
            disabled={entries.length === 0}
          >
            Export JSON
          </button>
        </footer>
      </main>
    </div>
  );
}
