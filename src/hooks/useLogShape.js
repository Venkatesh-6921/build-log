import { useMemo } from "react";

import {
  buildLedger,
  projectNames,
  sortEntries,
} from "../lib/entries";
import {
  computeStreak,
  longestStreak,
  monthShape,
  todayKey,
} from "../lib/dates";

// Everything the screen derives from the entries, memoised in one place.
// Pure functions live in lib/; this hook only remembers their results.
export function useLogShape(entries) {
  const today = todayKey();

  const sorted = useMemo(() => sortEntries(entries), [entries]);
  const projects = useMemo(() => projectNames(entries), [entries]);
  const ledger = useMemo(() => buildLedger(entries, today), [entries, today]);
  const month = useMemo(() => monthShape(entries), [entries]);
  const streak = useMemo(
    () => computeStreak(entries.map((entry) => entry.date)),
    [entries]
  );
  const longest = useMemo(
    () => longestStreak(entries.map((entry) => entry.date)),
    [entries]
  );
  const loggedToday = useMemo(
    () => entries.some((entry) => entry.date === today),
    [entries, today]
  );

  return { today, sorted, projects, ledger, month, streak, longest, loggedToday };
}
