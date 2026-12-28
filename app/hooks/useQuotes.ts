import { useEffect, useRef, useState } from "react";
import { fetchRoutes } from "~/lib/stellar/quotes";
import type { Asset, Source, SwapRoute } from "~/lib/stellar/types";

export type Quotes = {
  status: "idle" | "loading" | "ready" | "error";
  routes: Map<string, SwapRoute>;
  reference: Map<string, SwapRoute> | null;
  at: Date | null;
};

export const REFERENCE_AMOUNT = "1";

const TYPING_PAUSE_MS = 400;
const TIMEOUT_MS = 12000;
const EMPTY: Quotes = { status: "idle", routes: new Map(), reference: null, at: null };

type Request = { horizon: string; amount: string | null; source: Source; assets: Asset[]; typed: boolean; refreshKey: number };

export function useQuotes({ horizon, amount, source, assets, typed, refreshKey }: Request): Quotes {
  const [quotes, setQuotes] = useState<Quotes>(EMPTY);
  const lastAmount = useRef(amount);

  useEffect(() => {
    const wait = typed && lastAmount.current !== amount ? TYPING_PAUSE_MS : 0;
    lastAmount.current = amount;
    if (!amount || !assets.length) {
      setQuotes(EMPTY);
      return;
    }
    const abort = new AbortController();
    setQuotes({ ...EMPTY, status: "loading" });
    const timer = setTimeout(async () => {
      const limit = setTimeout(() => abort.abort(new DOMException("Quote timed out", "TimeoutError")), TIMEOUT_MS);
      try {
        const [routes, reference] = await Promise.all([
          fetchRoutes(horizon, amount, source, assets, abort.signal),
          fetchRoutes(horizon, REFERENCE_AMOUNT, source, assets, abort.signal)
        ]);
        setQuotes({ status: "ready", routes, reference, at: new Date() });
      } catch (error) {
        if (!abort.signal.aborted || (error as Error).name === "TimeoutError") setQuotes({ ...EMPTY, status: "error" });
      } finally {
        clearTimeout(limit);
      }
    }, wait);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [amount, source, assets, horizon, typed, refreshKey]);

  return quotes;
}
