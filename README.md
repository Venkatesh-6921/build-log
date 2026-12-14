# Build log

A quiet daily record of what you made. One line a day, a streak, the last 30 days as a small skyline, and project tags so you can read one thread at a time.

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
- The 30-day strip and the streak always count the whole habit, not the filtered view. Filtering changes what you read, not how well you are doing.
- Change the date to log a past day; future dates are blocked.
- An entry longer than three lines is cut to three, with **Read the rest** under it. That opens the whole entry in a card on the same page; the card scrolls when the text is taller than the screen. Escape, the close button, or a click outside puts you back where you were.
- The pencil edits an entry in place, including its project; the bin deletes it.
- **Export JSON** downloads every entry, oldest first, as a dated file.
- **Import JSON** merges a file back in. It never replaces what is already there, and it skips any entry id it already has, so importing the same file twice adds nothing.

## Deploy

```sh
npm run build
```

That writes the site to `docs/`, built for the `/build-log/` path. Commit `docs/` and push: GitHub Pages serves `main` → `/docs`. There is no workflow file, so a deploy needs no CI or extra token scopes.

The `base` path in `vite.config.js` is what makes the built assets resolve under `/build-log/`. Change it if the repository is ever renamed.

## Stack

- Vite + React (no server, no router)
- Motion for the entry transitions
- Lucide for the two icons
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
