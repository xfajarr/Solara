import { useEffect, useState } from "react";
import type { Bonds, IssuerPrice } from "~/lib/bonds.server";

const TIMEOUT_MS = 20000;

export function useIssuerPrices(enabled: boolean): Record<string, IssuerPrice> | null {
  const [prices, setPrices] = useState<Record<string, IssuerPrice> | null>(null);

  useEffect(() => {
    if (!enabled || prices) return;
    let cancelled = false;
    fetch("/api/bonds", { signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then((response) => (response.ok ? (response.json() as Promise<Bonds>) : Promise.reject(new Error("Issuer prices responded " + response.status))))
      .then((found) => { if (!cancelled) setPrices(found.prices); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [enabled, prices]);

  return prices;
}
