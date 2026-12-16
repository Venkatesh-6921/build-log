import { useCallback, useEffect, useState } from "react";

import {
  createEntry,
  applyEdit,
  dropEntry,
  loadEntries,
  persistEntries,
} from "../lib/entries";

// The only stateful part of the data layer: entries, their persistence, and
// the four things you can do to them. Components never touch localStorage.
export function useEntries() {
  const [entries, setEntries] = useState(loadEntries);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    setSaveFailed(!persistEntries(entries));
  }, [entries]);

  const add = useCallback((input) => {
    setEntries((previous) => [createEntry(input), ...previous]);
  }, []);

  const edit = useCallback((id, patch) => {
    setEntries((previous) => applyEdit(previous, id, patch));
  }, []);

  const remove = useCallback((id) => {
    setEntries((previous) => dropEntry(previous, id));
  }, []);

  const merge = useCallback((incoming) => {
    setEntries((previous) => [...previous, ...incoming]);
  }, []);

  return { entries, add, edit, remove, merge, saveFailed };
}
