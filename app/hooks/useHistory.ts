import { useEffect, useState } from "react";
import { loadHistory } from "~/lib/history";
import type { HistoryEntry } from "~/lib/history";

type Request = { horizon: string; address: string | null; refreshKey: number };
export type History = { status: "loading" | "ready" | "error"; entries: HistoryEntry[] };

const WAITING: History = { status: "loading", entries: [] };

export function useHistory({ horizon, address, refreshKey }: Request): History {
  const [history, setHistory] = useState<History>(WAITING);

  useEffect(() => {
    setHistory(WAITING);
    if (!address) return;
    let cancelled = false;
    loadHistory(horizon, address)
      .then((entries) => { if (!cancelled) setHistory({ status: "ready", entries }); })
      .catch(() => { if (!cancelled) setHistory({ status: "error", entries: [] }); });
    return () => { cancelled = true; };
  }, [horizon, address, refreshKey]);

  return history;
}
