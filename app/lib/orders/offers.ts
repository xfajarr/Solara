import type { Asset, Network, Offer, Source } from "~/lib/stellar/types";

export type OfferRequest = { network: Network; source: Source; target: Asset; amount: string };

export async function loadOffers({ network, source, target, amount }: OfferRequest, signal?: AbortSignal): Promise<Offer[]> {
  const buy = await import("~/lib/stellar/buy");
  const leg = (ref: Source | Asset) => ({ code: ref.code, issuer: ref.issuer, contract: buy.contractId(network, ref) });
  const response = await fetch("/api/offers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({ network: network.id, sell: leg(source), buy: leg(target), amount })
  });
  if (!response.ok) throw new Error("Offers responded " + response.status);
  return ((await response.json()) as { offers: Offer[] }).offers;
}
