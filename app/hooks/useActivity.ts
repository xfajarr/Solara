import { useEffect, useState } from "react";
import { loadActivity } from "~/lib/activity";
import type { ActivityEntry } from "~/lib/activity";
import type { NetworkId } from "~/lib/stellar/types";

type Request = { api: string | null; network: NetworkId; wallet: string | null; refreshKey: number };

export function useActivity({ api, network, wallet, refreshKey }: Request): ActivityEntry[] {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    setEntries([]);
    if (!api || !wallet) return;
    const abort = new AbortController();
    loadActivity(api, network, wallet, abort.signal).then(setEntries).catch(() => undefined);
    return () => abort.abort();
  }, [api, network, wallet, refreshKey]);

  return entries;
}
