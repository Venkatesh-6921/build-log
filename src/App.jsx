import { useEffect, useMemo, useRef, useState } from "react";

import { fromKey, fullDate, monthKey, shortDate, shiftMonth, todayKey } from "./lib/dates";
import { cleanProject, cleanText, entriesForProject, searchEntries } from "./lib/entries";
import {
  downloadText,
  exportMarkdown,
  exportText,
  markExported,
  parseImport,
  readLastExport,
} from "./lib/io";
import { loadDraft, saveDraft } from "./lib/draft";
import { memoryCandidates, monthsAgoLabel } from "./lib/memories";
import { buildWeekCard } from "./lib/postcard";
import { downloadPostcard, downloadQuoteCard } from "./lib/postcardPng";
import { isRestDay, usedRestThisMonth } from "./lib/rest";
import { useEntries } from "./hooks/useEntries";
import { useLogShape } from "./hooks/useLogShape";
import { useRestDays } from "./hooks/useRestDays";
import { Composer } from "./ui/Composer";
import { EntryThread } from "./ui/EntryThread";
import { Footer } from "./ui/Footer";
import { Masthead } from "./ui/Masthead";
import { MonthCalendar } from "./ui/MonthCalendar";
import { OnThisDay } from "./ui/OnThisDay";
import { ProjectLedger } from "./ui/ProjectLedger";
import { ReaderDialog } from "./ui/ReaderDialog";
import { StickerShelf } from "./ui/StickerShelf";
import { ThreadSearch } from "./ui/ThreadSearch";
import { WeekPostcard } from "./ui/WeekPostcard";

// The page itself holds only what is true of the whole screen: which project
// is being read, which entry is being edited, and the last message shown.
// Entries, dates and derived shapes come from hooks; rendering comes from ui/.
export default function App() {
  const { entries, add, edit, remove, merge, saveFailed } = useEntries();
  const { restDays, takeRest } = useRestDays();
  const [monthDate, setMonthDate] = useState(() => new Date());
  const [monthDirection, setMonthDirection] = useState(1);
  const {
    today,
    sorted,
    projects,
    ledger,
    month,
    streak,
    longest,
    loggedToday,
    todayMood,
  } = useLogShape(entries, restDays, monthDate);

  const [restoredDraft] = useState(() => loadDraft(todayKey()));
  const [text, setText] = useState(() => restoredDraft?.text ?? "");
  const [date, setDate] = useState(() => restoredDraft?.date ?? todayKey());
  const [project, setProject] = useState(() => restoredDraft?.project ?? "");
  const [mood, setMood] = useState(() => restoredDraft?.mood ?? "");
  const [filter, setFilter] = useState("all");
  const [day, setDay] = useState("");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState(() =>
    restoredDraft?.text ? "Draft restored." : ""
  );
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState("");
  const [draftProject, setDraftProject] = useState("");
  const [draftMood, setDraftMood] = useState("");
  const [reading, setReading] = useState(null);
  const [deleted, setDeleted] = useState(null);
  const [lastExport, setLastExport] = useState(readLastExport);
  const [hop, setHop] = useState(0);
  const [memoryIndex, setMemoryIndex] = useState(0);
  const [postcardOpen, setPostcardOpen] = useState(false);
  const [savingPostcard, setSavingPostcard] = useState(false);
  const [postcardSaved, setPostcardSaved] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [cardSaved, setCardSaved] = useState(false);
  const readerRef = useRef(null);
  const postcardRef = useRef(null);
  const fileRef = useRef(null);

  const restToday = isRestDay(restDays, today);
  const canRest =
    streak > 0 && !loggedToday && !usedRestThisMonth(restDays, today);
  const night = new Date().getHours() >= 20 || new Date().getHours() < 5;
  const canNextMonth = monthKey(monthDate) < monthKey();

  const memories = useMemo(
    () => memoryCandidates(sorted, today),
    [sorted, today]
  );
  const memory = memories.length
    ? memories[memoryIndex % memories.length]
    : null;
  const weekCard = useMemo(
    () => buildWeekCard(sorted, today, restDays),
    [sorted, today, restDays]
  );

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

  // Keep whatever is half-written in the composer across reloads and closed
  // tabs. Emptying the box removes the saved draft.
  useEffect(() => {
    saveDraft({ text, project, mood, date });
  }, [text, project, mood, date]);

  function handleSubmit(event) {
    event.preventDefault();
    const value = cleanText(text);
    if (!value) return;

    add({ date, project: cleanProject(project), text: value, mood });
    setText("");
    setMood("");
    setHop((count) => count + 1);
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setDraft(entry.text);
    setDraftProject(entry.project ?? "");
    setDraftMood(entry.mood ?? "");
  }

  function pickDay(key) {
    setDay((current) => (current === key ? "" : key));
  }

  // Walking the calendar never moves into a month that has not happened yet.
  // Leaving a month also drops a day filter that was picked inside it.
  function changeMonth(delta) {
    const next = shiftMonth(monthDate, delta);
    if (monthKey(next) > monthKey()) return;
    setMonthDate(next);
    setMonthDirection(delta);
    if (day && monthKey(fromKey(day)) !== monthKey(next)) setDay("");
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft("");
    setDraftProject("");
    setDraftMood("");
  }

  function saveEdit(event) {
    event.preventDefault();
    const value = cleanText(draft);
    if (!value || !editingId) return;

    edit(editingId, { text: value, project: draftProject, mood: draftMood });
    cancelEdit();
  }

  function toggleBest(entry) {
    edit(entry.id, { best: !entry.best });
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

  function exportEntriesMarkdown() {
    downloadText(
      exportMarkdown(entries),
      `build-log-${todayKey()}.md`,
      "text/markdown;charset=utf-8"
    );
  }

  function shuffleMemory() {
    if (memories.length < 2) return;
    setMemoryIndex((index) => (index + 1) % memories.length);
  }

  function openPostcard() {
    setPostcardSaved(false);
    setPostcardOpen(true);
  }

  function closePostcard() {
    postcardRef.current?.close();
  }

  function handlePostcardClosed() {
    setPostcardOpen(false);
    setPostcardSaved(false);
  }

  async function savePostcard() {
    if (!weekCard) return;
    setSavingPostcard(true);
    try {
      await downloadPostcard(weekCard);
      setPostcardSaved(true);
    } catch {
      setPostcardSaved(false);
    } finally {
      setSavingPostcard(false);
    }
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
    setSavingCard(false);
    setCardSaved(false);
    setReading(entry);
  }

  function closeReader() {
    readerRef.current?.close();
  }

  // The close transition is CSS. Keep the content mounted while it fades, then
  // drop it — unless another entry was opened in the meantime.
  function handleReaderClosed() {
    window.setTimeout(() => {
      if (!readerRef.current?.open) {
        setReading(null);
        setCardSaved(false);
      }
    }, 260);
  }

  async function saveQuoteCard() {
    if (!reading) return;
    setSavingCard(true);
    try {
      await downloadQuoteCard(reading);
      setCardSaved(true);
    } catch {
      setCardSaved(false);
    } finally {
      setSavingCard(false);
    }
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
          curious={text.trim().length > 0}
          hop={hop}
          crown={streak >= 7}
          sleepy={night}
          resting={restToday && !loggedToday}
          canRest={canRest}
          onRest={() => takeRest(today)}
          mood={mood || todayMood}
        />

        <MonthCalendar
          month={month}
          selectedDay={day}
          onPickDay={pickDay}
          onPrev={() => changeMonth(-1)}
          onNext={() => changeMonth(1)}
          canNext={canNextMonth}
          direction={monthDirection}
        />

        <Composer
          text={text}
          project={project}
          date={date}
          today={today}
          projects={projects}
          mood={mood}
          onText={setText}
          onProject={setProject}
          onDate={setDate}
          onMood={setMood}
          onSubmit={handleSubmit}
        />

        <StickerShelf
          entries={entries}
          longest={longest}
          projectCount={projects.length}
          lastExport={lastExport}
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

        {memory && !query.trim() && !day && filter === "all" ? (
          <OnThisDay
            entry={memory}
            label={monthsAgoLabel(memory.date, today)}
            canShuffle={memories.length > 1}
            onShuffle={shuffleMemory}
          />
        ) : null}

        <EntryThread
          entries={visible}
          emptyMessage={emptyMessage}
          editingId={editingId}
          draft={draft}
          draftProject={draftProject}
          draftMood={draftMood}
          onStartEdit={startEdit}
          onDraft={setDraft}
          onDraftProject={setDraftProject}
          onDraftMood={setDraftMood}
          onSaveEdit={saveEdit}
          onCancelEdit={cancelEdit}
          onDelete={deleteEntry}
          onToggleBest={toggleBest}
          onOpenReader={openReader}
        />

        <Footer
          notice={notice}
          canExport={entries.length > 0}
          canUndo={!!deleted}
          onUndo={undoDelete}
          lastExport={lastExport}
          today={today}
          canPostcard={weekCard.entries > 0}
          onPostcard={openPostcard}
          fileRef={fileRef}
          onImport={importEntries}
          onExport={exportEntries}
          onExportMarkdown={exportEntriesMarkdown}
          saveFailed={saveFailed}
        />
      </main>

      <ReaderDialog
        entry={reading}
        dialogRef={readerRef}
        onClose={closeReader}
        onClosed={handleReaderClosed}
        onEdit={editFromReader}
        onSaveCard={saveQuoteCard}
        savingCard={savingCard}
        cardSaved={cardSaved}
      />

      <WeekPostcard
        card={postcardOpen ? weekCard : null}
        dialogRef={postcardRef}
        saving={savingPostcard}
        saved={postcardSaved}
        onSave={savePostcard}
        onClose={closePostcard}
        onClosed={handlePostcardClosed}
      />
    </div>
  );
}
