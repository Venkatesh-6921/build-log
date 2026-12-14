import { useEffect, useRef, useState } from "react";

import { fromKey, fullDate, shortDate, todayKey } from "./lib/dates";
import { cleanProject, cleanText, entriesForProject, searchEntries } from "./lib/entries";
import {
  downloadText,
  exportText,
  markExported,
  parseImport,
  readLastExport,
} from "./lib/io";
import { useEntries } from "./hooks/useEntries";
import { useLogShape } from "./hooks/useLogShape";
import { Composer } from "./ui/Composer";
import { EntryThread } from "./ui/EntryThread";
import { Footer } from "./ui/Footer";
import { Masthead } from "./ui/Masthead";
import { MonthCalendar } from "./ui/MonthCalendar";
import { ProjectLedger } from "./ui/ProjectLedger";
import { ReaderDialog } from "./ui/ReaderDialog";
import { ThreadSearch } from "./ui/ThreadSearch";

// The page itself holds only what is true of the whole screen: which project
// is being read, which entry is being edited, and the last message shown.
// Entries, dates and derived shapes come from hooks; rendering comes from ui/.
export default function App() {
  const { entries, add, edit, remove, merge } = useEntries();
  const { today, sorted, projects, ledger, month, streak, longest, loggedToday } =
    useLogShape(entries);

  const [text, setText] = useState("");
  const [date, setDate] = useState(todayKey);
  const [project, setProject] = useState("");
  const [filter, setFilter] = useState("all");
  const [day, setDay] = useState("");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");
  const [draftProject, setDraftProject] = useState("");
  const [reading, setReading] = useState(null);
  const [deleted, setDeleted] = useState(null);
  const [lastExport, setLastExport] = useState(readLastExport);
  const readerRef = useRef(null);
  const fileRef = useRef(null);

  const inProject = entriesForProject(sorted, filter);
  const visible = searchEntries(
    day ? inProject.filter((entry) => entry.date === day) : inProject,
    query
  );
  const dayLabel = day ? shortDate.format(fromKey(day)) : "";
  const emptyMessage =
    entries.length === 0
      ? "Nothing logged yet. One sentence is enough to start."
      : query.trim()
        ? `Nothing here matches “${query.trim()}”.`
        : day
          ? filter === "all"
            ? `Nothing on ${dayLabel}.`
            : `Nothing under ${filter} on ${dayLabel}.`
          : `Nothing under ${filter} yet.`;

  // A project can disappear when its last entry is deleted or retagged.
  useEffect(() => {
    if (filter === "all") return;
    const stillThere = projects.some(
      (name) => name.toLowerCase() === filter.toLowerCase()
    );
    if (!stillThere) setFilter("all");
  }, [filter, projects]);

  // Filtering to a project pre-fills the composer, so a new entry lands in the
  // list you are looking at instead of vanishing from it.
  useEffect(() => {
    if (filter !== "all") setProject(filter);
  }, [filter]);

  // A selected day can lose its last entry to a delete or a retag.
  useEffect(() => {
    if (!day) return;
    if (!entries.some((entry) => entry.date === day)) setDay("");
  }, [day, entries]);

  // Picking a day pre-fills the composer date, so a new entry lands on the day
  // you are reading instead of jumping back to today.
  useEffect(() => {
    if (day) setDate(day);
  }, [day]);

  useEffect(() => {
    if (!notice) {
      setDeleted(null);
      return;
    }
    const id = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(id);
  }, [notice]);

  function handleSubmit(event) {
    event.preventDefault();
    const value = cleanText(text);
    if (!value) return;

    add({ date, project: cleanProject(project), text: value });
    setText("");
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setDraft(entry.text);
    setDraftProject(entry.project ?? "");
  }

  function pickDay(key) {
    setDay((current) => (current === key ? "" : key));
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft("");
    setDraftProject("");
  }

  function saveEdit(event) {
    event.preventDefault();
    const value = cleanText(draft);
    if (!value || !editingId) return;

    edit(editingId, { text: value, project: draftProject });
    cancelEdit();
  }

  // A delete is only final when the notice times out. Until then the entry is
  // held aside so one click can put it back where it was.
  function deleteEntry(id) {
    const entry = entries.find((item) => item.id === id);
    if (!entry) return;
    remove(id);
    setDeleted(entry);
    setNotice("Entry deleted.");
  }

  function undoDelete() {
    if (!deleted) return;
    merge([deleted]);
    setDeleted(null);
    setNotice("Entry restored.");
  }

  function exportEntries() {
    downloadText(exportText(entries), `build-log-${todayKey()}.json`);
    setLastExport(markExported(today));
  }

  async function importEntries(event) {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    let result;
    try {
      result = parseImport(
        await file.text(),
        entries.map((entry) => entry.id)
      );
    } catch {
      setDeleted(null);
      setNotice("That file isn't a Build log export.");
      return;
    }

    if (result.incoming) merge(result.incoming);
    setDeleted(null);
    setNotice(result.message);
  }

  function openReader(entry) {
    setReading(entry);
  }

  function closeReader() {
    readerRef.current?.close();
  }

  // The close transition is CSS. Keep the content mounted while it fades, then
  // drop it — unless another entry was opened in the meantime.
  function handleReaderClosed() {
    window.setTimeout(() => {
      if (!readerRef.current?.open) setReading(null);
    }, 260);
  }

  function editFromReader() {
    if (!reading) return;
    const entry = reading;
    closeReader();
    startEdit(entry);
  }

  return (
    <div className="page">
      <div className="page__wash" aria-hidden="true" />

      <main className="shell">
        <Masthead
          dateLabel={fullDate.format(new Date())}
          streak={streak}
          longest={longest}
          loggedToday={loggedToday}
        />

        <MonthCalendar
          month={month}
          selectedDay={day}
          onPickDay={pickDay}
        />

        <Composer
          text={text}
          project={project}
          date={date}
          today={today}
          projects={projects}
          onText={setText}
          onProject={setProject}
          onDate={setDate}
          onSubmit={handleSubmit}
        />

        <ProjectLedger ledger={ledger} active={filter} onPick={setFilter} />

        {day ? (
          <div className="daybar">
            <p className="daybar__text">
              Reading <strong>{dayLabel}</strong>
            </p>
            <button
              className="daybar__clear"
              type="button"
              onClick={() => setDay("")}
            >
              Whole month
            </button>
          </div>
        ) : null}

        <ThreadSearch query={query} found={visible.length} onQuery={setQuery} />

        <EntryThread
          entries={visible}
          emptyMessage={emptyMessage}
          editingId={editingId}
          draft={draft}
          draftProject={draftProject}
          onStartEdit={startEdit}
          onDraft={setDraft}
          onDraftProject={setDraftProject}
          onSaveEdit={saveEdit}
          onCancelEdit={cancelEdit}
          onDelete={deleteEntry}
          onOpenReader={openReader}
        />

        <Footer
          notice={notice}
          canExport={entries.length > 0}
          canUndo={!!deleted}
          onUndo={undoDelete}
          lastExport={lastExport}
          today={today}
          fileRef={fileRef}
          onImport={importEntries}
          onExport={exportEntries}
        />
      </main>

      <ReaderDialog
        entry={reading}
        dialogRef={readerRef}
        onClose={closeReader}
        onClosed={handleReaderClosed}
        onEdit={editFromReader}
      />
    </div>
  );
}
