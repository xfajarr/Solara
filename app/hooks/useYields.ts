import { useCallback, useEffect, useState } from "react";
import type { Pool, Yields } from "~/lib/yields.server";

const TIMEOUT_MS = 50000;

export function useYields() {
  const [pools, setPools] = useState<Pool[] | null>(null);
  const [at, setAt] = useState<Date | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    fetch("/api/yields", { signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then((response) => (response.ok ? (response.json() as Promise<Yields>) : Promise.reject(new Error("Rates responded " + response.status))))
      .then((found) => {
        if (cancelled) return;
        setPools(found.pools);
        setAt(new Date(found.at));
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  return { pools, at, failed, retry };
}
