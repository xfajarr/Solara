import { useEffect, useState } from "react";
import { loadMarkets } from "~/lib/markets";
import type { Market } from "~/lib/markets";

export function useMarkets(api: string | null, enabled: boolean): Map<string, Market> | null {
  const [markets, setMarkets] = useState<Map<string, Market> | null>(null);

  useEffect(() => {
    if (!api || !enabled || markets) return;
    const abort = new AbortController();
    loadMarkets(api, abort.signal).then(setMarkets).catch(() => undefined);
    return () => abort.abort();
  }, [api, enabled, markets]);

  return enabled ? markets : null;
}
