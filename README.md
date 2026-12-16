# Build log

A quiet daily record of what you made. One line a day, a streak with a small animal mascot that has moods, the month as a calendar, a shelf of milestone stickers, a memory from the same day in an earlier month, and project tags so you can read one thread at a time. At the end of a week, turn it into a postcard.

Live: **https://venkatesh-6921.github.io/build-log/**

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:5173.

## Check it

```sh
npm run check
```

That builds the site, checks the built social meta, `docs/og.png`, licence and `package.json`, then serves it at `/build-log/` and runs all six browser probes — more, animal, project, reader, motion and PWA — across 11 runs at desktop and phone widths. That is 417 browser checks plus 4 file checks. Every run must pass; the command exits non-zero if one does not. The probes live in `scripts/probes/` and drive headless Microsoft Edge over CDP, so they need Windows with Edge installed and `npm install` already run. A failure prints only the failed checks.

## What it does

- Write one line about what you made and save it. Enter saves; Shift+Enter starts a new line.
- Whatever is half-written in the composer stays in this browser, so a reload or a closed tab brings it back with a **Draft restored.** notice. Saving or emptying the box removes the draft. If the browser refuses to save entries, the footer says so and the session keeps working.
- Tag an entry with a project. **Projects** under the composer lists every project with its entry count and how recently you touched it, most recent first; pick one to narrow the thread to it alone, or **All projects** to put it back.
- **Search** above the entries looks through what you wrote and the project names. `/` jumps to the box from anywhere; Escape clears the words first, then leaves the box. Search and a project filter combine.
- The calendar shows the current month. A filled tile is a day you wrote something; a darker tile means more than one entry. Today wears a gold ring. Hover a tile to see its date and count. Pick a filled tile to read only that day; **Whole month** puts the thread back, and the composer follows the day you are reading.
- The arrows beside the month walk back to earlier months and forward again. The way forward stops at the current month. Travelling only changes the calendar; the thread keeps every entry until you pick a day.
- The streak lives beside a small mascot. Log today and the panda takes over the page; before that, a red panda waits with a blank card. The animal moves gently while you read. Under the date, the current run sits beside your longest run.
- The panda has moods. Its ears lift while there is something in the composer, it hops once when you save, it wears a paper crown once the current run reaches seven days, and after 8pm (or before 5am) it closes its eyes and lets two small z's float up.
- **Mood stamps** sit above the save button: focused, stuck, proud, tired. They are optional — skip them and the entry is still an entry. Pick one and its face shows in the panda's thought bubble, beside the saved line, on the calendar tile for that day, and in the reader.
- The **streak vine** beside the streak grows one leaf per day of the current run, up to twelve. Seven days open a flower; thirty turn it gold. An empty run is a seed in the pot, and a rest day lays a folded blanket over it.
- **Sticker shelf** under the composer holds five milestones: first mark, seven days, three projects, a backup, and a night-owl save. Earned stickers keep their colour; locked ones show the hint and the shelf names the next one.
- **On this day** shows what you wrote on the same date a month or more ago, above the thread. The shuffle button walks through older memories. It steps aside while a search, a project filter or a picked day is active.
- A streak can take one **rest day** a month. **Rest today** appears only when a run is at risk and this month has no rest day yet; the panda gets a blanket, the calendar folds that tile's corner, and the run is kept without growing by a day.
- The **star** on an entry marks it as the best line. The week postcard then leads with the latest starred line in its seven days; without a star it falls back to the longest one.
- **Week postcard** in the footer reviews the last seven days ending today: days written, entries, projects, one line from the week, and the seven tiles. **Save PNG** draws a 1080×1350 card with a dashed panda stamp and downloads it.
- **Save card** in the reader turns a single entry into a 1080×1350 quote card — the line in Literata, the project and mood underneath, a panda stamp — and downloads it. A starred entry says "Best line" on the card.
- The calendar and the streak always count the whole habit, not the filtered view. Filtering changes what you read, not how well you are doing.
- Change the date to log a past day; future dates are blocked.
- An entry longer than three lines is cut to three, with **Read the rest** under it. That opens the whole entry in a card on the same page; the card scrolls when the text is taller than the screen. Escape, the close button, or a click outside puts you back where you were.
- The pencil edits an entry in place, including its project; the bin deletes it. A delete is held for five seconds: **Undo** in the footer puts the entry straight back.
- **Export JSON** downloads every entry, oldest first, as a dated file. The footer remembers the day of your last export and quietly turns amber once it is more than a week old.
- **Export Markdown** downloads the same log as a dated `.md` file: days as headings, one bullet per entry, projects and moods inline. Handy for a README or a post.
- **Import JSON** merges a file back in. It never replaces what is already there, and it skips any entry id it already has, so importing the same file twice adds nothing.
- **Install** the page from the browser's address bar (or **Add to Home Screen** on a phone) and it opens in its own window. Once opened, the app works with the network off; entries still live in that browser.

## Code layout

UI and behaviour are kept apart so either can change without the other:

- `src/lib/` — pure functions, no React and no DOM: dates and streak (including rest-day bridges), month shape and mood per day, entries and storage, import/export, draft saving, rest days, stickers, memories, moods, the streak-vine shape, the week card and both canvas PNGs (postcard and quote card).
- `src/hooks/` — React state only: `useEntries` owns the list, persistence and the save-failed flag; `useRestDays` owns the monthly rest day; `useLogShape` memoises every derived shape, takes the displayed month, and reports today's mood.
- `src/ui/` — presentational components. They take props and callbacks and never read storage. `App.jsx` wires the three layers together.

## Deploy

```sh
npm run build
```

That writes the site to `docs/`, built for the `/build-log/` path. It also writes the web manifest, the service worker and the two install icons. Commit `docs/` and push: GitHub Pages serves `main` → `/docs`. There is no workflow file, so a deploy needs no CI or extra token scopes.

The `base` path in `vite.config.js` is what makes the built assets resolve under `/build-log/`. Change it if the repository is ever renamed. The manifest's `start_url` and `scope` name the same path.

Repo files for sharing:

- `LICENSE` — MIT, Copyright (c) 2026 Venkatesh.
- `public/og.png` — the 1200×630 social card GitHub shows when the link is shared. It is drawn from `scripts/og.html`; after changing that page run `npm run og` (headless Edge, same as the probes) and rebuild so `docs/og.png` is refreshed.
- `.nojekyll` — keeps GitHub Pages from running Jekyll over the built files.

## Stack

- Vite + React (no server, no router)
- Motion for entry, calendar and mascot transitions
- Lucide for the small icons
- `vite-plugin-pwa` (Workbox) for the manifest, install icons and offline shell
- Two hand-drawn SVG animals on one 168×168 rig (`src/ui/StreakMascot.jsx`), with ear, eyelid, blanket, crown and thought-bubble layers
- The streak vine (`src/ui/StreakVine.jsx`) is one SVG: a stem, up to twelve leaves, a flower and a blanket
- The postcard and quote-card PNGs are drawn on a canvas by hand, so there is no image library
- Fontsource: Schibsted Grotesk for the interface, Literata for what you write

## Data

Everything lives in `localStorage` under `build-log.entries.v1`:

```json
[
  {
    "id": "…",
    "date": "2026-12-14",
    "project": "build-log",
    "text": "Built the build log",
    "addedAt": 1797200000000,
    "mood": "proud",
    "best": true
  }
]
```

An edited entry also gets `"editedAt"`. `project` is optional and may be empty. `mood` is one of `focused`, `stuck`, `proud` or `tired`, and is left out when you skip it. `best` marks the starred line and is left out until you star one. Rest days live under `build-log.rest.v1` as a list of day keys, one per calendar month:

```json
["2026-12-14"]
```

Clearing site data deletes the log, the draft and the rest days, so export before you do. Unfinished composer text lives separately under `build-log.draft.v1` as `{"text", "project", "mood", "date"}` and is removed when the box is saved or emptied. There is no account and no network request.
