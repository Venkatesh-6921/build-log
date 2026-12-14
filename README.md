# Build log

A quiet daily record of what you made. One line a day, a streak with a small animal mascot, the month as a calendar, and project tags so you can read one thread at a time.

Live: **https://venkatesh-6921.github.io/build-log/**

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:5173.

## What it does

- Write one line about what you made and save it. Enter saves; Shift+Enter starts a new line.
- Tag an entry with a project. **Projects** under the composer lists every project with its entry count and how recently you touched it, most recent first; pick one to narrow the thread to it alone, or **All projects** to put it back.
- **Search** above the entries looks through what you wrote and the project names. `/` jumps to the box from anywhere; Escape clears the words first, then leaves the box. Search and a project filter combine.
- The calendar shows the current month. A filled tile is a day you wrote something; a darker tile means more than one entry. Today wears a gold ring. Hover a tile to see its date and count. Pick a filled tile to read only that day; **Whole month** puts the thread back, and the composer follows the day you are reading.
- The streak lives beside a small mascot. Log today and the panda takes over the page; before that, a red panda waits with a blank card. The animal moves gently while you read. Under the date, the current run sits beside your longest run.
- The calendar and the streak always count the whole habit, not the filtered view. Filtering changes what you read, not how well you are doing.
- Change the date to log a past day; future dates are blocked.
- An entry longer than three lines is cut to three, with **Read the rest** under it. That opens the whole entry in a card on the same page; the card scrolls when the text is taller than the screen. Escape, the close button, or a click outside puts you back where you were.
- The pencil edits an entry in place, including its project; the bin deletes it. A delete is held for five seconds: **Undo** in the footer puts the entry straight back.
- **Export JSON** downloads every entry, oldest first, as a dated file. The footer remembers the day of your last export and quietly turns amber once it is more than a week old.
- **Import JSON** merges a file back in. It never replaces what is already there, and it skips any entry id it already has, so importing the same file twice adds nothing.
- **Install** the page from the browser's address bar (or **Add to Home Screen** on a phone) and it opens in its own window. Once opened, the app works with the network off; entries still live in that browser.

## Code layout

UI and behaviour are kept apart so either can change without the other:

- `src/lib/` — pure functions, no React and no DOM: dates and streak, month shape, entries and storage, import/export.
- `src/hooks/` — React state only: `useEntries` owns the list and persistence; `useLogShape` memoises every derived shape.
- `src/ui/` — presentational components. They take props and callbacks and never read storage. `App.jsx` wires the three layers together.

## Deploy

```sh
npm run build
```

That writes the site to `docs/`, built for the `/build-log/` path. It also writes the web manifest, the service worker and the two install icons. Commit `docs/` and push: GitHub Pages serves `main` → `/docs`. There is no workflow file, so a deploy needs no CI or extra token scopes.

The `base` path in `vite.config.js` is what makes the built assets resolve under `/build-log/`. Change it if the repository is ever renamed. The manifest's `start_url` and `scope` name the same path.

## Stack

- Vite + React (no server, no router)
- Motion for entry, calendar and mascot transitions
- Lucide for the small icons
- `vite-plugin-pwa` (Workbox) for the manifest, install icons and offline shell
- Two hand-drawn SVG animals on one 168×168 rig (`src/ui/StreakMascot.jsx`)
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
    "addedAt": 1797200000000
  }
]
```

An edited entry also gets `"editedAt"`. `project` is optional and may be empty. Clearing site data deletes the log, so export before you do. There is no account and no network request.
