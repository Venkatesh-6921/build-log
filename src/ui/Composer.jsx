import { MoodPicker } from "./MoodFace";

export function Composer({
  text,
  project,
  date,
  today,
  projects,
  mood,
  onText,
  onProject,
  onDate,
  onMood,
  onSubmit,
}) {
  return (
    <form className="composer" onSubmit={onSubmit}>
      <label className="composer__line">
        <span className="sr-only">What did you make today?</span>
        <textarea
          className="composer__text"
          value={text}
          rows={1}
          onChange={(event) => onText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="What did you make today?"
          autoComplete="off"
        />
      </label>

      <div className="composer__feel">
        <span className="composer__feel-label">Feel</span>
        <MoodPicker value={mood} onChange={onMood} />
      </div>

      <div className="composer__actions">
        <label className="composer__project">
          <span className="sr-only">Project</span>
          <input
            type="text"
            value={project}
            list="project-names"
            placeholder="project"
            autoComplete="off"
            onChange={(event) => onProject(event.target.value)}
          />
        </label>
        <label className="composer__day">
          <span className="sr-only">Day</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(event) => {
              if (event.target.value) onDate(event.target.value);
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

      <datalist id="project-names">
        {projects.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </form>
  );
}
