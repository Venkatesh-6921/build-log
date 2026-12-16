import { daysSince, relativeDay } from "../lib/dates";
import { EXPORT_STALE_DAYS } from "../lib/io";

// The footer says two things: where the data lives, and how old its backup is.
// A delete can be undone from here for as long as its notice is on screen.
export function Footer({
  notice,
  canExport,
  canUndo,
  onUndo,
  lastExport,
  today,
  canPostcard,
  onPostcard,
  fileRef,
  onImport,
  onExport,
  onExportMarkdown,
  saveFailed,
}) {
  const backupAge = lastExport ? daysSince(lastExport, today) : null;
  const backupText = lastExport ? relativeDay(lastExport, today) : "never";
  const stale = backupAge === null || backupAge > EXPORT_STALE_DAYS;

  return (
    <footer className="foot">
      <div className="foot__row">
        <div className="foot__meta">
          {saveFailed ? (
            <p className="foot__warn" role="status">
              This browser refused to save. Export JSON before closing the tab.
            </p>
          ) : (
            <p>Saved in this browser. Nothing leaves your machine.</p>
          )}
          {canExport ? (
            <p className="foot__backup" data-stale={stale ? "true" : "false"}>
              <span className="foot__backup-dot" aria-hidden="true" />
              Last export: {backupText}
            </p>
          ) : null}
        </div>

        <div className="foot__actions">
          <input
            ref={fileRef}
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={onImport}
          />
          <button
            className="foot__action"
            type="button"
            onClick={() => fileRef.current?.click()}
          >
            Import JSON
          </button>
          <button
            className="foot__action"
            type="button"
            onClick={onExport}
            disabled={!canExport}
          >
            Export JSON
          </button>
          <button
            className="foot__action"
            type="button"
            onClick={onExportMarkdown}
            disabled={!canExport}
          >
            Export Markdown
          </button>
          {canPostcard ? (
            <button
              className="foot__action foot__action--postcard"
              type="button"
              onClick={onPostcard}
            >
              Week postcard
            </button>
          ) : null}
        </div>
      </div>

      {notice ? (
        <p className="foot__notice" role="status">
          <span>{notice}</span>
          {canUndo ? (
            <button className="foot__undo" type="button" onClick={onUndo}>
              Undo
            </button>
          ) : null}
        </p>
      ) : null}
    </footer>
  );
}
