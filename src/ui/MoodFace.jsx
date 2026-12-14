import { MOODS } from "../lib/moods";

// Hand-drawn faces in one 24x24 frame. The same glyph is used in the picker,
// the entry row, the reader and the panda's thought bubble.
export function MoodGlyph({ mood }) {
  return (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9.3" />

      {mood === "focused" ? (
        <>
          <path d="M6.9 8.5 10 9.5M17.1 8.5 14 9.5" />
          <circle cx="9.1" cy="12" r="1.15" fill="currentColor" stroke="none" />
          <circle cx="14.9" cy="12" r="1.15" fill="currentColor" stroke="none" />
          <path d="M9.7 16h4.6" />
        </>
      ) : null}

      {mood === "stuck" ? (
        <>
          <path d="M7 8.9h3.1M13.9 8.9H17" />
          <circle cx="9.1" cy="12" r="1.15" fill="currentColor" stroke="none" />
          <circle cx="14.9" cy="12" r="1.15" fill="currentColor" stroke="none" />
          <path d="M8.7 15.7c1-1.1 2-1.1 2.6 0s1.7 1.1 2.7 0" />
          <path
            d="M19 5.7c1.2 1.7 1.2 2.8 0 2.8s-1.2-1.1 0-2.8Z"
            fill="currentColor"
            stroke="none"
            opacity="0.55"
          />
        </>
      ) : null}

      {mood === "proud" ? (
        <>
          <path d="M7.4 11.7q1.6-2.2 3.2 0M13.4 11.7q1.6-2.2 3.2 0" />
          <path d="M9.3 14.6q2.7 3.1 5.4 0" />
        </>
      ) : null}

      {mood === "tired" ? (
        <>
          <path d="M7.4 11.8h3.2M13.4 11.8h3.2" />
          <ellipse cx="12" cy="16" rx="1.5" ry="1.15" />
        </>
      ) : null}

      {!mood ? (
        <>
          <circle cx="9.1" cy="11.6" r="1.15" fill="currentColor" stroke="none" />
          <circle cx="14.9" cy="11.6" r="1.15" fill="currentColor" stroke="none" />
          <path d="M9.6 15.6h4.8" />
        </>
      ) : null}
    </g>
  );
}

export function MoodFace({ mood, size = 18 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <MoodGlyph mood={mood} />
    </svg>
  );
}

export function MoodPicker({ value, onChange, compact = false }) {
  return (
    <div
      className={compact ? "moods moods--compact" : "moods"}
      role="group"
      aria-label="How did it feel?"
    >
      {MOODS.map((mood) => (
        <button
          key={mood.id}
          className="mood"
          type="button"
          data-mood={mood.id}
          data-selected={value === mood.id ? "true" : "false"}
          aria-pressed={value === mood.id}
          title={mood.hint}
          onClick={() => onChange(value === mood.id ? "" : mood.id)}
        >
          <MoodFace mood={mood.id} size={compact ? 18 : 19} />
          <span className={compact ? "sr-only" : undefined}>{mood.label}</span>
        </button>
      ))}
    </div>
  );
}
