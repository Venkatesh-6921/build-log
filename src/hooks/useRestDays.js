// Rest days, kept in the browser beside the log. One hook owns the state so
// components never touch localStorage.
import { useCallback, useEffect, useState } from "react";

import { loadRestDays, persistRestDays } from "../lib/rest";

export function useRestDays() {
  const [restDays, setRestDays] = useState(loadRestDays);

  useEffect(() => {
    persistRestDays(restDays);
  }, [restDays]);

  const takeRest = useCallback((dayKey) => {
    setRestDays((previous) =>
      previous.includes(dayKey) ? previous : [...previous, dayKey]
    );
  }, []);

  return { restDays, takeRest };
}
