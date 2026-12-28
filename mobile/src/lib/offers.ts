import { contractId } from "~/lib/stellar/buy";
import type { Asset, Offer, Source } from "~/lib/stellar/types";
import { NETWORK, WEB_ORIGIN } from "@/config";

export async function loadOffers(source: Source, target: Asset, amount: string, signal: AbortSignal): Promise<Offer[]> {
  const leg = (ref: Source | Asset) => ({ code: ref.code, issuer: ref.issuer, contract: contractId(NETWORK, ref) });
  const response = await fetch(WEB_ORIGIN + "/api/offers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({ network: NETWORK.id, sell: leg(source), buy: leg(target), amount })
  });
  if (!response.ok) throw new Error("Offers responded " + response.status);
  return ((await response.json()) as { offers: Offer[] }).offers;
}
