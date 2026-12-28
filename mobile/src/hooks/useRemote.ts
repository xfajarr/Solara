import { useCallback, useEffect, useRef, useState } from "react";

type Load<T> = (signal: AbortSignal) => Promise<T>;
type Result<T> = { key: string; attempt: number; data?: T; failed: boolean };
type Options = { pauseMs?: number; timeoutMs?: number };

export type Remote<T> = { status: "idle" | "loading" | "ready" | "error"; data: T | undefined; reload: () => void };

const TIMEOUT_MS = 15000;

export function useRemote<T>(key: string | null, load: Load<T>, { pauseMs = 0, timeoutMs = TIMEOUT_MS }: Options = {}): Remote<T> {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const latest = useRef({ load, pauseMs });
  latest.current = { load, pauseMs };

  useEffect(() => {
    if (key === null) return;
    const abort = new AbortController();
    let open = true;
    let limit: ReturnType<typeof setTimeout>;
    const finish = (outcome: { data?: T; failed: boolean }) => {
      if (!open) return;
      open = false;
      clearTimeout(limit);
      setResult((last) => ({ key, attempt, failed: outcome.failed, data: outcome.failed && last?.key === key ? last.data : outcome.data }));
    };
    const pause = setTimeout(() => {
      limit = setTimeout(() => {
        finish({ failed: true });
        abort.abort();
      }, timeoutMs);
      latest.current.load(abort.signal).then((data) => finish({ data, failed: false }), () => finish({ failed: true }));
    }, latest.current.pauseMs);
    return () => {
      open = false;
      clearTimeout(pause);
      clearTimeout(limit);
      abort.abort();
    };
  }, [key, attempt, timeoutMs]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  const known = result && result.key === key ? result : null;
  const settled = known !== null && known.attempt === attempt;
  const status = key === null ? "idle" : !settled ? "loading" : known.failed ? "error" : "ready";
  return { status, data: known?.data, reload };
}
