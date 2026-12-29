import { useEffect, useState } from "react";
import { loadOffers } from "~/lib/orders/offers";
import type { Asset, Network, Offer, Source } from "~/lib/stellar/types";

type Request = { enabled: boolean; network: Network; source: Source; target: Asset | undefined; amount: string | null; refreshKey: number };

const PAUSE_MS = 400;
const NONE: Offer[] = [];

export function useOffers({ enabled, network, source, target, amount, refreshKey }: Request): { offers: Offer[]; pending: boolean; failed: boolean } {
  const key = enabled && target && amount ? [network.id, source.id, target.id, amount].join("|") : "";
  const [found, setFound] = useState({ key: "", offers: NONE, failed: false });

  useEffect(() => {
    if (!key || !target || !amount) return;
    const abort = new AbortController();
    const timer = setTimeout(() => {
      loadOffers({ network, source, target, amount }, abort.signal)
        .then((offers) => setFound({ key, offers, failed: false }))
        .catch(() => { if (!abort.signal.aborted) setFound({ key, offers: NONE, failed: true }); });
    }, PAUSE_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [key, network, source, target, amount, refreshKey]);

  return found.key === key ? { offers: found.offers, pending: false, failed: found.failed } : { offers: NONE, pending: Boolean(key), failed: false };
}
