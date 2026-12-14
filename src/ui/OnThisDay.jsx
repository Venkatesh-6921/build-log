import { Shuffle } from "lucide-react";

import { fromKey } from "../lib/dates";

const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "short" });

// A quiet line above the thread: the panda holds a small photo, and the memory
// is what was written on this day in an earlier month.
export function OnThisDay({ entry, label, canShuffle, onShuffle }) {
  if (!entry) return null;

  const date = fromKey(entry.date);

  return (
    <aside className="memory" aria-label="On this day">
      <div className="memory__photo" aria-hidden="true">
        <span className="memory__peek">
          <svg viewBox="0 0 40 34" fill="none">
            <circle cx="9" cy="8" r="4.6" fill="#1E2925" />
            <circle cx="31" cy="8" r="4.6" fill="#1E2925" />
            <ellipse cx="20" cy="15" rx="11.5" ry="10.5" fill="#F7F3EA" />
            <ellipse
              cx="15.5"
              cy="14"
              rx="3.4"
              ry="4.4"
              fill="#22302B"
              transform="rotate(14 15.5 14)"
            />
            <ellipse
              cx="24.5"
              cy="14"
              rx="3.4"
              ry="4.4"
              fill="#22302B"
              transform="rotate(-14 24.5 14)"
            />
            <circle cx="15.8" cy="14.6" r="1.1" fill="#FFFFFF" />
            <circle cx="24.2" cy="14.6" r="1.1" fill="#FFFFFF" />
            <path d="M18 19q2-1.6 4 0-2 3-4 0Z" fill="#1E2925" />
            <ellipse cx="11" cy="30" rx="4.6" ry="3.4" fill="#F7F3EA" />
            <ellipse cx="29" cy="30" rx="4.6" ry="3.4" fill="#F7F3EA" />
          </svg>
        </span>
        <span className="memory__day">{date.getDate()}</span>
        <span className="memory__month">{monthLabel.format(date)}</span>
      </div>

      <div className="memory__body">
        <p className="memory__label">{label}</p>
        <p className="memory__text">{entry.text}</p>
      </div>

      {canShuffle ? (
        <button
          className="memory__shuffle"
          type="button"
          onClick={onShuffle}
          aria-label="Show another memory"
          title="Another memory"
        >
          <Shuffle size={14} strokeWidth={2} />
        </button>
      ) : null}
    </aside>
  );
}
