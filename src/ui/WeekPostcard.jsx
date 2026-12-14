import { useEffect } from "react";
import { X } from "lucide-react";

import { fromKey, shortDate } from "../lib/dates";

function PandaStamp() {
  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <circle
        cx="40"
        cy="40"
        r="36"
        fill="#F7F3EA"
        stroke="#3E6B5A"
        strokeWidth="2"
        strokeDasharray="5 5"
      />
      <circle cx="24" cy="24" r="10" fill="#1E2925" />
      <circle cx="56" cy="24" r="10" fill="#1E2925" />
      <ellipse cx="40" cy="44" rx="24" ry="21" fill="#F7F3EA" />
      <ellipse
        cx="31"
        cy="40"
        rx="7"
        ry="9"
        fill="#22302B"
        transform="rotate(14 31 40)"
      />
      <ellipse
        cx="49"
        cy="40"
        rx="7"
        ry="9"
        fill="#22302B"
        transform="rotate(-14 49 40)"
      />
      <circle cx="31.5" cy="41" r="2.2" fill="#FFFFFF" />
      <circle cx="48.5" cy="41" r="2.2" fill="#FFFFFF" />
      <path d="M37 49q3-2 6 0-3 4-6 0Z" fill="#1E2925" />
      <path
        d="M40 53q-3 4-6 1M40 53q3 4 6 1"
        stroke="#1E2925"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function projectLine(card) {
  if (card.projects.length === 0) return "No projects tagged";
  if (card.projects.length === 1) return `In ${card.projects[0]}`;
  if (card.projects.length === 2) {
    return `In ${card.projects[0]} and ${card.projects[1]}`;
  }
  return `Across ${card.projects.length} projects`;
}

// A week-in-review postcard. The same numbers also render to a PNG in
// lib/postcardPng.js, so the dialog and the file stay recognisably one thing.
export function WeekPostcard({
  card,
  dialogRef,
  saving,
  saved,
  onSave,
  onClose,
  onClosed,
}) {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (card && dialog && !dialog.open) dialog.showModal();
  }, [card, dialogRef]);

  return (
    <dialog
      className="postcard-dialog"
      ref={dialogRef}
      aria-label="Week postcard"
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      onClose={onClosed}
      onCancel={onClose}
    >
      {card ? (
        <div className="postcard-shell">
          <div className="postcard">
            <header className="postcard__head">
              <p className="postcard__brand">
                <span className="brand__mark" aria-hidden="true" />
                Build log
              </p>
              <p className="postcard__range">Week of {card.label}</p>
            </header>

            <span className="postcard__stamp">
              <PandaStamp />
            </span>

            <div className="postcard__hero">
              <strong className="postcard__days">{card.daysWritten}</strong>
              <div className="postcard__unit">
                <p className="postcard__written">
                  {card.daysWritten === 1 ? "day written" : "days written"}
                </p>
                <p className="postcard__projects">
                  {card.entries} {card.entries === 1 ? "entry" : "entries"}.{" "}
                  {projectLine(card)}.
                </p>
              </div>
            </div>

            <ol className="postcard__week">
              {card.days.map((day) => (
                <li
                  key={day.key}
                  className="postcard__day"
                  data-filled={day.count > 0 ? "true" : "false"}
                  data-today={day.isToday ? "true" : "false"}
                  data-rest={day.isRest ? "true" : "false"}
                  title={`${shortDate.format(fromKey(day.key))}: ${
                    day.count === 1 ? "1 entry" : `${day.count} entries`
                  }${day.isRest ? ", rest day" : ""}`}
                >
                  <span className="postcard__number">{day.day}</span>
                  <span className="postcard__name">{day.name}</span>
                </li>
              ))}
            </ol>

            <figure className="postcard__quote">
              <figcaption className="postcard__quote-label">
                {card.best ? "Best line of the week" : "One line from the week"}
              </figcaption>
              <blockquote>{card.line || "Nothing written this week yet."}</blockquote>
              {card.lineDate ? (
                <figcaption className="postcard__from">
                  {shortDate.format(fromKey(card.lineDate))}
                </figcaption>
              ) : null}
            </figure>

            <footer className="postcard__foot">
              <p>Saved in the browser. Nothing leaves the machine.</p>
              <p>venkatesh-6921.github.io/build-log</p>
            </footer>
          </div>

          <div className="postcard__actions">
            <button
              className="postcard__close"
              type="button"
              onClick={onClose}
            >
              <X size={15} strokeWidth={2} aria-hidden="true" />
              Close
            </button>
            <button
              className="postcard__save"
              type="button"
              onClick={onSave}
              disabled={saving}
            >
              {saving ? "Saving…" : saved ? "Saved" : "Save PNG"}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
