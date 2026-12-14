export function Footer({ notice, canExport, fileRef, onImport, onExport }) {
  return (
    <footer className="foot">
      <div className="foot__row">
        <p>Saved in this browser. Nothing leaves your machine.</p>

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
        </div>
      </div>

      {notice ? (
        <p className="foot__notice" role="status">
          {notice}
        </p>
      ) : null}
    </footer>
  );
}
