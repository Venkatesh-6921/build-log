import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Pencil, Trash2 } from "lucide-react";

import { fromKey, shortDate } from "../lib/dates";
import { ClampedText } from "./ClampedText";

function EntryRow({
  entry,
  editing,
  draft,
  draftProject,
  onStartEdit,
  onDraft,
  onDraftProject,
  onSaveEdit,
  onCancelEdit,
  onDelete,
  onOpenReader,
  reduceMotion,
}) {
  return (
    <motion.li
      className="entry"
      layout={reduceMotion ? false : "position"}
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? {} : { opacity: 0, y: -4 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="entry__marker" aria-hidden="true">
        <span className="entry__dot" />
      </span>

      <div className="entry__body">
        <div className="entry__head">
          <span className="entry__meta">
            <time className="entry__date" dateTime={entry.date}>
              {shortDate.format(fromKey(entry.date))}
            </time>
            {entry.project ? (
              <span className="entry__project">{entry.project}</span>
            ) : null}
          </span>

          {editing ? null : (
            <div className="entry__tools">
              <button
                className="entry__edit-button"
                type="button"
                onClick={() => onStartEdit(entry)}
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
                onClick={() => onDelete(entry.id)}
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

        {editing ? (
          <form className="entry__edit" onSubmit={onSaveEdit}>
            <label className="sr-only" htmlFor={`edit-${entry.id}`}>
              Edit entry
            </label>
            <textarea
              id={`edit-${entry.id}`}
              value={draft}
              rows={2}
              onChange={(event) => onDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") onCancelEdit();
                if (event.key === "Enter") onSaveEdit(event);
              }}
              autoFocus
            />
            <label className="entry__edit-project">
              <span className="sr-only">Project</span>
              <input
                type="text"
                value={draftProject}
                list="project-names"
                placeholder="project"
                onChange={(event) => onDraftProject(event.target.value)}
              />
            </label>
            <div className="entry__edit-actions">
              <button
                className="entry__edit-cancel"
                type="button"
                onClick={onCancelEdit}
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
          <ClampedText text={entry.text} onOpen={() => onOpenReader(entry)} />
        )}
      </div>
    </motion.li>
  );
}

export function EntryThread({
  entries,
  emptyMessage,
  editingId,
  draft,
  draftProject,
  onStartEdit,
  onDraft,
  onDraftProject,
  onSaveEdit,
  onCancelEdit,
  onDelete,
  onOpenReader,
}) {
  const reduceMotion = useReducedMotion();

  return (
    <section className="log" aria-label="Entries">
      {entries.length === 0 ? (
        <p className="empty">{emptyMessage}</p>
      ) : (
        <ul className="entries">
          <AnimatePresence initial={false}>
            {entries.map((entry) => (
              <EntryRow
                key={entry.id}
                entry={entry}
                editing={editingId === entry.id}
                draft={draft}
                draftProject={draftProject}
                onStartEdit={onStartEdit}
                onDraft={onDraft}
                onDraftProject={onDraftProject}
                onSaveEdit={onSaveEdit}
                onCancelEdit={onCancelEdit}
                onDelete={onDelete}
                onOpenReader={onOpenReader}
                reduceMotion={reduceMotion}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
