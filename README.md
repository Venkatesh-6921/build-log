# Build log

A quiet daily record of what you made. One line a day, a streak, and the last 30 days as a small skyline.

## Run it

```sh
npm install
npm run dev
```

Open http://localhost:5173.

Build for production with `npm run build`; preview it with `npm run preview`.

## What it does

- Write one line about what you made and save it.
- Change the date to log a past day; future dates are blocked.
- Your streak counts back from today (or yesterday, so an unlogged morning does not break it).
- The strip shows the last 30 days: a full bar means at least one entry that day.
- The pencil edits an entry in place; the bin deletes it.
- "Export JSON" downloads every entry, oldest first, as a dated file.

## Stack

- Vite + React (no server, no router)
- Motion for the one entrance and the entry transitions
- Lucide for the single delete icon
- Fontsource: Schibsted Grotesk for the interface, Literata for what you write

## Data

Entries live in `localStorage` under `build-log.entries.v1`:

```json
[{ "id": "…", "date": "2026-12-14", "text": "Built the build log", "addedAt": 1797200000000 }]
```

An edited entry also gets `"editedAt"`. Clearing site data deletes the log. There is no account and no network request.
