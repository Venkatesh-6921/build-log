import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { fromKey, fullDate } from "../lib/dates";
import { moodById } from "../lib/moods";
import { MoodFace } from "./MoodFace";

// A native <dialog>, so focus trap, Escape and focus return are free. The
// fades only appear when there is something past that edge.
export function ReaderDialog({
  entry,
  dialogRef,
  onClose,
  onClosed,
  onEdit,
  onSaveCard,
  savingCard = false,
  cardSaved = false,
}) {
  const bodyRef = useRef(null);
  const [scroll, setScroll] = useState({ more: false, from: false });
  const mood = moodById(entry?.mood);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (entry && dialog && !dialog.open) dialog.showModal();
  }, [entry, dialogRef]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;

    const update = () =>
      setScroll({
        from: body.scrollTop > 4,
        more: body.scrollTop + body.clientHeight < body.scrollHeight - 4,
      });

    update();
    body.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(body);
    return () => {
      body.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [entry]);

  return (
    <dialog
      className="reader"
      ref={dialogRef}
      onClose={onClosed}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-label={
        entry ? `Entry from ${fullDate.format(fromKey(entry.date))}` : "Entry"
      }
    >
      {entry ? (
        <div className="reader__card">
          <header className="reader__head">
            <div className="reader__meta">
              <time className="reader__date" dateTime={entry.date}>
                {fullDate.format(fromKey(entry.date))}
              </time>
              {mood ? (
                <span
                  className="reader__mood"
                  data-mood={entry.mood}
                  title={`Felt ${mood.label.toLowerCase()}`}
                >
                  <MoodFace mood={entry.mood} size={16} />
                  {mood.label}
                </span>
              ) : null}
            </div>
            <button
              className="reader__close"
              type="button"
              onClick={onClose}
              aria-label="Close"
              title="Close"
            >
              <X size={18} strokeWidth={1.75} />
            </button>
          </header>

          <div
            className="reader__viewport"
            data-more={scroll.more}
            data-from={scroll.from}
          >
            <div className="reader__body" ref={bodyRef}>
              <p className="reader__text">{entry.text}</p>
            </div>
          </div>

          <footer className="reader__foot">
            <button
              className="reader__save"
              type="button"
              onClick={onSaveCard}
              disabled={savingCard}
              title="Save this entry as a square-ish quote card PNG"
            >
              {savingCard ? "Saving…" : cardSaved ? "Saved" : "Save card"}
            </button>
            <button className="reader__edit" type="button" onClick={onEdit}>
              Edit entry
            </button>
          </footer>
        </div>
      ) : null}
    </dialog>
  );
}
